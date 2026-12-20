import { NextResponse } from "next/server";
import { getManager } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { isValidDate, toLocal } from "@/lib/time";

/** Data for one manager screen, always scoped to the signed-in manager's restaurant (§18). */
export async function GET(req: Request, { params }: { params: Promise<{ page: string }> }) {
  const m = await getManager(req);
  if (!m) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const restaurantId = m.restaurantId;

  switch ((await params).page) {
    case "me": {
      const r = await prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId }, select: { name: true, slug: true } });
      return NextResponse.json({ email: m.email, ...r });
    }
    case "bookings": {
      const requested = new URL(req.url).searchParams.get("date");
      const date = requested && isValidDate(requested) ? requested : toLocal(new Date()).date;
      return NextResponse.json(
        await prisma.booking.findMany({
          where: { restaurantId, date },
          include: { table: { select: { label: true } } },
          orderBy: [{ time: "asc" }, { createdAt: "asc" }],
        }),
      );
    }
    case "tables":
      return NextResponse.json(await prisma.table.findMany({ where: { restaurantId }, orderBy: [{ area: "asc" }, { label: "asc" }] }));
    case "hours": {
      const today = toLocal(new Date()).date;
      const [weekly, exceptions] = await Promise.all([
        prisma.weeklyHours.findMany({ where: { restaurantId } }),
        prisma.hoursException.findMany({ where: { restaurantId, date: { gte: today } }, orderBy: { date: "asc" } }),
      ]);
      return NextResponse.json({ weekly, exceptions });
    }
    case "settings":
      return NextResponse.json(await prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId } }));
    case "messages": {
      const [callbacks, sms] = await Promise.all([
        prisma.callbackRequest.findMany({ where: { restaurantId }, orderBy: [{ handled: "asc" }, { createdAt: "desc" }], take: 50 }),
        prisma.smsLog.findMany({ where: { restaurantId }, orderBy: { sentAt: "desc" }, take: 50 }),
      ]);
      return NextResponse.json({ callbacks, sms });
    }
    default:
      return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
}
