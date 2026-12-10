"use client";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, LoaderCircle, Mail, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      if (!response.ok) { const data = await response.json(); throw new Error(data.error || "تعذر تسجيل الدخول"); }
      router.replace("/admin"); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "تعذر تسجيل الدخول"); }
    finally { setBusy(false); }
  }
  return <main className="admin-login-page" dir="rtl"><form className="admin-login-card" onSubmit={submit}>
    <span className="admin-login-icon"><ShieldCheck size={30} /></span><p className="admin-eyebrow">هديتنا · لوحة الإدارة</p><h1>تسجيل دخول المدير</h1><p className="admin-muted">سجل دخولك لإدارة الطلبات والمنتجات.</p>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <label className="admin-label" htmlFor="admin-email">البريد الإلكتروني</label><div className="admin-password-field"><Mail size={18} /><input id="admin-email" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required dir="ltr" /></div>
    <label className="admin-label" htmlFor="admin-password" style={{marginTop:14}}>كلمة المرور</label><div className="admin-password-field"><KeyRound size={18} /><input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required /></div>
    <button className="admin-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={18}/> : "دخول آمن"}</button><a className="admin-back-link" href="/">العودة للموقع</a>
  </form></main>;
}
