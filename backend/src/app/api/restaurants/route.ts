import { NextResponse } from "next/server";
import { hoursRows, listActiveRestaurants } from "@/lib/restaurants";

export const dynamic = "force-dynamic";

export async function GET() {
  const restaurants = await listActiveRestaurants();
  return NextResponse.json(
    restaurants.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      imageUrl: r.imageUrl,
      cuisine: r.cuisine,
      city: r.city,
      kosher: r.kosher,
      hours: hoursRows(r.weeklyHours),
    })),
  );
}
