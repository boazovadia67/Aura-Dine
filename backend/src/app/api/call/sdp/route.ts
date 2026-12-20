import { NextResponse } from "next/server";
import { z } from "zod";
import { activeSession, realtimeEnabled, startRealtimeCall } from "@/lib/agent/realtime";

const Body = z.object({ sessionId: z.string().min(1), sdp: z.string().min(1).max(20_000) });

/** Connects the browser's WebRTC offer to the OpenAI realtime agent. The API key never leaves the server. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!realtimeEnabled()) return NextResponse.json({ error: "not_configured" }, { status: 404 });

  const session = await activeSession(parsed.data.sessionId);
  if (!session) return NextResponse.json({ error: "session_not_active" }, { status: 409 });

  try {
    return NextResponse.json({ sdp: await startRealtimeCall(session, parsed.data.sdp) });
  } catch (e) {
    console.error("realtime call failed", e);
    return NextResponse.json({ error: "realtime_unavailable" }, { status: 502 });
  }
}
