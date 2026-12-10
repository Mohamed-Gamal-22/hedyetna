import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getDashboardStats, getProducts, listOrdersWithItems } from "@/lib/database";
import { AdminDashboard } from "@/components/admin-dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const [orders, products, stats] = await Promise.all([listOrdersWithItems(), getProducts(), getDashboardStats()]);
  return <AdminDashboard initialOrders={orders} initialProducts={products} initialStats={stats} />;
}
