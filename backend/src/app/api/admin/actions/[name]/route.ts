import { NextResponse } from "next/server";
import { ADMIN_ACTIONS } from "@/lib/admin";
import { getManager } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const m = await getManager(req);
  if (!m) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { name } = await params;
  if (!Object.hasOwn(ADMIN_ACTIONS, name)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json((await ADMIN_ACTIONS[name](m, await req.formData())) ?? null);
}
