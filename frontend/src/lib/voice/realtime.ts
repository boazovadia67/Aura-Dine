"use client";
// Browser side of the OpenAI Realtime call: microphone up, the agent's voice down, over WebRTC.
// Tools run on the server; this file only follows the events to drive the call screen.

export type RealtimePhase = "listening" | "thinking" | "speaking";

export interface BookingDetails {
  customerName: string;
  phone: string;
  dateHebrew: string;
  time: string;
  partySize: number;
  area: "INSIDE" | "OUTSIDE" | "ANY";
}

/** What the server asks the call screen to show, taken from its tool results. */
export type ScreenRequest = { ui: "phone" } | { ui: "summary"; details: BookingDetails } | { ui: "saved" };

export interface RealtimeCall {
  close(): void;
  /** Tells the agent, as the customer, about something done on screen. */
  say(text: string): void;
  setMuted(muted: boolean): void;
}

const GOODBYE_TIMEOUT_MS = 8000;

export async function connectRealtime(opts: {
  microphone: MediaStream;
  greeting: string;
  exchange: (offerSdp: string) => Promise<string>;
  onPhase: (phase: RealtimePhase) => void;
  onScreen: (request: ScreenRequest) => void;
  onEnd: () => void; // the agent said goodbye
  onLost: () => void; // the connection dropped
}): Promise<RealtimeCall> {
  const pc = new RTCPeerConnection();
  const audio = new Audio();
  audio.autoplay = true;
  let closed = false;
  let ending = false;
  let speaking = false;
  let responding = false; // only one response may run at a time
  let pending: string | null = null;
  let endTimer: ReturnType<typeof setTimeout> | undefined;

  const close = () => {
    if (closed) return;
    closed = true;
    clearTimeout(endTimer);
    pc.close();
    audio.srcObject = null;
    opts.microphone.getTracks().forEach((t) => t.stop());
  };
  const finish = () => {
    if (closed) return;
    close();
    opts.onEnd();
  };

  pc.ontrack = (e) => {
    audio.srcObject = e.streams[0];
  };
  pc.onconnectionstatechange = () => {
    if (!closed && (pc.connectionState === "failed" || pc.connectionState === "disconnected")) {
      close();
      opts.onLost();
    }
  };
  opts.microphone.getTracks().forEach((t) => pc.addTrack(t, opts.microphone));

  const channel = pc.createDataChannel("oai-events");
  // The greeting says this is a digital assistant, so ask for it word for word instead of leaving it to the prompt.
  const instructions = `אמור בעברית, מילה במילה ובלי להוסיף דבר: "${opts.greeting}"`;
  channel.onopen = () => channel.send(JSON.stringify({ type: "response.create", response: { instructions, tool_choice: "none" } }));
  const send = (text: string) => {
    if (closed || channel.readyState !== "open") return;
    if (speaking) channel.send(JSON.stringify({ type: "output_audio_buffer.clear" })); // the customer already moved on
    channel.send(JSON.stringify({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text", text }] } }));
    channel.send(JSON.stringify({ type: "response.create" }));
    responding = true;
  };
  channel.onclose = () => {
    if (closed) return;
    close();
    if (ending) opts.onEnd();
    else opts.onLost();
  };
  channel.onmessage = (message) => {
    const event = JSON.parse(message.data);
    if (event.type === "input_audio_buffer.speech_started") opts.onPhase("listening");
    else if (event.type === "response.created") {
      responding = true;
      opts.onPhase("thinking");
    } else if ((event.type === "conversation.item.added" || event.type === "conversation.item.created") && event.item?.type === "function_call_output") {
      try {
        const result = JSON.parse(event.item.output);
        if (result.ui) opts.onScreen(result);
      } catch {}
    } else if (event.type === "output_audio_buffer.started") {
      speaking = true;
      opts.onPhase("speaking");
    } else if (event.type === "output_audio_buffer.stopped" || event.type === "output_audio_buffer.cleared") {
      speaking = false;
      if (ending) finish();
      else opts.onPhase("listening");
    } else if (event.type === "response.done") {
      responding = false;
      if (pending !== null) {
        const text = pending;
        pending = null;
        send(text);
      }
      const output: { type: string; name?: string }[] = event.response?.output ?? [];
      if (output.some((o) => o.type === "function_call" && o.name === "end_call")) {
        ending = true;
        // let the goodbye finish playing before hanging up
        if (speaking) endTimer = setTimeout(finish, GOODBYE_TIMEOUT_MS);
        else finish();
      }
    }
  };

  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await pc.setRemoteDescription({ type: "answer", sdp: await opts.exchange(offer.sdp ?? "") });
  } catch (e) {
    close();
    throw e;
  }
  return {
    close,
    say: (text) => {
      if (responding) pending = text;
      else send(text);
    },
    setMuted: (muted) => opts.microphone.getAudioTracks().forEach((t) => (t.enabled = !muted)),
  };
}
