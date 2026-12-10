"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageOff, ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";

export type StoreProduct = { id: number; name: string; description: string; image: string; price: number; available: boolean };

export function ProductGallery({ products, loading, onAddToCart }: { products: StoreProduct[]; loading: boolean; onAddToCart: (productId: number) => void }) {
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [paused, setPaused] = useState(false);
  const product = products[active];
  const change = (delta: number) => setActive(current => (current + delta + products.length) % products.length);
  useEffect(() => {
    if (paused || products.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive(current => (current + 1) % products.length), 5200);
    return () => window.clearInterval(timer);
  }, [paused, products.length]);

  if (loading) return <div className="gallery-empty gallery-loading" role="status" aria-label="جار تحميل المنتجات"><span className="gallery-loading-spinner"/></div>;
  if (!product) return <div className="gallery-empty"><span><ImageOff size={32}/></span><strong>مفيش داتا</strong></div>;
  return <div className="gallery" role="region" aria-roledescription="عارض منتجات" aria-label="منتجات المتجر" onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)} onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)} onKeyDown={event=>{if(event.key==="ArrowLeft")change(1);if(event.key==="ArrowRight")change(-1);}}>
    <div className="gallery-main">
      {product.image && !failed[product.image] ? <Image key={product.image} src={product.image} alt={product.name} fill priority={active===0} sizes="(max-width: 760px) 92vw, 500px" className="gallery-photo" onError={()=>setFailed(state=>({...state,[product.image]:true}))}/> : <div className="image-placeholder"><ImageOff size={34}/><span>{product.name}</span></div>}
      {products.length>1&&<><button className="gallery-arrow gallery-prev" aria-label="المنتج السابق" onClick={()=>change(-1)}><ChevronRight size={19}/></button><button className="gallery-arrow gallery-next" aria-label="المنتج التالي" onClick={()=>change(1)}><ChevronLeft size={19}/></button></>}
      <button className="gallery-add-button" type="button" onClick={()=>onAddToCart(product.id)}><ShoppingCart size={19}/><span>أضف الـ BOX للسلة</span></button>
      {products.length>1&&<span className="gallery-count" dir="ltr">{active+1} / {products.length}</span>}
    </div>
    {products.length>1&&<div className="gallery-thumbnails" role="tablist" aria-label="اختار منتج">
      {products.map((item,index)=><button key={item.id} role="tab" aria-selected={index===active} aria-label={item.name} className={`gallery-thumb ${index===active?"is-active":""}`} onClick={()=>setActive(index)}>{item.image&&!failed[item.image]?<Image src={item.image} alt="" fill sizes="76px" onError={()=>setFailed(state=>({...state,[item.image]:true}))}/>:<ImageOff size={18}/>}</button>)}
    </div>}
  </div>;
}
