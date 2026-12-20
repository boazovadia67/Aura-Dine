// The only way the frontend reaches data: HTTP calls to the backend service.
import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:3001";
export const SESSION_COOKIE = "aura_admin";
export const SESSION_HOURS = 8;

export function backend(path: string, init?: RequestInit) {
  return fetch(`${BACKEND_URL}${path}`, { cache: "no-store", ...init });
}

/** A public GET. Returns null for 404. */
export async function publicData<T>(path: string): Promise<T | null> {
  const res = await backend(path);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Backend ${path} answered ${res.status}`);
  return res.json();
}

/** A manager request. Sends the session token and goes to the login page when the backend rejects it. */
export async function managerFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) redirect("/admin/login");
  const res = await backend(path, { ...init, headers: { authorization: `Bearer ${token}` } });
  if (res.status === 401) redirect("/admin/login");
  if (!res.ok) throw new Error(`Backend ${path} answered ${res.status}`);
  return res.json();
}
