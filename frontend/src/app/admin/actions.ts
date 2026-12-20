"use server";
// Manager actions. The backend checks the session and scopes every write to the manager's restaurant (§18).
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, SESSION_HOURS, backend, managerFetch } from "@/lib/api";

export type FormState = { error?: string; ok?: string } | undefined;

async function post<T>(path: string, fd: FormData): Promise<T> {
  const res = await backend(path, { method: "POST", body: fd });
  if (!res.ok) throw new Error(`Backend ${path} answered ${res.status}`);
  return res.json();
}

async function run(name: string, page: string, fd: FormData): Promise<FormState> {
  const state = await managerFetch<FormState | null>(`/api/admin/actions/${name}`, { method: "POST", body: fd });
  revalidatePath(page);
  return state ?? undefined;
}

// ---------- auth ----------

export async function loginAction(_s: FormState, fd: FormData): Promise<FormState> {
  const r = await post<{ ok: true; token: string } | { ok: false; error: "invalid" | "locked" }>("/api/admin/login", fd);
  if (!r.ok) return { error: r.error === "locked" ? "יותר מדי ניסיונות כושלים. נסו שוב בעוד 15 דקות." : "דוא״ל או סיסמה שגויים." };
  (await cookies()).set(SESSION_COOKIE, r.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
  redirect("/admin");
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

export async function requestResetAction(_s: FormState, fd: FormData): Promise<FormState> {
  await post("/api/admin/reset/request", fd);
  return { ok: "אם הכתובת רשומה במערכת, נשלח אליה קוד איפוס." };
}

export async function resetPasswordAction(_s: FormState, fd: FormData): Promise<FormState> {
  const r = await post<{ ok: true } | { ok: false; error: "invalid" | "expired" | "too_many_attempts" | "weak_password" }>("/api/admin/reset/confirm", fd);
  if (r.ok) redirect("/admin/login?reset=1");
  const msg = {
    invalid: "הקוד שגוי.",
    expired: "פג תוקף הקוד. בקשו קוד חדש.",
    too_many_attempts: "יותר מדי ניסיונות. בקשו קוד חדש.",
    weak_password: "הסיסמה צריכה להכיל לפחות 8 תווים.",
  }[r.error];
  return { error: msg };
}

// ---------- manager screens ----------

export async function cancelBookingAction(fd: FormData) {
  await run("cancelBooking", "/admin", fd);
}

export async function noShowAction(fd: FormData) {
  await run("noShow", "/admin", fd);
}

export async function addTableAction(_s: FormState, fd: FormData): Promise<FormState> {
  return run("addTable", "/admin/tables", fd);
}

export async function toggleTableAction(fd: FormData) {
  await run("toggleTable", "/admin/tables", fd);
}

export async function saveWeeklyHoursAction(_s: FormState, fd: FormData): Promise<FormState> {
  return run("saveWeeklyHours", "/admin/hours", fd);
}

export async function addExceptionAction(_s: FormState, fd: FormData): Promise<FormState> {
  return run("addException", "/admin/hours", fd);
}

export async function deleteExceptionAction(fd: FormData) {
  await run("deleteException", "/admin/hours", fd);
}

export async function saveSettingsAction(_s: FormState, fd: FormData): Promise<FormState> {
  return run("saveSettings", "/admin/settings", fd);
}

export async function markCallbackHandledAction(fd: FormData) {
  await run("markCallbackHandled", "/admin/messages", fd);
}

export async function uploadPhotoAction(_s: FormState, fd: FormData): Promise<FormState> {
  const state = await run("uploadPhoto", "/admin/settings", fd);
  revalidatePath("/", "layout"); // the photo also shows on the public pages
  return state;
}
