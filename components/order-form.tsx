"use client";

import { FormEvent, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, LoaderCircle, MapPin, ShieldCheck } from "lucide-react";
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

export function OrderForm({ offerActive, priceShown, cartItems }: { offerActive: boolean; priceShown: number; cartItems: number[] }) {
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues, string>>>({});
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [cartError, setCartError] = useState(false);
  const [whatsAppUrl, setWhatsAppUrl] = useState("");
  const boxesSubtotal = cartItems.length * priceShown;
  const orderTotal = boxesSubtotal + siteConfig.deliveryFee;

  function requestLocation() {
    startCheckout();
    if (!navigator.geolocation) {
      setLocationStatus("error");
      return;
    }
    setLocationStatus("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        update("location", `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`);
        setLocationStatus("ready");
      },
      () => setLocationStatus("error"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  const update = (field: keyof FormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cartItems.length === 0) {
      setCartError(true);
      return;
    }
    setCartError(false);
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    const lines = [
      "طلب جديد من هديتنا",
      `عدد البوكسات: ${cartItems.length}`,
      `سعر البوكس الواحد: ${priceShown} ${siteConfig.currency}`,
      "البوكسات المختارة:",
      ...cartItems.map((imageIndex, itemIndex) => `بوكس رقم ${imageIndex + 1} (${itemIndex + 1}): ${window.location.origin}/images/slider/gift-${imageIndex + 1}.jpeg`),
      `الاسم: ${values.name.trim()}`,
      `العنوان: ${values.address.trim()}`,
      `موقع العنوان: ${values.location.trim() || "لم تتم مشاركة الموقع"}`,
      `رقم الموبايل: ${normalizeDigits(values.phone)}`,
      `رقم موبايل آخر: ${values.phone2 ? normalizeDigits(values.phone2) : "غير مضاف"}`,
      `إجمالي سعر البوكسات (${cartItems.length} × ${priceShown}): ${boxesSubtotal} ${siteConfig.currency}`,
      `التوصيل: ${siteConfig.deliveryFee} ${siteConfig.currency}`,
      `الإجمالي النهائي: ${orderTotal} ${siteConfig.currency}`,
    ];
    const url = `https://wa.me/201148948425?text=${encodeURIComponent(lines.join("\n"))}`;
    setWhatsAppUrl(url);
  }

  return (
    <section id="order" className="order-card" aria-labelledby="order-title">
      <>
        <div className="order-heading"><span className="order-icon"><ShieldCheck size={22} /></span><div><p className="eyebrow">خطوة أخيرة</p><h2 id="order-title">املا بياناتك وإحنا هنكلمك نأكد الطلب</h2></div></div>
        <p className="cart-summary">في السلة <strong>{cartItems.length}</strong> بوكسات مختارة</p>
        <form onSubmit={submit} noValidate>
          {cartError && <p className="form-alert" role="alert">ضيف الـ BOX للسلة الأول قبل ما تبعت الطلب.</p>}
          <div className="field"><label htmlFor="name">الاسم <span>*</span></label><input id="name" name="name" autoComplete="name" required value={values.name} onFocus={() => startCheckout()} onChange={(event) => update("name", event.target.value)} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} placeholder="اكتب اسمك" />{errors.name && <small id="name-error" className="field-error">{errors.name}</small>}</div>
          <div className="field"><label htmlFor="address">العنوان بالتفصيل <span>*</span></label><textarea id="address" name="address" autoComplete="street-address" required rows={3} value={values.address} onFocus={() => startCheckout()} onChange={(event) => update("address", event.target.value)} aria-invalid={!!errors.address} aria-describedby={errors.address ? "address-error" : undefined} placeholder="المحافظة، المنطقة، الشارع، رقم البيت" />{errors.address && <small id="address-error" className="field-error">{errors.address}</small>}</div>
          <div className="field"><label>لوكيشن العنوان <span className="optional">اختياري</span></label><button className="location-button" type="button" onClick={requestLocation} disabled={locationStatus === "loading"}>{locationStatus === "loading" ? <LoaderCircle className="spin" size={18} /> : <MapPin size={18} />}{locationStatus === "loading" ? "بنحدد موقعك الحالي…" : locationStatus === "ready" ? "تم تحديد موقعك" : "مشاركة موقعي الحالي"}</button><small className={`location-hint${locationStatus === "error" ? " location-error" : ""}`} aria-live="polite">{locationStatus === "error" ? "تعذر الوصول للموقع. اسمح للموقع باستخدام موقعك وحاول مرة أخرى." : locationStatus === "ready" ? "هنرسل رابط موقعك مع بيانات الطلب على واتساب." : "اضغط واسمح للمتصفح بالوصول لموقعك الحالي."}</small></div>
          <div className="field"><label htmlFor="phone">رقم الموبايل <span>*</span></label><input id="phone" name="tel" type="tel" inputMode="numeric" autoComplete="tel-national" required value={values.phone} onFocus={() => startCheckout()} onChange={(event) => update("phone", event.target.value)} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} placeholder="01xxxxxxxxx" dir="ltr" />{errors.phone && <small id="phone-error" className="field-error">{errors.phone}</small>}</div>
          <div className="field"><label htmlFor="phone2">رقم موبايل آخر <span className="optional">اختياري</span></label><input id="phone2" name="tel-national" type="tel" inputMode="numeric" autoComplete="tel-national" value={values.phone2} onFocus={() => startCheckout()} onChange={(event) => update("phone2", event.target.value)} aria-invalid={!!errors.phone2} aria-describedby={errors.phone2 ? "phone2-error" : undefined} placeholder="01xxxxxxxxx" dir="ltr" />{errors.phone2 && <small id="phone2-error" className="field-error">{errors.phone2}</small>}</div>
          <button type="submit" className="button button-primary submit-button">اطلب الآن <ArrowLeft size={18} /></button>
          {siteConfig.showDeliveryOnPage && <div className="delivery-total"><p>عدد البوكسات <b>{cartItems.length}</b> × سعر البوكس {priceShown} = <b>{boxesSubtotal} جنيه</b></p><p>التوصيل <b>{siteConfig.deliveryFee} جنيه</b> (مرة واحدة)</p><p className="order-final-total">الإجمالي النهائي <b>{orderTotal} جنيه</b></p></div>}
          <p className="privacy-note">بياناتك بنستخدمها لتأكيد الطلب وتوصيله فقط.</p>
        </form>
      </>
      {whatsAppUrl && createPortal(
        <div className="order-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setWhatsAppUrl(""); }}>
          <section className="order-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="order-confirm-title" dir="rtl">
            <span className="order-confirm-icon"><Check size={28} /></span>
            <p className="eyebrow">هديتنا</p>
            <h2 id="order-confirm-title">تم حجز الطلب</h2>
            <p className="order-confirm-instructions">لإكمال عملية الشراء، برجاء المتابعة إلى واتساب.</p>
            <a className="button button-primary order-confirm-submit" href={whatsAppUrl}>المتابعة إلى واتساب <ArrowLeft size={18} /></a>
            <button className="order-confirm-edit" type="button" onClick={() => setWhatsAppUrl("")}>مراجعة البيانات</button>
          </section>
        </div>, document.body)}
    </section>
  );
}

function startCheckout() {
  const windowWithPixel = window as Window & { fbq?: (...args: unknown[]) => void; checkoutStarted?: boolean };
  if (!windowWithPixel.checkoutStarted && windowWithPixel.fbq) {
    windowWithPixel.checkoutStarted = true;
    windowWithPixel.fbq("track", "InitiateCheckout");
  }
}
