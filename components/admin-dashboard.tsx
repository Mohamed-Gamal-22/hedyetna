"use client";

import { useMemo, useState } from "react";
import { Boxes, Check, ChevronDown, CircleDollarSign, ClipboardList, ExternalLink, ImagePlus, LayoutDashboard, LoaderCircle, LogOut, Package, Search, ShoppingBag, Trash2, Truck } from "lucide-react";
import type { Order, Product } from "@/lib/database";

type Stats = { totalOrders: number; newOrders: number; activeOrders: number; deliveredRevenue: number };
const statusInfo: Record<string, { label: string; className: string }> = {
  new: { label: "طلب جديد", className: "new" }, confirmed: { label: "تم التأكيد", className: "confirmed" },
  preparing: { label: "قيد التجهيز", className: "preparing" }, shipped: { label: "تم الشحن", className: "shipped" },
  delivered: { label: "تم التوصيل", className: "delivered" }, cancelled: { label: "ملغي", className: "cancelled" },
};
const statusOptions = Object.entries(statusInfo);
const fmt = (value: number) => new Intl.NumberFormat("ar-EG").format(value);
const dateFmt = (value: string) => new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value.replace(" ", "T") + "Z"));

export function AdminDashboard({ initialOrders, initialProducts, initialStats }: { initialOrders: Order[]; initialProducts: Product[]; initialStats: Stats }) {
  const [orders, setOrders] = useState(initialOrders);
  const [products, setProducts] = useState(initialProducts);
  const [stats, setStats] = useState(initialStats);
  const [tab, setTab] = useState<"overview" | "orders" | "products">("overview");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [busyId, setBusyId] = useState(0);
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [imagePreview, setImagePreview] = useState<{ image: string; name: string } | null>(null);

  const filteredOrders = useMemo(() => orders.filter(order => {
    const term = query.trim().toLowerCase();
    return (!term || [order.order_number, order.customer_name, order.phone].some(value => value.toLowerCase().includes(term))) && (statusFilter === "all" || order.status === statusFilter);
  }), [orders, query, statusFilter]);

  async function changeStatus(order: Order, status: string) {
    setBusyId(order.id); setNotice("");
    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error("تعذر تحديث حالة الطلب");
      const updated = orders.map(item => item.id === order.id ? { ...item, status } : item);
      setOrders(updated); recalc(updated, products); setNotice("تم تحديث حالة الطلب");
    } catch (e) { setNotice(e instanceof Error ? e.message : "حصل خطأ"); }
    finally { setBusyId(0); }
  }
  function recalc(nextOrders: Order[], nextProducts: Product[]) {
    setStats({ totalOrders: nextOrders.length, newOrders: nextOrders.filter(o => o.status === "new").length, activeOrders: nextOrders.filter(o => ["confirmed", "preparing", "shipped"].includes(o.status)).length, deliveredRevenue: nextOrders.filter(o => o.status === "delivered").reduce((sum, o) => sum + o.total, 0) });
    setProducts(nextProducts);
  }
  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!editing) return;
    if (!editing.image) { setUploadError("ارفع صورة للمنتج قبل الحفظ."); return; }
    setBusyId(-1); setNotice("");
    const form = new FormData(event.currentTarget);
    const body = { id: editing.id || undefined, name: form.get("name"), description: form.get("description"), image: editing.image, price: Number(form.get("price")), active: form.get("active") === "on" };
    try {
      const response = await fetch("/api/admin/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "تعذر حفظ المنتج");
      const fresh = await fetch("/api/admin/products"); const nextProducts: Product[] = await fresh.json();
      setProducts(nextProducts); setEditing(null); setNotice("تم حفظ المنتج");
      const catalog = await fetch("/api/products", { cache: "no-store" }).then(r=>r.json());
      window.dispatchEvent(new CustomEvent("admin-product-updated", { detail: catalog }));
    } catch (e) { setNotice(e instanceof Error ? e.message : "حصل خطأ"); }
    finally { setBusyId(0); }
  }
  async function uploadImage(file?: File) {
    if (!file || !editing) return;
    setUploadBusy(true); setUploadError("");
    try {
      const form = new FormData(); form.set("file", file);
      const response = await fetch("/api/admin/upload", { method: "POST", body: form });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "تعذر رفع الصورة");
      setEditing(current=>current?{...current,image:data.image}:current);
    } catch (e) { setUploadError(e instanceof Error?e.message:"تعذر رفع الصورة"); }
    finally { setUploadBusy(false); }
  }
  async function removeProduct(product: Product) {
    if (!window.confirm(`حذف المنتج «${product.name}»؟`)) return;
    try {
      const response=await fetch(`/api/admin/products?id=${product.id}`,{method:"DELETE"});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"تعذر حذف المنتج");
      const next=await fetch("/api/admin/products").then(r=>r.json());setProducts(next);setNotice("تم حذف المنتج");
      const catalog=await fetch("/api/products",{cache:"no-store"}).then(r=>r.json());window.dispatchEvent(new CustomEvent("admin-product-updated",{detail:catalog}));
    } catch(e) { setNotice(e instanceof Error?e.message:"تعذر حذف المنتج"); }
  }
  async function logout() { await fetch("/api/admin/logout", { method: "POST" }); window.location.href = "/admin/login"; }

  return <main className="admin-shell" dir="rtl">
    <aside className="admin-sidebar">
      <a className="admin-brand" href="/"><span className="admin-brand-icon"><Boxes size={22}/></span><span>هديتنا<small>لوحة الإدارة</small></span></a>
      <p className="admin-nav-label">القائمة الرئيسية</p>
      <button className={`admin-nav-item ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}><LayoutDashboard size={18}/>نظرة عامة</button>
      <button className={`admin-nav-item ${tab === "orders" ? "active" : ""}`} onClick={() => setTab("orders")}><ClipboardList size={18}/>الطلبات<span className="admin-nav-count">{stats.newOrders}</span></button>
      <button className={`admin-nav-item ${tab === "products" ? "active" : ""}`} onClick={() => setTab("products")}><Package size={18}/>المنتجات</button>
      <div className="admin-sidebar-bottom"><a href="/" target="_blank" rel="noreferrer"><ExternalLink size={16}/>عرض الموقع</a><button onClick={logout}><LogOut size={16}/>تسجيل الخروج</button></div>
    </aside>
    <section className="admin-main">
      <header className="admin-topbar"><div><p className="admin-eyebrow">مساحة العمل</p><h1>{tab === "overview" ? "نظرة عامة" : tab === "orders" ? "إدارة الطلبات" : "إدارة المنتجات"}</h1></div><div className="admin-topbar-right"><span className="admin-live"><i/>متصل</span><span className="admin-avatar">هـ</span></div></header>
      {notice && <p className="admin-notice" role="status"><Check size={16}/>{notice}<button onClick={()=>setNotice("")}>×</button></p>}
      {tab === "overview" && <div className="admin-content">
        <div className="admin-welcome"><div><span>أهلاً بيك 👋</span><h2>تابع شغل هديتنا من مكان واحد</h2><p>راجع الطلبات الجديدة والمنتجات المعروضة.</p></div><span className="admin-welcome-art"><ShoppingBag size={43}/></span></div>
        <div className="admin-stats-grid">
          <StatCard icon={<ClipboardList/>} label="إجمالي الطلبات" value={fmt(stats.totalOrders)} tone="green"/>
          <StatCard icon={<Package/>} label="طلبات جديدة" value={fmt(stats.newOrders)} tone="orange"/>
          <StatCard icon={<Truck/>} label="طلبات قيد التنفيذ" value={fmt(stats.activeOrders)} tone="blue"/>
          <StatCard icon={<CircleDollarSign/>} label="مبيعات الطلبات المكتملة" value={`${fmt(stats.deliveredRevenue)} ج.م`} tone="purple"/>
        </div>
        <section className="admin-panel"><div className="admin-panel-heading"><div><h2>أحدث الطلبات</h2><p>آخر الطلبات اللي اتسجلت على الموقع</p></div><button className="admin-secondary" onClick={()=>setTab("orders")}>كل الطلبات<ChevronDown size={15}/></button></div><OrdersTable orders={orders.slice(0,6)} busyId={busyId} onStatus={changeStatus} onPreview={setImagePreview}/></section>
      </div>}
      {tab === "orders" && <div className="admin-content"><section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>كل الطلبات</h2><p>ابحث برقم الطلب أو اسم العميل أو رقم الموبايل</p></div><span className="admin-order-total">{fmt(orders.length)} طلب</span></div>
        <div className="admin-filters"><label className="admin-search"><Search size={17}/><input placeholder="ابحث عن طلب..." value={query} onChange={e=>setQuery(e.target.value)}/></label><select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">كل الحالات</option>{statusOptions.map(([key,val])=><option key={key} value={key}>{val.label}</option>)}</select></div>
        <OrdersTable orders={filteredOrders} busyId={busyId} onStatus={changeStatus} onPreview={setImagePreview}/>{filteredOrders.length===0&&<div className="admin-empty">مفيش طلبات مطابقة للبحث.</div>}
      </section></div>}
      {tab === "products" && <div className="admin-content"><section className="admin-panel">
      <div className="admin-panel-heading"><div><h2>المنتجات</h2><p>تحكم في المنتجات والأسعار والصور</p></div><button className="admin-primary compact" onClick={()=>setEditing({id:0,name:"",description:"",image:"",price:0,active:1})}><Package size={16}/>إضافة منتج</button></div>
        {products.length===0?<div className="admin-empty">مفيش منتجات لسه. ابدأ بإضافة منتج وارفع صورته.</div>:<div className="admin-products-grid">{products.map(product=><article className="admin-product-card" key={product.id}><div className="admin-product-image">{product.image&&<img src={product.image} alt="" />}</div><div className="admin-product-copy"><div className="admin-product-name"><h3>{product.name}</h3><span className={product.active?"product-active":"product-inactive"}>{product.active?"نشط":"مخفي"}</span></div><p>{product.description || "بدون وصف"}</p><div className="admin-product-meta"><b>{fmt(product.price)} ج.م</b></div><button className="admin-edit-button" onClick={()=>setEditing(product)}>تعديل المنتج</button><button className="admin-delete-button" onClick={()=>removeProduct(product)}><Trash2 size={14}/>حذف المنتج</button></div></article>)}</div>}
      </section></div>}
    </section>
    {editing && <div className="admin-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setEditing(null)}}><form className="admin-modal" onSubmit={saveProduct}>
      <div className="admin-modal-head"><div><p className="admin-eyebrow">بيانات المنتج</p><h2>{editing.id?"تعديل المنتج":"إضافة منتج"}</h2></div><button type="button" className="admin-modal-close" onClick={()=>setEditing(null)}>×</button></div>
      <label className="admin-label">اسم المنتج<input name="name" required minLength={2} defaultValue={editing.name}/></label>
      <label className="admin-label">الوصف<input name="description" defaultValue={editing.description}/></label>
      <label className="admin-label">صورة المنتج<input className="admin-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>uploadImage(e.target.files?.[0])}/><span className="admin-file-hint">JPG أو PNG أو WEBP · حتى 4 ميجابايت</span></label>
      {uploadError&&<p className="admin-error" role="alert">{uploadError}</p>}
      {uploadBusy&&<p className="admin-uploading"><LoaderCircle className="spin" size={16}/> جارٍ رفع الصورة…</p>}
      {editing.image&&<div className="admin-upload-preview"><img src={editing.image} alt="معاينة صورة المنتج"/><span>معاينة الصورة</span></div>}
      <input type="hidden" name="image" value={editing.image}/>
      <label className="admin-label">السعر (جنيه)<input name="price" type="number" min="1" required defaultValue={editing.price}/></label>
      <label className="admin-checkbox"><input type="checkbox" name="active" defaultChecked={!!editing.active}/> المنتج نشط ومتاح</label>
      <div className="admin-modal-actions"><button type="button" className="admin-secondary" onClick={()=>setEditing(null)}>إلغاء</button><button className="admin-primary" disabled={busyId===-1}>{busyId===-1?<LoaderCircle className="spin" size={17}/>:<Check size={17}/>}حفظ المنتج</button></div>
    </form></div>}
    {imagePreview&&<div className="admin-image-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setImagePreview(null)}} onKeyDown={event=>{if(event.key==="Escape")setImagePreview(null)}}><section className="admin-image-modal" role="dialog" aria-modal="true" aria-label={`صورة ${imagePreview.name}`}><button type="button" className="admin-image-modal-close" onClick={()=>setImagePreview(null)} aria-label="إغلاق">×</button><img src={imagePreview.image} alt={imagePreview.name}/><p>{imagePreview.name}</p></section></div>}
  </main>;
}

function StatCard({icon,label,value,tone}:{icon:React.ReactNode;label:string;value:string;tone:string}) { return <article className="admin-stat-card"><span className={`admin-stat-icon ${tone}`}>{icon}</span><div><p>{label}</p><strong>{value}</strong></div></article>; }

function OrdersTable({orders,busyId,onStatus,onPreview}:{orders:Order[];busyId:number;onStatus:(order:Order,status:string)=>void;onPreview:(image:{image:string;name:string}|null)=>void}) {
  return <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>رقم الطلب</th><th>العميل</th><th>العنوان بالتفصيل</th><th>التاريخ</th><th>المنتجات</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>{orders.map(order=><tr key={order.id}>
    <td><b className="order-number">{order.order_number}</b><small className="admin-cell-sub">{fmt(order.items?.length || 1)} منتج</small></td>
    <td><b>{order.customer_name}</b><small className="admin-cell-sub" dir="ltr">{order.phone}</small></td><td className="admin-address-cell">{order.address}{order.location&&<a href={order.location} target="_blank" rel="noreferrer" className="admin-location-link">عرض اللوكيشن</a>}</td><td className="admin-date">{dateFmt(order.created_at)}</td>
    <td><div className="admin-order-products">{order.items?.map((item,index)=><div className="admin-order-product" key={`${order.id}-${index}`}>{item.image&&<button type="button" className="admin-order-image-button" onClick={()=>onPreview({image:item.image,name:item.product_name})} aria-label={`عرض صورة ${item.product_name}`}><img src={item.image} alt=""/></button>}<span>{item.product_name}</span></div>) || "—"}</div></td><td><b>{fmt(order.total)} ج.م</b></td>
    <td><label className={`admin-status-select ${statusInfo[order.status]?.className || "new"}`}>{busyId===order.id?<LoaderCircle className="spin" size={14}/>:<select aria-label={`حالة الطلب ${order.order_number}`} value={order.status} onChange={e=>onStatus(order,e.target.value)}>{statusOptions.map(([key,val])=><option key={key} value={key}>{val.label}</option>)}</select>}<ChevronDown size={13}/></label></td>
  </tr>)}</tbody></table></div>;
}
