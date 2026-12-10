"use client";

import { FormEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, LoaderCircle, MapPin, ShieldCheck, ShoppingCart } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { normalizeDigits } from "@/lib/validation";

type FormValues = { name: string; address: string; location: string; phone: string; phone2: string };
const empty: FormValues = { name: "", address: "", location: "", phone: "", phone2: "" };

function validate(values: FormValues) {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  if (values.name.trim().length < 3) errors.name = "اكتب الاسم ثلاث حروف على الأقل.";
  if (values.address.trim().length < 10) errors.address = "اكتب العنوان بالتفصيل، 10 حروف على الأقل.";
  const mobile = /^01[0125][0-9]{8}$/;
  if (!mobile.test(normalizeDigits(values.phone))) errors.phone = "رقم الموبايل لازم يكون 11 رقم مصري.";
  if (values.phone2 && !mobile.test(normalizeDigits(values.phone2))) errors.phone2 = "رقم الموبايل الإضافي مش صحيح.";
  return errors;
}

export function OrderForm({ cartItems, products, onOrderSuccess }: { cartItems: number[]; products: import("@/components/product-gallery").StoreProduct[]; onOrderSuccess: () => void }) {
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [submitting, setSubmitting] = useState(false);
  const [orderNumber, setOrderNumber] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [cartAlertOpen, setCartAlertOpen] = useState(false);
  const boxesSubtotal = cartItems.reduce((sum,id)=>sum+(products.find(product=>product.id===id)?.price||0),0);
  const productAvailable = cartItems.length>0 && cartItems.every(id=>products.some(item=>item.id===id));
  const orderTotal = boxesSubtotal + siteConfig.deliveryFee;

  useEffect(() => {
    if (!confirmationOpen && !cartAlertOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setConfirmationOpen(false); setCartAlertOpen(false); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmationOpen, cartAlertOpen]);

  function requestLocation() {
    startCheckout();
    if (!navigator.geolocation) { setLocationStatus("error"); return; }
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { update("location", `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`); setLocationStatus("ready"); },
      () => setLocationStatus("error"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  const update = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cartItems.length === 0) {
      setCartAlertOpen(true);
      setSubmitError("");
      return;
    }
    if (!productAvailable) { setSubmitError("أحد المنتجات لم يعد متاحًا. حدّث الصفحة."); return; }
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { name: values.name.trim(), address: values.address.trim(), location: values.location.trim(), phone: normalizeDigits(values.phone), phone2: values.phone2 ? normalizeDigits(values.phone2) : "" },
          items: cartItems.map((productId) => ({ productId, quantity: 1 })),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "حصلت مشكلة وإحنا بنسجل الطلب.");
      onOrderSuccess();
      setOrderNumber(payload.order.orderNumber);
      setConfirmationOpen(true);
      setValues(empty);
      const windowWithPixel = window as Window & { fbq?: (...args: unknown[]) => void };
      windowWithPixel.fbq?.("track", "Lead");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "تعذر تسجيل الطلب. حاول مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="order" className="order-card" aria-labelledby="order-title">
      <>
        <div className="order-heading"><span className="order-icon"><ShieldCheck size={22} /></span><div><p className="eyebrow">خطوة أخيرة</p><h2 id="order-title">املا بياناتك وإحنا هنتواصل معاك</h2></div></div>
        <p className="cart-summary">في السلة <strong>{cartItems.length}</strong> منتجات مختارة</p>
        <form onSubmit={submit} noValidate>
          {submitError && <p className="form-alert" role="alert">{submitError}</p>}
          <div className="field"><label htmlFor="name">الاسم <span>*</span></label><input id="name" name="name" autoComplete="name" required minLength={3} value={values.name} onFocus={startCheckout} onChange={(event) => update("name", event.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} placeholder="اكتب اسمك" />{errors.name && <small id="name-error" className="field-error">{errors.name}</small>}</div>
          <div className="field"><label htmlFor="address">العنوان بالتفصيل <span>*</span></label><textarea id="address" name="address" autoComplete="street-address" required rows={3} value={values.address} onFocus={startCheckout} onChange={(event) => update("address", event.target.value)} aria-invalid={!!errors.address} aria-describedby={errors.address ? "address-error" : undefined} placeholder="المحافظة، المنطقة، الشارع، رقم البيت" />{errors.address && <small id="address-error" className="field-error">{errors.address}</small>}</div>
          <div className="field"><label>لوكيشن العنوان <span className="optional">اختياري</span></label><button className="location-button" type="button" onClick={requestLocation} disabled={locationStatus === "loading"}>{locationStatus === "loading" ? <LoaderCircle className="spin" size={18} /> : <MapPin size={18} />}{locationStatus === "loading" ? "بنحدد موقعك الحالي…" : locationStatus === "ready" ? "تم تحديد موقعك" : "مشاركة موقعي الحالي"}</button><small className={`location-hint${locationStatus === "error" ? " location-error" : ""}`} aria-live="polite">{locationStatus === "error" ? "تعذر الوصول للموقع. اسمح للموقع باستخدام موقعك وحاول مرة أخرى." : locationStatus === "ready" ? "هيتسجل رابط موقعك مع بيانات الطلب." : "اضغط واسمح للمتصفح بالوصول لموقعك الحالي."}</small></div>
          <div className="field"><label htmlFor="phone">رقم الموبايل <span>*</span></label><input id="phone" name="tel" type="tel" inputMode="numeric" autoComplete="tel-national" required minLength={11} maxLength={11} value={values.phone} onFocus={startCheckout} onChange={(event) => update("phone", event.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} placeholder="01xxxxxxxxx" dir="ltr" />{errors.phone && <small id="phone-error" className="field-error">{errors.phone}</small>}</div>
          <div className="field"><label htmlFor="phone2">رقم موبايل آخر <span className="optional">اختياري</span></label><input id="phone2" name="tel-national" type="tel" inputMode="numeric" autoComplete="tel-national" value={values.phone2} onFocus={startCheckout} onChange={(event) => update("phone2", event.target.value)} aria-invalid={!!errors.phone2} aria-describedby={errors.phone2 ? "phone2-error" : undefined} placeholder="01xxxxxxxxx" dir="ltr" />{errors.phone2 && <small id="phone2-error" className="field-error">{errors.phone2}</small>}</div>
          <button type="submit" className="button button-primary submit-button" disabled={submitting}>{submitting ? <><LoaderCircle className="spin" size={18} /> بنسجل طلبك…</> : <>اطلب الآن <ArrowLeft size={18} /></>}</button>
          <div className="delivery-total"><p>قيمة المنتجات <b>{boxesSubtotal} جنيه</b></p><p>التوصيل <b>{siteConfig.deliveryFee} جنيه</b> (مرة واحدة)</p><p className="order-final-total">الإجمالي النهائي <b>{orderTotal} جنيه</b></p></div>
          <p className="privacy-note">بياناتك بنستخدمها لتأكيد طلبك وتوصيله فقط.</p>
        </form>
      </>
      {confirmationOpen && createPortal(<div className="order-confirm-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setConfirmationOpen(false);}}>
        <section className="order-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="order-confirm-title" dir="rtl">
          <span className="order-confirm-icon"><Check size={28}/></span><p className="eyebrow">هديتنا</p><h2 id="order-confirm-title">تم تأكيد طلبك</h2>
          <p>رقم طلبك: <strong dir="ltr">{orderNumber}</strong></p><p className="order-confirm-description">فريقنا هيتواصل معاك لتأكيد البيانات والتوصيل.</p>
          <button type="button" className="button button-primary order-confirm-close" onClick={()=>setConfirmationOpen(false)}>تمام</button>
        </section>
      </div>,document.body)}
      {cartAlertOpen && createPortal(<div className="order-confirm-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setCartAlertOpen(false);}}>
        <section className="order-confirm-dialog cart-alert-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cart-alert-title" dir="rtl">
          <span className="order-confirm-icon cart-alert-icon"><ShoppingCart size={25}/></span><p className="eyebrow">تنبيه</p><h2 id="cart-alert-title">ما اخترتش أي منتج للطلب</h2><p className="order-confirm-description">ضيف منتج للسلة الأول علشان تقدر تكمل طلبك.</p>
          <button type="button" className="button button-primary order-confirm-close" onClick={()=>setCartAlertOpen(false)}>فهمت</button>
        </section>
      </div>,document.body)}
    </section>
  );
}

function startCheckout() {
  const windowWithPixel = window as Window & { fbq?: (...args: unknown[]) => void; checkoutStarted?: boolean };
  if (!windowWithPixel.checkoutStarted && windowWithPixel.fbq) { windowWithPixel.checkoutStarted = true; windowWithPixel.fbq("track", "InitiateCheckout"); }
}
