"use client";

import Image from "next/image";
import { ArrowLeft, ImageOff, Trash2, X } from "lucide-react";
import type { StoreProduct } from "@/components/product-gallery";

export function CartPanel({ items, products, onClose, onRemove, onCheckout }: {
  items: number[]; products: StoreProduct[]; onClose: () => void; onRemove: (itemIndex: number) => void; onCheckout: () => void;
}) {
  return <div className="cart-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)onClose();}}>
    <section className="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" dir="rtl">
      <header className="cart-panel-heading"><div><p className="eyebrow">اختياراتك</p><h2 id="cart-title">سلة المنتجات <span>({items.length})</span></h2></div><button className="cart-close" type="button" onClick={onClose} aria-label="إغلاق السلة"><X/></button></header>
      {items.length?<><div className="cart-items">{items.map((id,index)=>{const product=products.find(item=>item.id===id);if(!product)return null;return <article className="cart-item" key={`${index}-${id}`}>
        <div className="cart-item-image">{product.image?<Image src={product.image} alt={product.name} fill sizes="76px"/>:<ImageOff size={20}/>}</div><div className="cart-item-copy"><strong>{product.name}</strong><small>{product.price} جنيه</small></div><button className="cart-remove" type="button" onClick={()=>onRemove(index)} aria-label={`حذف ${product.name}`}><Trash2 size={17}/></button>
      </article>})}</div><button className="button button-primary cart-checkout" type="button" onClick={onCheckout}>متابعة إلى الفورم <ArrowLeft size={18}/></button></>:<div className="cart-empty"><span>سلتك لسه فاضية</span><p>اختار منتج واضغط «أضف إلى السلة».</p><button className="button button-primary" type="button" onClick={onClose}>اختار منتجاتك</button></div>}
    </section>
  </div>;
}
