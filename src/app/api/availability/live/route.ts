import { sealAvailability } from "@/lib/realtime";
import { getActiveRestaurant } from "@/lib/restaurants";

// Renews the sealed live query (they expire after a minute). The restaurant id is resolved server-side.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { slug?: unknown } | null;
  const r = typeof body?.slug === "string" ? await getActiveRestaurant(body.slug) : null;
  const live = r ? await sealAvailability(r.id) : null;
  if (!live) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json(live.sealed, { headers: { "Cache-Control": "no-store" } });
}
