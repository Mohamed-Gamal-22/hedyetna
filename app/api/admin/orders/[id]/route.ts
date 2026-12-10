import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { updateOrderStatus } from "@/lib/database";

const allowed = new Set(["new", "confirmed", "preparing", "shipped", "delivered", "cancelled"]);
export const runtime = "nodejs";
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const { status } = await request.json().catch(() => ({}));
  const id = Number((await context.params).id);
  if (!Number.isInteger(id) || !allowed.has(status)) return NextResponse.json({ error: "بيانات غير صحيحة" }, { status: 400 });
  const result = await updateOrderStatus(id, status);
  if (result.changes === 0) return NextResponse.json({ error: "الطلب غير موجود" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
