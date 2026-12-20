"use client";
// Browser side of the OpenAI Realtime call: microphone up, the agent's voice down, over WebRTC.
// Tools run on the server; this file only follows the events to drive the call screen.

export type RealtimePhase = "listening" | "thinking" | "speaking";

export interface RealtimeCall {
  close(): void;
}

const GOODBYE_TIMEOUT_MS = 8000;

export async function connectRealtime(opts: {
  microphone: MediaStream;
  exchange: (offerSdp: string) => Promise<string>;
  onPhase: (phase: RealtimePhase) => void;
  onEnd: () => void; // the agent said goodbye
  onLost: () => void; // the connection dropped
}): Promise<RealtimeCall> {
  const pc = new RTCPeerConnection();
  const audio = new Audio();
  audio.autoplay = true;
  let closed = false;
  let ending = false;
  let speaking = false;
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
  channel.onopen = () => channel.send(JSON.stringify({ type: "response.create" })); // the greeting
  channel.onclose = () => {
    if (closed) return;
    close();
    if (ending) opts.onEnd();
    else opts.onLost();
  };
  channel.onmessage = (message) => {
    const event = JSON.parse(message.data);
    if (event.type === "input_audio_buffer.speech_started") opts.onPhase("listening");
    else if (event.type === "response.created") opts.onPhase("thinking");
    else if (event.type === "output_audio_buffer.started") {
      speaking = true;
      opts.onPhase("speaking");
    } else if (event.type === "output_audio_buffer.stopped" || event.type === "output_audio_buffer.cleared") {
      speaking = false;
      if (ending) finish();
      else opts.onPhase("listening");
    } else if (event.type === "response.done") {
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
  return { close };
}
