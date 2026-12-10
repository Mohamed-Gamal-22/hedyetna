import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { siteConfig } from "@/lib/site-config";
import { createOrder, getProduct } from "@/lib/database";
import { normalizeDigits } from "@/lib/validation";

export const runtime = "nodejs";
const mobile = /^01[0125][0-9]{8}$/;
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const customer = body?.customer;
  const items = body?.items;
  if (!customer || typeof customer.name !== "string" || customer.name.trim().length < 3 || typeof customer.address !== "string" || customer.address.trim().length < 10) return NextResponse.json({ error: "راجع الاسم والعنوان." }, { status: 400 });
  const phone = normalizeDigits(String(customer.phone || ""));
  const phone2 = normalizeDigits(String(customer.phone2 || ""));
  if (!mobile.test(phone) || (phone2 && !mobile.test(phone2))) return NextResponse.json({ error: "رقم الموبايل غير صحيح." }, { status: 400 });
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) return NextResponse.json({ error: "السلة غير صحيحة." }, { status: 400 });
  const safeItems: { productId: number; name: string; image: string; quantity: number; unitPrice: number }[] = [];
  const quantities = new Map<number, number>();
  for (const item of items) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 20) return NextResponse.json({ error: "تفاصيل المنتجات غير صحيحة." }, { status: 400 });
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
  }
  for (const [productId, quantity] of quantities) {
    const product = await getProduct(productId);
    if (!product || !product.active || product.price < 1) return NextResponse.json({ error: "أحد المنتجات لم يعد متاحًا." }, { status: 409 });
    safeItems.push({ productId: product.id, name: product.name, image: product.image, quantity, unitPrice: product.price });
  }
  if (safeItems.length === 0) return NextResponse.json({ error: "السلة غير صحيحة." }, { status: 400 });
  const subtotal = safeItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const orderNumber = `HD-${Date.now().toString().slice(-8)}-${randomBytes(2).toString("hex").toUpperCase()}`;
  try {
    const id = await createOrder({
      orderNumber,
      customer: { name: customer.name.trim().slice(0, 160), phone, phone2, address: customer.address.trim().slice(0, 1000), location: typeof customer.location === "string" ? customer.location.slice(0, 300) : "" },
      subtotal, deliveryFee: siteConfig.deliveryFee, total: subtotal + siteConfig.deliveryFee, items: safeItems,
    });
    return NextResponse.json({ order: { id, orderNumber } }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_UNAVAILABLE") return NextResponse.json({ error: "أحد المنتجات لم يعد متاحًا. حدّث الصفحة وحاول مرة أخرى." }, { status: 409 });
    throw error;
  }
}
