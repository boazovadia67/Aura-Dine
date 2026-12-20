// Manager actions. The caller authenticates the manager; every write is scoped to their restaurant (§18).
import { z } from "zod";
import { prisma } from "./db";
import type { ManagerSession } from "./auth";
import { cancelBooking, markNoShow } from "./booking/service";
import { MAX_PHOTO_BYTES, deletePhotoByUrl, putRestaurantPhoto } from "./storage";
import { isValidDate } from "./time";

export type FormState = { error?: string; ok?: string } | undefined;

const HHMM = z.string().regex(/^([01]\d|2[0-4]):[0-5]\d$/, "שעה בפורמט HH:MM");

// ---------- bookings ----------

async function cancelByManager(m: ManagerSession, fd: FormData): Promise<FormState> {
  await cancelBooking({ restaurantId: m.restaurantId, bookingId: String(fd.get("bookingId")), bySystem: true });
  return undefined;
}

async function noShow(m: ManagerSession, fd: FormData): Promise<FormState> {
  await markNoShow(m.restaurantId, String(fd.get("bookingId")));
  return undefined;
}

// ---------- tables ----------

const TableForm = z.object({
  label: z.string().trim().min(1).max(20),
  seats: z.coerce.number().int().min(1).max(30),
  area: z.enum(["INSIDE", "OUTSIDE"]),
});

async function addTable(m: ManagerSession, fd: FormData): Promise<FormState> {
  const p = TableForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "בדקו את פרטי השולחן." };
  await prisma.table.create({ data: { ...p.data, restaurantId: m.restaurantId } });
  return { ok: "השולחן נוסף." };
}

async function toggleTable(m: ManagerSession, fd: FormData): Promise<FormState> {
  const t = await prisma.table.findFirst({ where: { id: String(fd.get("tableId")), restaurantId: m.restaurantId } });
  if (t) await prisma.table.update({ where: { id: t.id }, data: { active: !t.active } });
  return undefined;
}

// ---------- hours ----------

async function saveWeeklyHours(m: ManagerSession, fd: FormData): Promise<FormState> {
  const rows = [];
  for (let d = 0; d < 7; d++) {
    const closed = fd.get(`closed_${d}`) === "on";
    const open = String(fd.get(`open_${d}`) ?? "");
    const close = String(fd.get(`close_${d}`) ?? "");
    if (!closed && (!HHMM.safeParse(open).success || !HHMM.safeParse(close).success)) return { error: "בדקו את השעות (HH:MM)." };
    rows.push({ weekday: d, closed, open: open || "12:00", close: close || "23:00" });
  }
  await prisma.$transaction(
    rows.map((r) =>
      prisma.weeklyHours.upsert({
        where: { restaurantId_weekday: { restaurantId: m.restaurantId, weekday: r.weekday } },
        update: r,
        create: { ...r, restaurantId: m.restaurantId },
      }),
    ),
  );
  return { ok: "שעות הפעילות נשמרו." };
}

async function addException(m: ManagerSession, fd: FormData): Promise<FormState> {
  const date = String(fd.get("date") ?? "");
  const closed = fd.get("closed") === "on";
  const open = String(fd.get("open") ?? "");
  const close = String(fd.get("close") ?? "");
  const note = String(fd.get("note") ?? "").slice(0, 80);
  if (!isValidDate(date)) return { error: "בחרו תאריך." };
  if (!closed && (!HHMM.safeParse(open).success || !HHMM.safeParse(close).success)) return { error: "הזינו שעות פתיחה וסגירה או סמנו סגור." };
  const data = { closed, open: closed ? null : open, close: closed ? null : close, note };
  await prisma.hoursException.upsert({
    where: { restaurantId_date: { restaurantId: m.restaurantId, date } },
    update: data,
    create: { ...data, date, restaurantId: m.restaurantId },
  });
  return { ok: "החריג נשמר." };
}

async function deleteException(m: ManagerSession, fd: FormData): Promise<FormState> {
  await prisma.hoursException.deleteMany({ where: { id: String(fd.get("id")), restaurantId: m.restaurantId } });
  return undefined;
}

// ---------- settings ----------

const SettingsForm = z.object({
  seatingMinutes: z.coerce.number().int().min(30).max(300),
  cancelCutoffMinutes: z.union([z.literal(""), z.coerce.number().int().min(0).max(10080)]),
  cancellationPolicyText: z.string().trim().max(300),
  personaStyle: z.enum(["warm", "formal", "casual"]),
  menuUrl: z.union([z.literal(""), z.url()]),
  parking: z.string().trim().max(300),
});

async function saveSettings(m: ManagerSession, fd: FormData): Promise<FormState> {
  const p = SettingsForm.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "בדקו את הערכים בטופס." };
  const d = p.data;
  await prisma.restaurant.update({
    where: { id: m.restaurantId },
    data: {
      seatingMinutes: d.seatingMinutes,
      cancelCutoffMinutes: d.cancelCutoffMinutes === "" ? null : d.cancelCutoffMinutes,
      cancellationPolicyText: d.cancellationPolicyText,
      personaStyle: d.personaStyle,
      menuUrl: d.menuUrl || null,
      parking: d.parking,
      allowBookingWhenClosed: fd.get("allowBookingWhenClosed") === "on",
    },
  });
  return { ok: "ההגדרות נשמרו." };
}

// ---------- photo ----------

async function uploadPhoto(m: ManagerSession, fd: FormData): Promise<FormState> {
  const file = fd.get("photo");
  if (!(file instanceof File) || file.size === 0) return { error: "בחרו קובץ תמונה." };
  if (file.size > MAX_PHOTO_BYTES) return { error: "התמונה גדולה מ-4MB." };
  const imageUrl = await putRestaurantPhoto(m.restaurantId, new Uint8Array(await file.arrayBuffer()));
  if (!imageUrl) return { error: "אפשר להעלות רק JPG, PNG או WEBP." };
  const before = await prisma.restaurant.findUniqueOrThrow({ where: { id: m.restaurantId }, select: { imageUrl: true } });
  await prisma.restaurant.update({ where: { id: m.restaurantId }, data: { imageUrl, imagePosition: "center" } });
  await deletePhotoByUrl(before.imageUrl).catch((e) => console.error("Old photo not deleted", e));
  return { ok: "התמונה עודכנה." };
}

// ---------- callbacks ----------

async function markCallbackHandled(m: ManagerSession, fd: FormData): Promise<FormState> {
  await prisma.callbackRequest.updateMany({ where: { id: String(fd.get("id")), restaurantId: m.restaurantId }, data: { handled: true } });
  return undefined;
}

export const ADMIN_ACTIONS: Record<string, (m: ManagerSession, fd: FormData) => Promise<FormState>> = {
  cancelBooking: cancelByManager,
  noShow,
  addTable,
  toggleTable,
  saveWeeklyHours,
  addException,
  deleteException,
  saveSettings,
  markCallbackHandled,
  uploadPhoto,
};
