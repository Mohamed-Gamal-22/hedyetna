"use client";

import Image from "next/image";
import { ArrowLeft, Trash2, X } from "lucide-react";

const photoPath = (index: number) => `/images/slider/gift-${index + 1}.jpeg`;

export function CartPanel({ items, onClose, onRemove, onCheckout }: {
  items: number[];
  onClose: () => void;
  onRemove: (itemIndex: number) => void;
  onCheckout: () => void;
}) {
  return <div className="cart-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" dir="rtl">
      <header className="cart-panel-heading"><div><p className="eyebrow">اختياراتك</p><h2 id="cart-title">سلة المنتجات <span>({items.length})</span></h2></div><button className="cart-close" type="button" onClick={onClose} aria-label="إغلاق السلة"><X /></button></header>
      {items.length ? <>
        <div className="cart-items">{items.map((imageIndex, itemIndex) => <article className="cart-item" key={`${itemIndex}-${imageIndex}`}>
          <div className="cart-item-image"><Image src={photoPath(imageIndex)} alt={`صورة المنتج ${imageIndex + 1}`} fill sizes="76px" /></div>
          <div className="cart-item-copy"><strong>اختيار بوكس رقم {imageIndex + 1}</strong><small>بوكس هديتنا</small></div>
          <button className="cart-remove" type="button" onClick={() => onRemove(itemIndex)} aria-label={`حذف بوكس رقم ${imageIndex + 1}`}><Trash2 size={17} /></button>
        </article>)}</div>
        <button className="button button-primary cart-checkout" type="button" onClick={onCheckout}>متابعة إلى الفورم <ArrowLeft size={18} /></button>
      </> : <div className="cart-empty"><span>سلتك لسه فاضية</span><p>اختار صورة البوكس واضغط «أضف الـ BOX للسلة».</p><button className="button button-primary" type="button" onClick={onClose}>اختار صورك</button></div>}
    </section>
  </div>;
}
