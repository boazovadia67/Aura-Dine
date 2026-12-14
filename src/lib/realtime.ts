// Neon Realtime: a live query that changes whenever this restaurant's booked slots or tables change.
// It carries no customer data, only a hash, so it is safe to hand to the public restaurant page.
import "server-only";
import { createRealtime, rawSql } from "@neon/realtime/server";

export type AvailabilityVersion = { id: string; version: string };

let server: ReturnType<typeof createRealtime> | undefined;

/** Returns null when Realtime is not configured; the page then works without live updates. */
export async function sealAvailability(restaurantId: string) {
  const secret = process.env.NEON_REALTIME_SECRET;
  const url = process.env.NEON_REALTIME_URL;
  if (!secret || !url) return null;
  server ??= createRealtime({ secret, db: new URL(process.env.DATABASE_URL!).pathname.slice(1) });
  const query = rawSql<AvailabilityVersion>(
    `SELECT r.id, md5(coalesce(string_agg(t.id || t.active::text || coalesce(s.id, ''), ',' ORDER BY t.id, s.id), '')) AS version
     FROM "Restaurant" r
     LEFT JOIN "Table" t ON t."restaurantId" = r.id
     LEFT JOIN "TableSlot" s ON s."tableId" = t.id
     WHERE r.id = $1
     GROUP BY r.id`,
    [restaurantId],
  );
  return { url, sealed: await server.seal({ query }) };
}
