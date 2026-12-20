import { NextResponse } from "next/server";
import { requestPasswordReset, resetPassword } from "@/lib/auth";

export async function POST(req: Request, { params }: { params: Promise<{ step: string }> }) {
  const { step } = await params;
  const fd = await req.formData();
  const email = String(fd.get("email") ?? "");
  if (step === "request") {
    await requestPasswordReset(email);
    return NextResponse.json({ ok: true });
  }
  if (step === "confirm") return NextResponse.json(await resetPassword(email, String(fd.get("code") ?? ""), String(fd.get("password") ?? "")));
  return NextResponse.json({ error: "not_found" }, { status: 404 });
}
