import { NextResponse } from "next/server";
import { createAdminSession, verifyCredentials } from "@/lib/admin-auth";

export async function POST(request: Request) {
  const { email, password } = await request.json().catch(() => ({}));
  if (typeof email !== "string" || typeof password !== "string" || !verifyCredentials(email, password)) return NextResponse.json({ error: "البريد الإلكتروني أو كلمة المرور غير صحيحة." }, { status: 401 });
  await createAdminSession();
  return NextResponse.json({ ok: true });
}
