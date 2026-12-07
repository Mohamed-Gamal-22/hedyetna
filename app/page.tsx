"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Clock3, Gift, Heart, MapPin, ShoppingCart, Sparkles, Truck } from "lucide-react";
import { siteConfig, products } from "@/lib/site-config";
import { ProductGallery } from "@/components/product-gallery";
import { OrderForm } from "@/components/order-form";
import { RamadanScene } from "@/components/ramadan-scene";
import { CartPanel } from "@/components/cart-panel";

const digitMap: Record<string, string> = { "0": "٠", "1": "١", "2": "٢", "3": "٣", "4": "٤", "5": "٥", "6": "٦", "7": "٧", "8": "٨", "9": "٩" };
const arabicDigits = (value: string) => value.replace(/[0-9]/g, (digit) => digitMap[digit]);

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [cartItems, setCartItems] = useState<number[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState(false);

  useEffect(() => {
    setMounted(true);
    let endAt = 0;
    if (siteConfig.countdown.mode === "fixed") {
      endAt = new Date(siteConfig.countdown.fixedEndDate).getTime();
    } else {
      const key = "hadeyetna-offer-start";
      const duration = siteConfig.countdown.durationHours * 60 * 60 * 1000;
      try {
        const stored = window.localStorage.getItem(key);
        const start = stored ? Number(stored) : Date.now();
        if (!stored) window.localStorage.setItem(key, String(start));
        endAt = start + duration;
      } catch {
        endAt = Date.now() + duration;
      }
    }
    const tick = () => setRemaining(Math.max(0, endAt - Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!cartNotice) return;
    const timer = window.setTimeout(() => setCartNotice(false), 2800);
    return () => window.clearTimeout(timer);
  }, [cartNotice]);

  function addImageToCart(imageIndex: number) {
    setCartItems((items) => [...items, imageIndex]);
    setCartNotice(true);
  }

  function goToOrderForm() {
    setCartOpen(false);
    window.setTimeout(() => document.getElementById("order")?.scrollIntoView({ behavior: "smooth" }), 80);
  }

  const expired = mounted && remaining === 0 && siteConfig.countdown.onExpire === "restore-original-price";
  const shownPrice = expired ? siteConfig.priceOriginal : siteConfig.priceDiscounted;
  const clock = remaining === null ? null : {
    hours: Math.floor(remaining / 3_600_000),
    minutes: Math.floor((remaining % 3_600_000) / 60_000),
    seconds: Math.floor((remaining % 60_000) / 1000),
  };

  return (
    <main className="site-shell">
      <section className="hero-section">
        <RamadanScene />
        <header className="site-header page-container">
          <a className="brand-lockup" href="#top" aria-label="هديتنا، إلى بداية الصفحة">
            <Image src={siteConfig.logoPath} alt="هديتنا Hedytna" width={100} height={88} priority />
          </a>
          <nav className="header-actions" aria-label="روابط الطلب">
            <button type="button" className="header-cart" onClick={() => setCartOpen(true)} aria-label={`السلة، ${cartItems.length} منتجات`}><ShoppingCart size={18} /><span>السلة</span><b>{cartItems.length}</b></button>
            <a href="#order" className="header-order">اطلب هديتك الآن <ArrowLeft size={15} /></a>
          </nav>
        </header>

        <div className="hero-content page-container" id="top">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow"><span className="eyebrow-mark" /> هدية فيها معنى</p>
            <h1>بوكس رمضان…<br /><span>هدية بتفرّح</span> <em>القلب</em></h1>
            <p className="hero-subtitle"><span className="hero-bubble">✨ سجادة صلاة</span><span className="hero-bubble">📿 سبحة</span><span className="hero-bubble">📖 مصحف</span><span className="hero-bubble">🌸 مسك</span><span className="hero-bubble">🏮 فانوس رمضان</span><span className="hero-bubble hero-bubble-note">🎁 خمس هدايا متجمّعة في بوكس واحد متغلّف بشياكة 💚</span></p>
            <div className="offer-note"><Sparkles size={17} /><span>{expired ? "انتهى عرض الخصم" : "خصم رمضان لفترة محدودة"}</span></div>
            <div className="price-row">
              <span className="price-label">سعر البوكس بالكامل مع التغليف والـ Bubbles:</span>
              {expired || siteConfig.priceOriginal === shownPrice ? <p className="price-current"><strong>{arabicDigits(String(shownPrice))}</strong> <span>{siteConfig.currency}</span></p> : <>
                <p className="price-current"><strong>{arabicDigits(String(shownPrice))}</strong> <span>{siteConfig.currency}</span></p>
                <del className="price-old">{arabicDigits(String(siteConfig.priceOriginal))} {siteConfig.currency}</del>
              </>}
            </div>
            {!expired && <div className="countdown-wrap" aria-live="polite">
              <span className="countdown-label"><Clock3 size={15} /> العرض ينتهي بعد</span>
              {clock ? <div className="countdown" dir="ltr"><span><b>{String(clock.hours).padStart(2, "0")}</b><small>ساعة</small></span><i>:</i><span><b>{String(clock.minutes).padStart(2, "0")}</b><small>دقيقة</small></span><i>:</i><span><b>{String(clock.seconds).padStart(2, "0")}</b><small>ثانية</small></span></div> : <div className="countdown-skeleton" />}
            </div>}
            {siteConfig.showDeliveryOnPage && <p className="hero-delivery">التوصيل {arabicDigits(String(siteConfig.deliveryFee))} جنيه{cartItems.length > 0 && <> <span>•</span> إجمالي {arabicDigits(String(cartItems.length))} بوكس {arabicDigits(String(cartItems.length * shownPrice + siteConfig.deliveryFee))} جنيه</>}</p>}
            <div className="hero-cta-static"><Check size={19} /> اطلب دلوقتي وادفع عند الاستلام</div>
          </div>
          <div className="hero-visual"><span className="visual-halo" /><span className="visual-stamp"><Gift size={17} /> لمّة رمضان</span><ProductGallery onAddToCart={addImageToCart} /><span className="floating-note"><Heart size={15} fill="currentColor" /> من هديتنا ليك</span></div>
        </div>
        <div className="hero-bottom page-container"><span>هدية تجمع اللي بتحبه</span><span className="hero-bottom-line" /><span>وتتقدّم بحب</span></div>
      </section>

      <section className="inside-section page-container" aria-labelledby="inside-title">
        <div className="section-heading"><p className="eyebrow">تفاصيل متختارة بحب</p><h2 id="inside-title">إيه جوّه <span>البوكس؟</span></h2><p>سجادة صلاة، وسبحة، ومصحف، ومسك، وفانوس رمضان… خمس قطع متجمّعين في هدية واحدة.</p></div>
        <div className="inside-grid">{products.map((product, index) => <article className={`inside-item${product.name === "سبحة" ? " inside-item-tasbih" : ""}`} key={product.name}><span className="item-number">{arabicDigits(String(index + 1).padStart(2, "0"))}</span><span className="item-icon"><Image src={product.image} alt="" width={46} height={46} /></span><div><h3>{product.name}</h3><p>{product.description}</p></div></article>)}</div>
      </section>

      <section className="trust-section"><div className="page-container trust-row"><div className="trust-chip"><span><Check size={17} /></span><p>الدفع عند الاستلام</p></div><div className="trust-chip"><span><MapPin size={17} /></span><p>التوصيل لـ {siteConfig.deliveryAreas.join("، ")}</p></div><div className="trust-chip"><span><Gift size={17} /></span><p>تغليف هدايا فاخر</p></div></div></section>

      <section className="order-section page-container">
        <div className="order-intro"><p className="eyebrow">مستني إيه؟</p><h2>خلي رمضان<br /><span>يفتكر بالحب.</span></h2><p>اكتب بياناتك، وفريق هديتنا هيتواصل معاك لتأكيد الطلب.</p><div className="order-perks"><p><Truck size={17} /> توصيل لحد باب البيت</p><p><Heart size={17} /> هدية متحضّرة بحب</p></div></div>
        <OrderForm offerActive={!expired} priceShown={shownPrice} cartItems={cartItems} />
      </section>

      <footer className="site-footer page-container"><a className="brand-lockup" href="#top" aria-label="هديتنا Hedytna، إلى بداية الصفحة"><Image src={siteConfig.logoPath} alt="هديتنا Hedytna" width={76} height={66} /></a><p>تفاصيل صغيرة، وفرحة كبيرة.</p><span className="footer-note">بياناتك بنستخدمها لتأكيد طلبك وتوصيله فقط.</span></footer>
      <a className="sticky-cta" href="#order">اطلب هديتك الآن <ArrowLeft size={18} /></a>
      {cartNotice && <div className="cart-toast" role="status"><span className="cart-toast-check"><Check size={17} /></span><span>تمت الإضافة بنجاح إلى السلة</span></div>}
      {cartOpen && <CartPanel items={cartItems} onClose={() => setCartOpen(false)} onRemove={(itemIndex) => setCartItems((items) => items.filter((_, index) => index !== itemIndex))} onCheckout={goToOrderForm} />}
    </main>
  );
}
