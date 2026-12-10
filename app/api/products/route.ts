import { NextResponse } from "next/server";
import { getProducts } from "@/lib/database";
export const runtime = "nodejs";
export async function GET() {
  const products = (await getProducts()).filter(product => product.active).map(product => ({ id: product.id, name: product.name, description: product.description, image: product.image, price: product.price, available: true }));
  return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
}
