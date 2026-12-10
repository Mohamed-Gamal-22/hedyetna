import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getOrder, listOrders } from "@/lib/database";
export const runtime = "nodejs";
export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  return NextResponse.json(id ? await getOrder(Number(id)) : await listOrders());
}
