import { NextResponse } from "next/server";
import { login } from "@/lib/auth";

export async function POST(req: Request) {
  const fd = await req.formData();
  return NextResponse.json(await login(String(fd.get("email") ?? ""), String(fd.get("password") ?? "")));
}
