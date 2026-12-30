// The browser talks only to the frontend; call requests are passed on to the backend.
import { backend } from "@/lib/api";

export const maxDuration = 60;

export async function POST(req: Request, { params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  if (!["start", "sdp", "turn", "phone", "end"].includes(step)) return Response.json({ error: "not_found" }, { status: 404 });
  const res = await backend(`/api/call/${step}`, { method: "POST", headers: { "content-type": "application/json" }, body: await req.text() });
  return new Response(res.body, { status: res.status, headers: { "content-type": res.headers.get("content-type") ?? "application/json" } });
}
