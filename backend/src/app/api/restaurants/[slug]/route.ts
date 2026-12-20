import { NextResponse } from "next/server";
import { availabilityOverview } from "@/lib/booking/service";
import { sealAvailability } from "@/lib/realtime";
import { getActiveRestaurant, hoursRows } from "@/lib/restaurants";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const r = await getActiveRestaurant((await params).slug);
  if (!r) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({
    slug: r.slug,
    name: r.name,
    imageUrl: r.imageUrl,
    imagePosition: r.imagePosition,
    cuisine: r.cuisine,
    city: r.city,
    kosher: r.kosher,
    address: r.address,
    parking: r.parking,
    hours: hoursRows(r.weeklyHours),
    availability: await availabilityOverview(r.id, { days: 7 }),
    live: await sealAvailability(r.id),
  });
}
