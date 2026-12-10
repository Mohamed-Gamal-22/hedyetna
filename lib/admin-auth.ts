import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "hadeyetna_admin";
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const secret = process.env.ADMIN_PASSWORD;
const key = process.env.ADMIN_SESSION_SECRET || secret;
const demoCredentials = process.env.VERCEL !== "1" && adminEmail === "admin22@gmail.com" && secret === "admin22";

function signature(payload: string) {
  if (!key) throw new Error("Admin session secret is not configured.");
  return createHmac("sha256", key).update(payload).digest("hex");
}

export function credentialsConfigured() { return Boolean(adminEmail && secret && (demoCredentials || (secret.length >= 12 && key && key.length >= 32))); }
export function verifyCredentials(email: string, value: string) {
  if (!credentialsConfigured() || !secret || !adminEmail) return false;
  if (email.trim().toLowerCase() !== adminEmail) return false;
  if (demoCredentials) return value === secret;
  const left = Buffer.from(value);
  const right = Buffer.from(secret);
  return left.length === right.length && timingSafeEqual(left, right);
}
export async function createAdminSession() {
  const payload = `admin:${adminEmail}:${Date.now() + 1000 * 60 * 60 * 24 * 7}`;
  const store = await cookies();
  store.set(cookieName, `${payload}.${signature(payload)}`, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function clearAdminSession() { (await cookies()).delete(cookieName); }
export async function isAdmin() {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !credentialsConfigured()) return false;
  const separator = token.lastIndexOf(".");
  if (separator < 0) return false;
  const payload = token.slice(0, separator);
  const received = Buffer.from(token.slice(separator + 1));
  const expected = Buffer.from(signature(payload));
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return false;
  const expiry = Number(payload.slice(payload.lastIndexOf(":") + 1));
  return payload.startsWith(`admin:${adminEmail}:`) && Number.isFinite(expiry) && expiry > Date.now();
}
