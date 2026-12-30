// OpenAI Realtime voice agent. The browser streams audio straight to OpenAI over WebRTC, while this server
// holds a second "sideband" connection to the same call and runs every tool itself. Tools are scoped to the
// restaurant of the server-side call session (§18), and only the database decides what was saved.
import WebSocket from "ws";
import { isOpenAt } from "../booking/engine";
import { loadRules, normalizePhone } from "../booking/service";
import { prisma } from "../db";
import { buildSystemPrompt, greetingFor, turnContext } from "./prompt";
import { realtimeToolDefinitions, runRealtimeTool, type CallState } from "./realtime-tools";
import type { ToolEffects } from "./tools";

export const REALTIME_MODEL = process.env.OPENAI_REALTIME_MODEL || "gpt-realtime-2.1";
const MAX_CALL_MS = 10 * 60_000; // a forgotten tab must not keep spending

export function realtimeEnabled() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function sessionConfig(restaurantId: string, now = new Date()) {
  const { rules, restaurant } = await loadRules(restaurantId);
  const instructions = `${buildSystemPrompt(restaurant, { screen: true })}

# שיחה קולית חיה
אתה שומע את הלקוח ומדבר בקול. המשפט הראשון שלך בשיחה, מילה במילה: "${greetingFor(restaurant.name)}"
לפני הפעלת כלי אל תודיע שאתה בודק. פשוט הפעל אותו.

${turnContext(now, isOpenAt(rules, now), rules.bookingDaysAhead)}`;
  return {
    type: "realtime",
    model: REALTIME_MODEL,
    instructions,
    tools: realtimeToolDefinitions(),
    audio: {
      input: { transcription: { model: "gpt-4o-transcribe", language: "he" }, turn_detection: { type: "semantic_vad", eagerness: "high" } },
      output: { voice: "marin" },
    },
  };
}

interface ServerEvent {
  type: string;
  item?: { role?: string };
  response?: { output?: { type: string; name?: string; call_id?: string; arguments?: string }[] };
  error?: unknown;
}

/** Runs the tools a finished response asked for and hands the results back to the model. */
export async function handleServerEvent(
  event: ServerEvent,
  call: { restaurantId: string; callSessionId: string; state: CallState },
  send: (message: object) => void,
  now = new Date(),
) {
  if (event.type === "error") return console.error("realtime error", event.error);
  if (event.item?.role === "user") call.state.answered = true; // speech, or a button on the card
  if (event.type !== "response.done") return;
  const calls = (event.response?.output ?? []).filter((item) => item.type === "function_call");
  if (calls.length === 0) return;

  const effects: ToolEffects = { createdBookingIds: [], endCall: false };
  for (const item of calls) {
    let input: unknown = null;
    try {
      input = JSON.parse(item.arguments || "{}");
    } catch {}
    const { state, ...ids } = call;
    const result = await runRealtimeTool(item.name ?? "", input, { ...ids, now }, effects, state);
    send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: item.call_id, output: result.content } });
  }
  // after end_call the goodbye was already said, and after request_phone we wait for the customer to type
  if (!effects.endCall && !calls.some((c) => c.name === "request_phone")) send({ type: "response.create" });
}

const active = new Map<string, { callId: string; socket: WebSocket; timer: NodeJS.Timeout; state: CallState }>();

/** Keeps the number the customer typed during a live call. */
export function setCallPhone(callSessionId: string, raw: string): "ok" | "invalid_phone" | "no_call" {
  const call = active.get(callSessionId);
  if (!call) return "no_call";
  const phone = normalizePhone(raw);
  if (!phone) return "invalid_phone";
  call.state.phone = phone;
  call.state.summary = undefined; // a card with the old number can no longer be saved
  return "ok";
}

const authorization = () => ({ Authorization: `Bearer ${process.env.OPENAI_API_KEY}` });

/** Creates the WebRTC call for a browser's SDP offer and attaches the server to it. Returns the SDP answer. */
export async function startRealtimeCall(session: { id: string; restaurantId: string }, sdp: string): Promise<string> {
  if (active.has(session.id)) throw new Error("this call session is already connected");
  const form = new FormData();
  form.set("sdp", sdp);
  form.set("session", JSON.stringify(await sessionConfig(session.restaurantId)));
  const res = await fetch("https://api.openai.com/v1/realtime/calls", {
    method: "POST",
    headers: authorization(),
    body: form,
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`OpenAI answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const callId = res.headers.get("location")?.split("/").pop();
  if (!callId) throw new Error("OpenAI returned no call id");
  const answer = await res.text();

  try {
    await attach(session, callId);
  } catch (e) {
    await hangUp(callId);
    throw e;
  }
  return answer;
}

function attach(session: { id: string; restaurantId: string }, callId: string) {
  return new Promise<void>((resolve, reject) => {
    const socket = new WebSocket(`wss://api.openai.com/v1/realtime?call_id=${encodeURIComponent(callId)}`, {
      headers: authorization(),
      handshakeTimeout: 10_000,
    });
    const send = (message: object) => socket.send(JSON.stringify(message));
    const state: CallState = {};
    let queue = Promise.resolve(); // tools run one response at a time, in order
    socket.on("message", (data) => {
      queue = queue
        .then(() => handleServerEvent(JSON.parse(data.toString()), { restaurantId: session.restaurantId, callSessionId: session.id, state }, send))
        .catch((e) => console.error("realtime event failed", e));
    });
    socket.once("open", () => {
      active.set(session.id, { callId, socket, state, timer: setTimeout(() => void endRealtimeCall(session.id), MAX_CALL_MS) });
      resolve();
    });
    socket.on("error", (e) => {
      console.error("realtime sideband error", e.message);
      reject(e);
    });
    socket.on("close", () => {
      const call = active.get(session.id);
      if (call?.socket !== socket) return;
      clearTimeout(call.timer);
      active.delete(session.id);
    });
  });
}

async function hangUp(callId: string) {
  await fetch(`https://api.openai.com/v1/realtime/calls/${encodeURIComponent(callId)}/hangup`, {
    method: "POST",
    headers: authorization(),
    signal: AbortSignal.timeout(5_000),
  }).catch((e) => console.error("hangup failed", e));
}

export async function endRealtimeCall(callSessionId: string) {
  const call = active.get(callSessionId);
  if (!call) return;
  clearTimeout(call.timer);
  active.delete(callSessionId);
  await hangUp(call.callId);
  call.socket.close();
}

/** The call session, only while it is still open. */
export async function activeSession(callSessionId: string) {
  return prisma.callSession.findFirst({ where: { id: callSessionId, status: "ACTIVE" } });
}
