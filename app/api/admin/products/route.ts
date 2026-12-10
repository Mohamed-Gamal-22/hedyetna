import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { deleteProduct, getProducts, saveProduct } from "@/lib/database";
export const runtime = "nodejs";
export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  return NextResponse.json(await getProducts());
}
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== "string" || body.name.trim().length < 2 || !Number.isFinite(Number(body.price)) || Number(body.price) < 1) return NextResponse.json({ error: "راجع اسم المنتج والسعر" }, { status: 400 });
  let image = "";
  if (typeof body.image === "string" && body.image.startsWith("/uploads/products/") && !body.image.includes("..")) image = body.image;
  if (typeof body.image === "string") {
    try {
      const url = new URL(body.image);
      if (url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com")) image = url.toString();
    } catch { /* leave invalid image empty */ }
  }
  if (!image) return NextResponse.json({ error: "ارفع صورة للمنتج قبل الحفظ." }, { status: 400 });
  const product = { name: body.name.trim(), description: String(body.description || ""), image, price: Number(body.price), active: body.active === false ? 0 : 1 };
  await saveProduct(product, body.id ? Number(body.id) : undefined);
  return NextResponse.json({ ok: true });
}
export async function DELETE(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: "منتج غير صحيح" }, { status: 400 });
  // Keep uploaded image files: older orders store the image path as a purchase snapshot.
  await deleteProduct(id);
  return NextResponse.json({ ok: true });
}
