// Renewal of the live-board token is handled by the backend.
import { backend } from "@/lib/api";

export async function POST(req: Request) {
  const res = await backend("/api/availability/live", { method: "POST", headers: { "content-type": "application/json" }, body: await req.text() });
  return new Response(res.body, { status: res.status, headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" } });
}
