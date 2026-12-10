"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Clock3, Gift, Heart, MapPin, ShoppingCart, Sparkles, Truck } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { ProductGallery } from "@/components/product-gallery";
import { OrderForm } from "@/components/order-form";
import { RamadanScene } from "@/components/ramadan-scene";
import { CartPanel } from "@/components/cart-panel";
import type { StoreProduct } from "@/components/product-gallery";

const digitMap: Record<string, string> = { "0": "٠", "1": "١", "2": "٢", "3": "٣", "4": "٤", "5": "٥", "6": "٦", "7": "٧", "8": "٨", "9": "٩" };
const arabicDigits = (value: string) => value.replace(/[0-9]/g, (digit) => digitMap[digit]);

export default function HomePage() {
  const [mounted, setMounted] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [cartItems, setCartItems] = useState<number[]>([]);
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState(false);

  useEffect(() => {
    setMounted(true);
    const updateProducts = (data: { products?: StoreProduct[] } | null) => {
      const products = data?.products || [];
      setStoreProducts(products);
      setProductsLoading(false);
    };
    const refresh = () => fetch("/api/products", { cache: "no-store" }).then((response) => response.ok ? response.json() : null).then(updateProducts).catch(() => setProductsLoading(false));
    const onAdminUpdate = (event: Event) => updateProducts((event as CustomEvent<{ products?: StoreProduct[] }>).detail);
    window.addEventListener("admin-product-updated", onAdminUpdate);
    void refresh();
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
    return () => { window.clearInterval(timer); window.removeEventListener("admin-product-updated", onAdminUpdate); };
  }, []);

  useEffect(() => {
    if (!cartNotice) return;
    const timer = window.setTimeout(() => setCartNotice(false), 2800);
    return () => window.clearTimeout(timer);
  }, [cartNotice]);

  function addImageToCart(productId: number) {
    setCartItems((items) => [...items, productId]);
    setCartNotice(true);
  }

  function goToOrderForm() {
    setCartOpen(false);
    window.setTimeout(() => document.getElementById("order")?.scrollIntoView({ behavior: "smooth" }), 80);
  }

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
            <h1>اختار الـ Box<br/><span>اللي تحب تهادي بيه حبايبك ❤️</span></h1>
            {storeProducts.length>0&&siteConfig.showDeliveryOnPage&&<p className="hero-delivery">التوصيل {arabicDigits(String(siteConfig.deliveryFee))} جنيه{cartItems.length>0&&<> <span>•</span> قيمة المنتجات {arabicDigits(String(cartItems.reduce((sum,id)=>sum+(storeProducts.find(product=>product.id===id)?.price||0),0)))} جنيه</>}</p>}
          {storeProducts.length>0&&<div className="hero-cta-static"><Check size={19} /> اطلب دلوقتي وادفع عند الاستلام</div>}
          </div>
          <div className="hero-visual"><span className="visual-halo" /><span className="visual-stamp"><Gift size={17} /> منتجات هديتنا</span><ProductGallery products={storeProducts} loading={productsLoading} onAddToCart={addImageToCart} /><span className="floating-note"><Heart size={15} fill="currentColor" /> من هديتنا ليك</span></div>
        </div>
        <div className="hero-bottom page-container"><span>هدية تجمع اللي بتحبه</span><span className="hero-bottom-line" /><span>وتتقدّم بحب</span></div>
      </section>

      {storeProducts.length>0&&<section className="trust-section"><div className="page-container trust-row"><div className="trust-chip"><span><Check size={17} /></span><p>الدفع عند الاستلام</p></div><div className="trust-chip"><span><MapPin size={17} /></span><p>التوصيل لـ {siteConfig.deliveryAreas.join("، ")}</p></div><div className="trust-chip"><span><Gift size={17} /></span><p>تغليف هدايا فاخر</p></div></div></section>}

      {storeProducts.length>0&&<section className="order-section page-container">
        <div className="order-intro"><p className="eyebrow">مستني إيه؟</p><h2>خلي هديتك<br /><span>تفرّح اللي بتحبه.</span></h2><p>اكتب بياناتك، وفريق هديتنا هيتواصل معاك لتأكيد الطلب.</p><div className="order-perks"><p><Truck size={17} /> توصيل لحد باب البيت</p><p><Heart size={17} /> هدية متحضّرة بحب</p></div></div>
        <OrderForm cartItems={cartItems} products={storeProducts} onOrderSuccess={() => { setCartItems([]); setCartOpen(false); }} />
      </section>}

      <footer className="site-footer page-container"><a className="brand-lockup" href="#top" aria-label="هديتنا Hedytna، إلى بداية الصفحة"><Image src={siteConfig.logoPath} alt="هديتنا Hedytna" width={76} height={66} /></a><p>تفاصيل صغيرة، وفرحة كبيرة.</p><span className="footer-note">بياناتك بنستخدمها لتأكيد طلبك وتوصيله فقط.</span></footer>
      {cartNotice && <div className="cart-toast" role="status"><span className="cart-toast-check"><Check size={17} /></span><span>تمت الإضافة بنجاح إلى السلة</span></div>}
      {cartOpen && <CartPanel items={cartItems} products={storeProducts} onClose={() => setCartOpen(false)} onRemove={(itemIndex) => setCartItems((items) => items.filter((_, index) => index !== itemIndex))} onCheckout={goToOrderForm} />}
    </main>
  );
}
