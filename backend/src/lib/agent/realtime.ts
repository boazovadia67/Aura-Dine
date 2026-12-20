// OpenAI Realtime voice agent. The browser streams audio straight to OpenAI over WebRTC, while this server
// holds a second "sideband" connection to the same call and runs every tool itself. Tools are scoped to the
// restaurant of the server-side call session (§18), and only the database decides what was saved.
import WebSocket from "ws";
import { isOpenAt } from "../booking/engine";
import { loadRules } from "../booking/service";
import { prisma } from "../db";
import { buildSystemPrompt, greetingFor, turnContext } from "./prompt";
import { runTool, toolDefinitions, type ToolEffects } from "./tools";

export const REALTIME_MODEL = process.env.OPENAI_REALTIME_MODEL || "gpt-realtime-2.1";
const MAX_CALL_MS = 10 * 60_000; // a forgotten tab must not keep spending

export function realtimeEnabled() {
  return Boolean(process.env.OPENAI_API_KEY);
}

export async function sessionConfig(restaurantId: string, now = new Date()) {
  const { rules, restaurant } = await loadRules(restaurantId);
  const instructions = `${buildSystemPrompt(restaurant)}

# שיחה קולית חיה
אתה שומע את הלקוח ומדבר בקול. המשפט הראשון שלך בשיחה, מילה במילה: "${greetingFor(restaurant.name)}"
מספרי טלפון ושעות חזור עליהם ספרה אחר ספרה כדי לוודא ששמעת נכון.

${turnContext(now, isOpenAt(rules, now), rules.bookingDaysAhead)}`;
  return {
    type: "realtime",
    model: REALTIME_MODEL,
    instructions,
    tools: toolDefinitions().map((t) => ({ type: "function", name: t.name, description: t.description, parameters: t.input_schema })),
    audio: {
      input: { transcription: { model: "gpt-4o-transcribe", language: "he" }, turn_detection: { type: "semantic_vad" } },
      output: { voice: "marin" },
    },
  };
}

interface ServerEvent {
  type: string;
  response?: { output?: { type: string; name?: string; call_id?: string; arguments?: string }[] };
  error?: unknown;
}

/** Runs the tools a finished response asked for and hands the results back to the model. */
export async function handleServerEvent(
  event: ServerEvent,
  call: { restaurantId: string; callSessionId: string },
  send: (message: object) => void,
  now = new Date(),
) {
  if (event.type === "error") return console.error("realtime error", event.error);
  if (event.type !== "response.done") return;
  const calls = (event.response?.output ?? []).filter((item) => item.type === "function_call");
  if (calls.length === 0) return;

  const effects: ToolEffects = { createdBookingIds: [], endCall: false };
  for (const item of calls) {
    let input: unknown = null;
    try {
      input = JSON.parse(item.arguments || "{}");
    } catch {}
    const result = await runTool(item.name ?? "", input, { ...call, now }, effects);
    send({ type: "conversation.item.create", item: { type: "function_call_output", call_id: item.call_id, output: result.content } });
  }
  // after end_call the goodbye was already said
  if (!effects.endCall) send({ type: "response.create" });
}

const active = new Map<string, { callId: string; socket: WebSocket; timer: NodeJS.Timeout }>();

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
    let queue = Promise.resolve(); // tools run one response at a time, in order
    socket.on("message", (data) => {
      queue = queue
        .then(() => handleServerEvent(JSON.parse(data.toString()), { restaurantId: session.restaurantId, callSessionId: session.id }, send))
        .catch((e) => console.error("realtime event failed", e));
    });
    socket.once("open", () => {
      active.set(session.id, { callId, socket, timer: setTimeout(() => void endRealtimeCall(session.id), MAX_CALL_MS) });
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
