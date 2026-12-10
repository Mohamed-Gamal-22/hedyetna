import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { put } from "@vercel/blob";

export const runtime = "nodejs";
const imageTypes: Record<string, { extension: string; signature: (bytes: Buffer) => boolean }> = {
  "image/jpeg": { extension: "jpg", signature: bytes => bytes[0]===0xff&&bytes[1]===0xd8&&bytes[2]===0xff },
  "image/png": { extension: "png", signature: bytes => bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])) },
  "image/webp": { extension: "webp", signature: bytes => bytes.toString("ascii",0,4)==="RIFF"&&bytes.toString("ascii",8,12)==="WEBP" },
};
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "اختار صورة أولًا." }, { status: 400 });
  if (file.size < 1 || file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "حجم الصورة لازم يكون 4 ميجابايت أو أقل." }, { status: 400 });
  const type = imageTypes[file.type];
  if (!type) return NextResponse.json({ error: "الصيغ المدعومة: JPG أو PNG أو WEBP." }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!type.signature(bytes)) return NextResponse.json({ error: "محتوى الملف مش صورة صالحة." }, { status: 400 });
  const name = `products/${randomUUID()}.${type.extension}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(name, bytes, { access: "public", addRandomSuffix: false, contentType: file.type });
    return NextResponse.json({ image: blob.url }, { status: 201 });
  }
  if (process.env.VERCEL) return NextResponse.json({ error: "اربط Vercel Blob بالمشروع قبل رفع الصور." }, { status: 503 });
  const directory = path.join(process.cwd(), "public", "uploads", "products");
  await mkdir(directory, { recursive: true });
  const localName = `${randomUUID()}.${type.extension}`;
  await writeFile(path.join(directory, localName), bytes, { flag: "wx" });
  return NextResponse.json({ image: `/uploads/products/${localName}` }, { status: 201 });
}
