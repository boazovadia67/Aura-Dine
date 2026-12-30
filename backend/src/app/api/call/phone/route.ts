import { NextResponse } from "next/server";
import { z } from "zod";
import { setCallPhone } from "@/lib/agent/realtime";

const Body = z.object({ sessionId: z.string().min(1), phone: z.string().min(1).max(30) });

/** The number typed into the phone window of a live call. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  const result = setCallPhone(parsed.data.sessionId, parsed.data.phone);
  if (result === "ok") return NextResponse.json({ ok: true });
  return NextResponse.json({ error: result }, { status: result === "invalid_phone" ? 422 : 409 });
}
