"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area,
} from "recharts";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  DollarSign,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import type { Category, Coupon, Order, Product, Review } from "@/lib/types";
import { formatDate, formatPrice } from "@/lib/format";
import { PatternModal } from "./admin/PatternModal";
import { PdfFilesModal } from "./admin/PdfFilesModal";
import { SettingsPanel } from "./admin/SettingsPanel";
import { LanguageSwitcher, useI18n } from "./I18nProvider";

type AdminSection =
  | "overview"
  | "products"
  | "orders"
  | "categories"
  | "customers"
  | "reviews"
  | "coupons"
  | "messages"
  | "settings";

interface OverviewData {
  kpis: {
    revenue_cents: number;
    paid_orders: number;
    total_orders: number;
    avg_order_cents: number;
    active_products: number;
    total_customers: number;
    total_downloads: number;
    newsletter_subscribers: number;
  };
  monthlySales: Array<{ month: string; revenue: number; orders: number }>;
  categoryRevenue: Array<{ name: string; revenue: number; units: number }>;
  topProducts: Array<{
    id: number;
    title: string;
    slug: string;
    price_cents: number;
    sales_count: number;
    rating_avg: number;
    image: string;
    category_name: string;
  }>;
  recentOrders: Array<{
    order_number: string;
    customer_name: string;
    customer_email: string;
    total_cents: number;
    status: string;
    payment_provider: string;
    created_at: string;
  }>;
  recentDownloads?: Array<{
    id: number;
    downloaded_at: string;
    user_name: string;
    download_label: string;
    product_title: string;
  }>;
}

interface CustomerRow {
  id: number;
  name: string;
  email: string;
  role: "customer" | "admin";
  preferred_aida: number;
  created_at: string;
  order_count: number;
  total_spent_cents: number;
}

interface ContactMessageRow {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "unread" | "read" | "replied";
  created_at: string;
}

interface SubscriberRow {
  id: number;
  email: string;
  source: string;
  subscribed_at: string;
}

export function AdminDashboard() {
  const router = useRouter();
  const { user, authLoading, logout, showToast } = useStore();
  const { t } = useI18n();
  const [section, setSection] = useState<AdminSection>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [messages, setMessages] = useState<ContactMessageRow[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);

  // Modals
  const [showProdModal, setShowProdModal] = useState(false);
  const [editingProd, setEditingProd] = useState<Product | null>(null);
  const [pdfManagerProdId, setPdfManagerProdId] = useState<number | null>(null);
  const [deleteTargetProd, setDeleteTargetProd] = useState<Product | null>(null);
  const [deletingProd, setDeletingProd] = useState(false);

  // Filters & search
  const [prodSearch, setProdSearch] = useState("");
  const [prodCatFilter, setProdCatFilter] = useState("all");
  const [prodStatusFilter, setProdStatusFilter] = useState<"all" | "active" | "archived">("all");

  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");
  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const [customerSearch, setCustomerSearch] = useState("");
  const [customerRoleFilter, setCustomerRoleFilter] = useState<"all" | "customer" | "admin">("all");

  const [reviewFilter, setReviewFilter] = useState<"all" | "approved" | "hidden">("all");

  // Categories form (create + edit)
  const [catForm, setCatForm] = useState({ name: "", description: "", sort_order: "10", image_url: "/images/categories/love.jpg" });
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  // Coupons create form
  const [newCoupon, setNewCoupon] = useState({
    code: "",
    description: "",
    discount_type: "percent" as "percent" | "fixed",
    discount_value: "15",
    min_order: "0",
    max_uses: "",
    expires_at: "",
  });

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [ovR, pR, cR, oR, cuR, rR, cpR, mR] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/products"),
        fetch("/api/admin/categories"),
        fetch("/api/admin/orders"),
        fetch("/api/admin/customers"),
        fetch("/api/admin/reviews"),
        fetch("/api/admin/coupons"),
        fetch("/api/admin/messages"),
      ]);
      if (ovR.ok) setOverview(await ovR.json());
      if (pR.ok) setProducts(((await pR.json()) as { products: Product[] }).products || []);
      if (cR.ok) setCategories(((await cR.json()) as { categories: Category[] }).categories || []);
      if (oR.ok) setOrders(((await oR.json()) as { orders: Order[] }).orders || []);
      if (cuR.ok) setCustomers(((await cuR.json()) as { customers: CustomerRow[] }).customers || []);
      if (rR.ok) setReviews(((await rR.json()) as { reviews: Review[] }).reviews || []);
      if (cpR.ok) setCoupons(((await cpR.json()) as { coupons: Coupon[] }).coupons || []);
      if (mR.ok) {
        const md = (await mR.json()) as {
          messages: ContactMessageRow[];
          subscribers: SubscriberRow[];
        };
        setMessages(md.messages || []);
        setSubscribers(md.subscribers || []);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.replace("/auth/login?next=/admin");
      } else if (user.role !== "admin") {
        router.replace("/account");
      } else {
        void loadAll();
      }
    }
  }, [user, authLoading, router, loadAll]);

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => m.status === "unread").length,
    [messages]
  );

  const pdfManagerProd = useMemo(
    () => products.find((p) => p.id === pdfManagerProdId) || null,
    [products, pdfManagerProdId]
  );

  // Filtered lists
  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.title.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      if (prodCatFilter !== "all" && String(p.category_id) !== prodCatFilter) return false;
      if (prodStatusFilter === "active" && !p.is_active) return false;
      if (prodStatusFilter === "archived" && p.is_active) return false;
      return true;
    });
  }, [products, prodSearch, prodCatFilter, prodStatusFilter]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (
        q &&
        !o.order_number.toLowerCase().includes(q) &&
        !o.customer_name.toLowerCase().includes(q) &&
        !o.customer_email.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    return customers.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.email.toLowerCase().includes(q)) return false;
      if (customerRoleFilter !== "all" && c.role !== customerRoleFilter) return false;
      return true;
    });
  }, [customers, customerSearch, customerRoleFilter]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (reviewFilter === "approved" && !r.is_approved) return false;
      if (reviewFilter === "hidden" && r.is_approved) return false;
      return true;
    });
  }, [reviews, reviewFilter]);

  // Actions
  const toggleProductFlag = async (
    p: Product,
    field: "is_active" | "is_featured" | "is_bestseller" | "is_new_arrival"
  ) => {
    const nextVal = !p[field];
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: nextVal }),
    });
    if (res.ok) {
      setProducts((prev) => prev.map((it) => (it.id === p.id ? { ...it, [field]: nextVal } : it)));
      showToast("Pattern updated.");
    }
  };

  const handleDeleteProduct = async (product: Product, force = false) => {
    setDeletingProd(true);
    try {
      const url = `/api/admin/products/${product.id}${force ? "?force=1" : ""}`;
      const res = await fetch(url, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean; archived?: boolean; deleted?: boolean; error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not delete pattern.", "error");
        return;
      }
      if (data.deleted) {
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
        showToast("Pattern deleted permanently!");
      } else if (data.archived) {
        setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, is_active: false } : p)));
        showToast("Pattern archived (hidden from store).");
      }
      setDeleteTargetProd(null);
      void loadAll(true);
    } catch {
      showToast("Network error while deleting pattern.", "error");
    } finally {
      setDeletingProd(false);
    }
  };

  const handleOrderStatus = async (id: number, status: string) => {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      showToast(`Order marked ${status}.`);
      void loadAll(true);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...(editingCat ? { id: editingCat.id } : {}),
      name: catForm.name.trim(),
      description: catForm.description.trim(),
      sort_order: Number(catForm.sort_order) || 10,
      image_url: catForm.image_url.trim() || "/images/categories/love.jpg",
    };
    const res = await fetch("/api/admin/categories", {
      method: editingCat ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setEditingCat(null);
      setCatForm({ name: "", description: "", sort_order: "10", image_url: "/images/categories/love.jpg" });
      showToast(editingCat ? "Category updated!" : "Category created!");
      void loadAll(true);
    } else {
      const d = (await res.json()) as { error?: string };
      showToast(d.error || "Error saving category.", "error");
    }
  };

  const handleToggleCustomerRole = async (c: CustomerRow) => {
    const nextRole = c.role === "admin" ? "customer" : "admin";
    if (
      !window.confirm(
        nextRole === "admin"
          ? `Promote ${c.name} (${c.email}) to Admin?`
          : `Demote ${c.name} (${c.email}) to Customer?`
      )
    ) {
      return;
    }
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c.id, role: nextRole }),
    });
    if (res.ok) {
      showToast(`${c.name} is now ${nextRole}.`);
      void loadAll(true);
    } else {
      const d = (await res.json()) as { error?: string };
      showToast(d.error || "Could not update role.", "error");
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCoupon.code,
        description: newCoupon.description,
        discount_type: newCoupon.discount_type,
        discount_value:
          newCoupon.discount_type === "fixed"
            ? Math.round(Number(newCoupon.discount_value) * 100)
            : Number(newCoupon.discount_value),
        min_order_cents: Math.round(Number(newCoupon.min_order || 0) * 100),
        max_uses: newCoupon.max_uses ? Number(newCoupon.max_uses) : null,
        expires_at: newCoupon.expires_at ? newCoupon.expires_at : null,
      }),
    });
    if (res.ok) {
      setNewCoupon({
        code: "",
        description: "",
        discount_type: "percent",
        discount_value: "15",
        min_order: "0",
        max_uses: "",
        expires_at: "",
      });
      showToast("Coupon created!");
      void loadAll(true);
    } else {
      const d = (await res.json()) as { error?: string };
      showToast(d.error || "Could not create coupon.", "error");
    }
  };

  const handleMessageStatus = async (id: number, status: "read" | "unread" | "replied") => {
    const res = await fetch("/api/admin/messages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
      showToast(`Message marked ${status}.`);
    }
  };

  const handleDeleteInboxItem = async (id: number, kind: "message" | "subscriber") => {
    const res = await fetch(`/api/admin/messages?id=${id}&kind=${kind}`, { method: "DELETE" });
    if (res.ok) {
      showToast(kind === "subscriber" ? "Subscriber removed." : "Message deleted.");
      void loadAll(true);
    }
  };

  const exportSubscribersCsv = () => {
    const csv = [
      "email,source,subscribed_at",
      ...subscribers.map((s) => `${s.email},${s.source},${s.subscribed_at}`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "crosslab-newsletter-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || loading || !user || user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fdf9f4] text-sm text-[#745b59]">
        Loading CrossLab Admin Studio...
      </div>
    );
  }

  const navItems: Array<{ key: AdminSection; label: string; Icon: React.ElementType; badge?: number }> = [
    { key: "overview", label: t("adminOverview"), Icon: LayoutDashboard },
    { key: "products", label: t("adminProducts"), Icon: Package, badge: products.length },
    { key: "orders", label: t("adminOrders"), Icon: ShoppingBag, badge: orders.length },
    { key: "categories", label: t("adminCategories"), Icon: FolderTree },
    { key: "customers", label: t("adminCustomers"), Icon: Users },
    { key: "reviews", label: t("adminReviews"), Icon: Star },
    { key: "coupons", label: t("adminCoupons"), Icon: Tag },
    { key: "messages", label: t("adminMessages"), Icon: MessageSquare, badge: unreadMessagesCount || undefined },
    { key: "settings", label: t("adminSettings"), Icon: Settings },
  ];

  return (
    <div className="flex min-h-screen bg-[#fdf9f4]">
      {/* Burgundy Admin Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-[#4e161e] text-[#fdf9f4] lg:flex">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <img
            src="/images/logo-hoop.jpg"
            alt="CrossLab"
            className="h-10 w-10 rounded-full border border-white/25 object-cover"
          />
          <div>
            <div className="font-serif text-xl font-bold leading-none">CrossLab</div>
            <div className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-[#f3bfc6]">
              {t("adminStudio")}
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map(({ key, label, Icon, badge }) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                section === key
                  ? "bg-[#dc4c5e] text-white shadow-sm"
                  : "text-[#f2e2dc] hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </span>
              {badge !== undefined && badge > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    section === key ? "bg-white/25 text-white" : key === "messages" ? "bg-[#dc4c5e] text-white" : "bg-white/15 text-[#f2e2dc]"
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-4">
          <div className="rounded-xl bg-white/5 px-3 py-2 text-[11px] text-[#f2e2dc]">
            {t("signedInAs")} <strong className="text-white">{user.name}</strong>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("backToStore")}
          </Link>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium text-[#f2e2dc] hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t("signOut")}
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="min-w-0 flex-1">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#eadbcb] bg-[#fffdfb]/95 px-5 py-4 backdrop-blur sm:px-8">
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#2b1416]">
              {navItems.find((n) => n.key === section)?.label}
            </h1>
            <p className="text-xs text-[#745b59]">{t("adminSubtitle")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher variant="light" />
            {/* Mobile section switcher */}
            <select
              value={section}
              onChange={(e) => setSection(e.target.value as AdminSection)}
              className="rounded-full border border-[#e6d6c6] bg-white px-3 py-2 text-xs font-semibold text-[#4e161e] lg:hidden"
            >
              {navItems.map((n) => (
                <option key={n.key} value={n.key}>
                  {n.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadAll(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e6d6c6] bg-white px-3.5 py-2 text-xs font-semibold text-[#4e161e] hover:bg-[#f5ece2]"
              title={t("refresh")}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {t("refresh")}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingProd(null);
                setShowProdModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#dc4c5e] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#c2394b]"
            >
              <Plus className="h-4 w-4" />
              {t("addNewPattern")}
            </button>
          </div>
        </header>

        <div className="p-5 sm:p-8">
          {/* 1. OVERVIEW */}
          {section === "overview" && overview && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  {
                    label: t("kpiTotalRevenue"),
                    val: formatPrice(overview.kpis.revenue_cents),
                    sub: `${overview.kpis.paid_orders} / ${overview.kpis.total_orders}`,
                    icon: DollarSign,
                    bg: "bg-[#fbe6e8] text-[#dc4c5e]",
                  },
                  {
                    label: t("kpiAvgOrder"),
                    val: formatPrice(overview.kpis.avg_order_cents),
                    sub: `${overview.kpis.total_downloads} PDF`,
                    icon: ShoppingBag,
                    bg: "bg-[#f5ece2] text-[#4e161e]",
                  },
                  {
                    label: t("kpiActivePatterns"),
                    val: String(overview.kpis.active_products),
                    sub: `${categories.length} ${t("adminCategories")}`,
                    icon: Package,
                    bg: "bg-[#eef6f1] text-[#2e6346]",
                  },
                  {
                    label: t("kpiCustomers"),
                    val: String(overview.kpis.total_customers),
                    sub: `${overview.kpis.newsletter_subscribers} ${t("subscribers")}`,
                    icon: Users,
                    bg: "bg-[#fdf3e1] text-[#b97a16]",
                  },
                ].map((k) => (
                  <div
                    key={k.label}
                    className="flex items-center justify-between rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5 shadow-xs"
                  >
                    <div>
                      <div className="text-xs font-semibold text-[#745b59]">{k.label}</div>
                      <div className="mt-1 font-serif text-3xl font-bold text-[#2b1416]">{k.val}</div>
                      <div className="mt-0.5 text-[11px] text-[#8f7470]">{k.sub}</div>
                    </div>
                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${k.bg}`}>
                      <k.icon className="h-6 w-6" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 xl:col-span-7">
                  <h2 className="font-serif text-lg font-bold text-[#2b1416]">{t("chartMonthlyRevenue")}</h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={overview.monthlySales}>
                        <defs>
                          <linearGradient id="coralFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#dc4c5e" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#dc4c5e" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#efe2d5" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#745b59" }} />
                        <YAxis tick={{ fontSize: 11, fill: "#745b59" }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#dc4c5e"
                          strokeWidth={2.5}
                          fill="url(#coralFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 xl:col-span-5">
                  <h2 className="font-serif text-lg font-bold text-[#2b1416]">{t("chartCategoryRevenue")}</h2>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={overview.categoryRevenue.slice(0, 6)}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#efe2d5" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#745b59" }} />
                        <YAxis tick={{ fontSize: 11, fill: "#745b59" }} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#4e161e" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Top Products, Recent Orders & Recent PDF Downloads */}
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 xl:col-span-4">
                  <h2 className="font-serif text-lg font-bold text-[#2b1416]">{t("topSellingPatterns")}</h2>
                  <div className="mt-4 space-y-3">
                    {overview.topProducts.map((p) => (
                      <Link
                        key={p.id}
                        href={`/patterns/${p.slug}`}
                        target="_blank"
                        className="flex items-center gap-3 rounded-xl bg-[#fdf9f4] p-2.5 transition hover:bg-[#fbe6e8]/55"
                      >
                        <img src={p.image} alt={p.title} className="h-11 w-11 rounded-lg object-cover" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-[#2b1416]">{p.title}</div>
                          <div className="text-[11px] text-[#745b59]">
                            {p.category_name} • {p.sales_count} sales
                          </div>
                        </div>
                        <div className="text-sm font-bold text-[#4e161e]">{formatPrice(p.price_cents)}</div>
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 xl:col-span-5">
                  <h2 className="font-serif text-lg font-bold text-[#2b1416]">{t("recentOrders")}</h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#f2e6da] text-xs uppercase text-[#745b59]">
                          <th className="pb-2">Order</th>
                          <th className="pb-2">Customer</th>
                          <th className="pb-2">Total</th>
                          <th className="pb-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f5ece2]">
                        {overview.recentOrders.map((o) => (
                          <tr
                            key={o.order_number}
                            onClick={() => {
                              setOrderSearch(o.order_number);
                              setSection("orders");
                            }}
                            className="cursor-pointer transition hover:bg-[#fdf9f4]"
                          >
                            <td className="py-2.5 font-mono text-xs font-bold text-[#dc4c5e]">{o.order_number}</td>
                            <td className="py-2.5 text-xs text-[#5c4341]">{o.customer_name}</td>
                            <td className="py-2.5 text-xs font-bold">{formatPrice(o.total_cents)}</td>
                            <td className="py-2.5">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  o.status === "paid"
                                    ? "bg-[#eef6f1] text-[#2e6346]"
                                    : o.status === "pending"
                                    ? "bg-[#fdf3e1] text-[#b97a16]"
                                    : "bg-[#fdecee] text-[#b42336]"
                                }`}
                              >
                                {o.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 xl:col-span-3">
                  <h2 className="font-serif text-lg font-bold text-[#2b1416]">{t("recentDownloads")}</h2>
                  <div className="mt-4 space-y-2.5">
                    {!overview.recentDownloads || overview.recentDownloads.length === 0 ? (
                      <p className="text-xs text-[#745b59]">{t("noDownloadsYet")}</p>
                    ) : (
                      overview.recentDownloads.map((dl) => (
                        <div key={dl.id} className="rounded-xl bg-[#fdf9f4] p-2.5 text-xs">
                          <div className="font-semibold text-[#2b1416] truncate">{dl.product_title}</div>
                          <div className="text-[11px] text-[#745b59] truncate">
                            {dl.user_name} • {dl.download_label}
                          </div>
                          <div className="text-[10px] text-[#9c827e]">{formatDate(dl.downloaded_at)}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. PRODUCTS & PDF MANAGER */}
          {section === "products" && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-4">
                <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2">
                  <Search className="h-4 w-4 text-[#8f7470]" />
                  <input
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder={t("searchPatternsPlaceholder")}
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
                <select
                  value={prodCatFilter}
                  onChange={(e) => setProdCatFilter(e.target.value)}
                  className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-xs font-semibold text-[#4e161e]"
                >
                  <option value="all">{t("filterAllCategories")}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={prodStatusFilter}
                  onChange={(e) => setProdStatusFilter(e.target.value as "all" | "active" | "archived")}
                  className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-xs font-semibold text-[#4e161e]"
                >
                  <option value="all">{t("filterAllStatus")}</option>
                  <option value="active">{t("filterActiveOnly")}</option>
                  <option value="archived">{t("filterArchivedOnly")}</option>
                </select>
                <span className="text-xs font-semibold text-[#745b59]">
                  {filteredProducts.length} / {products.length} patterns
                </span>
              </div>

              <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#e6d6c6] text-xs uppercase text-[#745b59]">
                        <th className="pb-3">{t("colPattern")}</th>
                        <th className="pb-3">{t("colCategory")}</th>
                        <th className="pb-3">{t("colPrice")}</th>
                        <th className="pb-3">{t("colFlags")}</th>
                        <th className="pb-3">{t("colPdfFiles")}</th>
                        <th className="pb-3">{t("colSales")}</th>
                        <th className="pb-3 text-right">{t("actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f3e8dd]">
                      {filteredProducts.map((p) => (
                        <tr key={p.id} className={!p.is_active ? "opacity-65" : ""}>
                          <td className="py-3">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.images[0]?.url || "/images/hoop-flatlay.jpg"}
                                alt={p.title}
                                className="h-12 w-12 rounded-xl border border-[#f2e6da] object-cover"
                              />
                              <div>
                                <Link
                                  href={`/patterns/${p.slug}`}
                                  target="_blank"
                                  className="font-semibold text-[#2b1416] hover:text-[#dc4c5e]"
                                >
                                  {p.title}
                                </Link>
                                <div className="text-[11px] text-[#745b59]">
                                  {p.stitch_width}×{p.stitch_height} st • {p.difficulty} • {p.dmc_colors?.length || 0} DMC
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 text-xs text-[#5c4341]">{p.category_name}</td>
                          <td className="py-3 font-bold text-[#2b1416]">
                            {formatPrice(p.price_cents)}
                            {p.compare_at_price_cents ? (
                              <span className="ml-1 text-[10px] font-normal text-[#9c827e] line-through">
                                {formatPrice(p.compare_at_price_cents)}
                              </span>
                            ) : null}
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() => void toggleProductFlag(p, "is_active")}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  p.is_active ? "bg-[#eef6f1] text-[#2e6346]" : "bg-[#fdecee] text-[#b42336]"
                                }`}
                              >
                                {p.is_active ? "Active" : "Archived"}
                              </button>
                              <button
                                type="button"
                                onClick={() => void toggleProductFlag(p, "is_featured")}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  p.is_featured ? "bg-[#fbe6e8] text-[#dc4c5e]" : "bg-[#f5ece2] text-[#8f7470]"
                                }`}
                                title="Toggle Featured"
                              >
                                Feat
                              </button>
                              <button
                                type="button"
                                onClick={() => void toggleProductFlag(p, "is_bestseller")}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  p.is_bestseller ? "bg-[#fdf3e1] text-[#b97a16]" : "bg-[#f5ece2] text-[#8f7470]"
                                }`}
                                title="Toggle Best Seller"
                              >
                                Best
                              </button>
                              <button
                                type="button"
                                onClick={() => void toggleProductFlag(p, "is_new_arrival")}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  p.is_new_arrival ? "bg-[#4e161e] text-white" : "bg-[#f5ece2] text-[#8f7470]"
                                }`}
                                title="Toggle New Arrival"
                              >
                                New
                              </button>
                            </div>
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => setPdfManagerProdId(p.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#e6d6c6] bg-[#fdf9f4] px-2.5 py-1 text-[11px] font-bold text-[#4e161e] hover:border-[#dc4c5e]"
                            >
                              <FileText className="h-3 w-3 text-[#dc4c5e]" />
                              {p.files?.length || 0} PDFs
                            </button>
                          </td>
                          <td className="py-3 text-xs font-semibold text-[#5c4341]">{p.sales_count}</td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProd(p);
                                  setShowProdModal(true);
                                }}
                                className="rounded-lg bg-[#f5ece2] px-2.5 py-1 text-xs font-semibold text-[#4e161e] hover:bg-[#eadbcb]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTargetProd(p)}
                                className="rounded-lg p-1.5 text-[#9c827e] hover:bg-[#fdecee] hover:text-[#b42336]"
                                aria-label="Delete"
                                title={t("delete")}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. ORDERS */}
          {section === "orders" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-4">
                <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2">
                  <Search className="h-4 w-4 text-[#8f7470]" />
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder={t("searchOrdersPlaceholder")}
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-xs font-semibold text-[#4e161e]"
                >
                  <option value="all">All Statuses</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="refunded">Refunded</option>
                  <option value="failed">Failed</option>
                </select>
                <span className="text-xs font-semibold text-[#745b59]">
                  {filteredOrders.length} orders
                </span>
              </div>

              <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#e6d6c6] text-xs uppercase text-[#745b59]">
                        <th className="pb-3">{t("colOrder")}</th>
                        <th className="pb-3">{t("colCustomer")}</th>
                        <th className="pb-3">{t("colItems")}</th>
                        <th className="pb-3">{t("colTotal")}</th>
                        <th className="pb-3">{t("colDate")}</th>
                        <th className="pb-3">{t("status")}</th>
                        <th className="pb-3 text-right">{t("colDetails")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f3e8dd]">
                      {filteredOrders.map((o) => {
                        const isOpen = expandedOrderId === o.id;
                        return (
                          <React.Fragment key={o.id}>
                            <tr>
                              <td className="py-3 font-mono text-xs font-bold text-[#2b1416]">{o.order_number}</td>
                              <td className="py-3">
                                <div className="text-xs font-semibold text-[#2b1416]">{o.customer_name}</div>
                                <div className="text-[11px] text-[#745b59]">{o.customer_email}</div>
                              </td>
                              <td className="py-3 text-xs text-[#5c4341]">
                                {(o.items || []).length} item(s)
                              </td>
                              <td className="py-3 font-bold text-[#2b1416]">{formatPrice(o.total_cents)}</td>
                              <td className="py-3 text-xs text-[#745b59]">{formatDate(o.created_at)}</td>
                              <td className="py-3">
                                <select
                                  value={o.status}
                                  onChange={(e) => void handleOrderStatus(o.id, e.target.value)}
                                  className="rounded-lg border border-[#e3cfbe] bg-[#fdf9f4] px-2.5 py-1 text-xs font-semibold text-[#2b1416]"
                                >
                                  <option value="paid">paid</option>
                                  <option value="pending">pending</option>
                                  <option value="refunded">refunded</option>
                                  <option value="failed">failed</option>
                                </select>
                              </td>
                              <td className="py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setExpandedOrderId(isOpen ? null : o.id)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#f5ece2] px-2.5 py-1 text-xs font-semibold text-[#4e161e]"
                                >
                                  {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                                  View
                                </button>
                              </td>
                            </tr>
                            {isOpen && (
                              <tr className="bg-[#fdf9f4]">
                                <td colSpan={7} className="p-4">
                                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                      <div className="text-xs font-bold uppercase text-[#4e161e]">Order Items</div>
                                      {(o.items || []).map((it) => (
                                        <div
                                          key={it.id}
                                          className="flex items-center justify-between rounded-xl bg-white p-2.5 text-xs border border-[#efe2d5]"
                                        >
                                          <div className="flex items-center gap-2.5">
                                            <img
                                              src={it.product_image_snapshot}
                                              alt={it.product_title_snapshot}
                                              className="h-8 w-8 rounded-lg object-cover"
                                            />
                                            <div>
                                              <div className="font-semibold text-[#2b1416]">{it.product_title_snapshot}</div>
                                              <div className="text-[11px] text-[#745b59]">
                                                Downloaded {it.download_count}x
                                              </div>
                                            </div>
                                          </div>
                                          <span className="font-bold">{formatPrice(it.unit_price_cents)}</span>
                                        </div>
                                      ))}
                                    </div>
                                    <div className="space-y-1.5 rounded-xl bg-white p-4 text-xs border border-[#efe2d5]">
                                      <div className="font-bold uppercase text-[#4e161e] mb-2">Payment Breakdown</div>
                                      <div className="flex justify-between">
                                        <span className="text-[#745b59]">Subtotal</span>
                                        <span>{formatPrice(o.subtotal_cents)}</span>
                                      </div>
                                      <div className="flex justify-between">
                                        <span className="text-[#745b59]">Discount {o.coupon_code ? `(${o.coupon_code})` : ""}</span>
                                        <span className="text-[#2e6346]">-{formatPrice(o.discount_cents)}</span>
                                      </div>
                                      <div className="flex justify-between border-t border-[#f2e6da] pt-1.5 font-bold text-[#2b1416]">
                                        <span>Total</span>
                                        <span>{formatPrice(o.total_cents)}</span>
                                      </div>
                                      <div className="flex justify-between pt-2 text-[11px] text-[#745b59]">
                                        <span>Provider</span>
                                        <span className="font-mono">{o.payment_provider}</span>
                                      </div>
                                      {o.paid_at && (
                                        <div className="flex justify-between text-[11px] text-[#745b59]">
                                          <span>Paid At</span>
                                          <span>{formatDate(o.paid_at)}</span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 4. CATEGORIES */}
          {section === "categories" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 lg:col-span-7">
                <h2 className="mb-4 font-serif text-xl font-bold text-[#2b1416]">
                  {t("storeCategories")} ({categories.length})
                </h2>
                <div className="space-y-2.5">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#f2e6da] bg-[#fdf9f4] px-4 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={c.image_url || "/images/categories/love.jpg"}
                          alt={c.name}
                          className="h-10 w-10 rounded-lg bg-white object-contain p-1"
                        />
                        <div>
                          <div className="text-sm font-bold text-[#2b1416]">
                            {c.name}{" "}
                            <span className="text-[10px] font-normal text-[#8f7470]">#{c.sort_order}</span>
                          </div>
                          <div className="text-[11px] text-[#745b59]">
                            /{c.slug} • {c.product_count ?? 0} patterns
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(c);
                            setCatForm({
                              name: c.name,
                              description: c.description || "",
                              sort_order: String(c.sort_order),
                              image_url: c.image_url || "/images/categories/love.jpg",
                            });
                          }}
                          className="rounded-lg bg-white border border-[#e6d6c6] p-1.5 text-[#4e161e] hover:border-[#dc4c5e]"
                          aria-label="Edit category"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Delete category "${c.name}"?`)) return;
                            const r = await fetch(`/api/admin/categories?id=${c.id}`, { method: "DELETE" });
                            if (r.ok) {
                              showToast("Category deleted.");
                              void loadAll(true);
                            } else {
                              const d = (await r.json()) as { error?: string };
                              showToast(d.error || "Cannot delete.", "error");
                            }
                          }}
                          className="rounded-lg p-1.5 text-[#9c827e] hover:bg-[#fdecee] hover:text-[#b42336]"
                          aria-label="Delete category"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <form
                onSubmit={handleSaveCategory}
                className="h-fit space-y-3 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 lg:col-span-5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-xl font-bold text-[#2b1416]">
                    {editingCat ? `Edit "${editingCat.name}"` : "Add Category"}
                  </h2>
                  {editingCat && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(null);
                        setCatForm({ name: "", description: "", sort_order: "10", image_url: "/images/categories/love.jpg" });
                      }}
                      className="text-xs font-semibold text-[#dc4c5e] hover:underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>
                <input
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                  placeholder="Category name"
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
                />
                <textarea
                  rows={2}
                  value={catForm.description}
                  onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  placeholder="Short description..."
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    value={catForm.sort_order}
                    onChange={(e) => setCatForm({ ...catForm, sort_order: e.target.value })}
                    placeholder="Order"
                    className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-sm"
                  />
                  <input
                    value={catForm.image_url}
                    onChange={(e) => setCatForm({ ...catForm, image_url: e.target.value })}
                    placeholder="/images/categories/..."
                    className="col-span-2 rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#4e161e] py-2.5 text-sm font-semibold text-white hover:bg-[#360e14]"
                >
                  {editingCat ? "Save Category Changes" : "Create Category"}
                </button>
              </form>
            </div>
          )}

          {/* 5. CUSTOMERS */}
          {section === "customers" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-4">
                <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2">
                  <Search className="h-4 w-4 text-[#8f7470]" />
                  <input
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder={t("searchCustomersPlaceholder")}
                    className="w-full bg-transparent text-xs outline-none"
                  />
                </div>
                <select
                  value={customerRoleFilter}
                  onChange={(e) => setCustomerRoleFilter(e.target.value as "all" | "customer" | "admin")}
                  className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-xs font-semibold text-[#4e161e]"
                >
                  <option value="all">All Roles</option>
                  <option value="customer">Customers</option>
                  <option value="admin">Admins</option>
                </select>
              </div>

              <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#e6d6c6] text-xs uppercase text-[#745b59]">
                        <th className="pb-3">{t("colName")}</th>
                        <th className="pb-3">{t("colEmail")}</th>
                        <th className="pb-3">{t("colRole")}</th>
                        <th className="pb-3">{t("colAida")}</th>
                        <th className="pb-3">{t("colOrders")}</th>
                        <th className="pb-3">{t("colSpend")}</th>
                        <th className="pb-3">{t("colJoined")}</th>
                        <th className="pb-3 text-right">{t("colAccess")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f3e8dd]">
                      {filteredCustomers.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 font-semibold text-[#2b1416]">{c.name}</td>
                          <td className="py-3 text-xs text-[#5c4341]">{c.email}</td>
                          <td className="py-3">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                c.role === "admin" ? "bg-[#4e161e] text-white" : "bg-[#f5ece2] text-[#4e161e]"
                              }`}
                            >
                              {c.role}
                            </span>
                          </td>
                          <td className="py-3 text-xs text-[#745b59]">{c.preferred_aida} ct</td>
                          <td className="py-3 text-xs">{c.order_count}</td>
                          <td className="py-3 font-bold text-[#2b1416]">{formatPrice(c.total_spent_cents)}</td>
                          <td className="py-3 text-xs text-[#745b59]">{formatDate(c.created_at)}</td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              disabled={c.id === user.id}
                              onClick={() => void handleToggleCustomerRole(c)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#e6d6c6] bg-[#fdf9f4] px-2.5 py-1 text-[11px] font-semibold text-[#4e161e] hover:border-[#dc4c5e] disabled:opacity-40"
                              title={c.id === user.id ? "Cannot demote yourself" : "Toggle admin role"}
                            >
                              <Shield className="h-3 w-3" />
                              {c.role === "admin" ? "Demote" : "Make Admin"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 6. REVIEWS */}
          {section === "reviews" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-4">
                <div className="flex gap-2">
                  {(["all", "approved", "hidden"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setReviewFilter(f)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${
                        reviewFilter === f ? "bg-[#4e161e] text-white" : "bg-[#f5ece2] text-[#4e161e]"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-semibold text-[#745b59]">
                  {filteredReviews.length} reviews
                </span>
              </div>

              <div className="space-y-3">
                {filteredReviews.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#2b1416]">{r.title}</span>
                        <span className="text-xs text-[#e5a433]">{"★".repeat(r.rating)}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            r.is_approved ? "bg-[#eef6f1] text-[#2e6346]" : "bg-[#fdecee] text-[#b42336]"
                          }`}
                        >
                          {r.is_approved ? "Visible" : "Hidden"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5c4341]">{r.body}</p>
                      <p className="mt-1 text-[11px] text-[#8f7470]">
                        By {r.author_name} on {r.product_title} • {formatDate(r.created_at)}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/admin/reviews", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: r.id, is_approved: !r.is_approved }),
                          });
                          void loadAll(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#f5ece2] px-3 py-1.5 text-xs font-semibold text-[#4e161e]"
                      >
                        {r.is_approved ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {r.is_approved ? "Hide" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/reviews?id=${r.id}`, { method: "DELETE" });
                          showToast("Review deleted.");
                          void loadAll(true);
                        }}
                        className="rounded-lg p-1.5 text-[#9c827e] hover:bg-[#fdecee] hover:text-[#b42336]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. COUPONS */}
          {section === "coupons" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-7">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-[#fbe6e8] px-2.5 py-1 font-mono text-sm font-bold text-[#4e161e]">
                          {c.code}
                        </span>
                        <span className="text-xs font-bold text-[#dc4c5e]">
                          {c.discount_type === "percent"
                            ? `${c.discount_value}% OFF`
                            : `${formatPrice(c.discount_value)} OFF`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#6b4f4d]">
                        {c.description || "No description"} • Used {c.used_count}x
                        {c.max_uses ? ` / ${c.max_uses}` : ""} • Min {formatPrice(c.min_order_cents)}
                        {c.expires_at ? ` • Expires ${formatDate(c.expires_at)}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/admin/coupons", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: c.id, is_active: !c.is_active }),
                          });
                          void loadAll(true);
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          c.is_active ? "bg-[#eef6f1] text-[#2e6346]" : "bg-[#f5ece2] text-[#745b59]"
                        }`}
                      >
                        {c.is_active ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/coupons?id=${c.id}`, { method: "DELETE" });
                          showToast("Coupon deleted.");
                          void loadAll(true);
                        }}
                        className="text-[#9c827e] hover:text-[#b42336]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <form
                onSubmit={handleCreateCoupon}
                className="h-fit space-y-3 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 lg:col-span-5"
              >
                <h2 className="font-serif text-xl font-bold text-[#2b1416]">{t("createCoupon")}</h2>
                <input
                  required
                  value={newCoupon.code}
                  onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value.toUpperCase() })}
                  placeholder="Code (e.g. SPRING20)"
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm font-mono uppercase outline-none focus:border-[#dc4c5e]"
                />
                <input
                  value={newCoupon.description}
                  onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })}
                  placeholder="Description"
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={newCoupon.discount_type}
                    onChange={(e) =>
                      setNewCoupon({ ...newCoupon, discount_type: e.target.value as "percent" | "fixed" })
                    }
                    className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-sm"
                  >
                    <option value="percent">Percent (%)</option>
                    <option value="fixed">Fixed ($)</option>
                  </select>
                  <input
                    required
                    type="number"
                    min="1"
                    step="any"
                    value={newCoupon.discount_value}
                    onChange={(e) => setNewCoupon({ ...newCoupon, discount_value: e.target.value })}
                    placeholder="Value"
                    className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newCoupon.min_order}
                    onChange={(e) => setNewCoupon({ ...newCoupon, min_order: e.target.value })}
                    placeholder="Min order ($)"
                    className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-sm"
                  />
                  <input
                    type="number"
                    min="1"
                    value={newCoupon.max_uses}
                    onChange={(e) => setNewCoupon({ ...newCoupon, max_uses: e.target.value })}
                    placeholder="Max uses (opt.)"
                    className="rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#745b59]">Expiration Date (optional)</label>
                  <input
                    type="date"
                    value={newCoupon.expires_at}
                    onChange={(e) => setNewCoupon({ ...newCoupon, expires_at: e.target.value })}
                    className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2 text-sm"
                  />
                </div>
                <button type="submit" className="w-full rounded-full bg-[#dc4c5e] py-2.5 text-sm font-semibold text-white">
                  Create Coupon
                </button>
              </form>
            </div>
          )}

          {/* 8. MESSAGES & NEWSLETTER */}
          {section === "messages" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-3 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 lg:col-span-7">
                <h2 className="font-serif text-xl font-bold text-[#2b1416]">
                  Contact Inquiries ({messages.length})
                  {unreadMessagesCount > 0 && (
                    <span className="ml-2 rounded-full bg-[#dc4c5e] px-2 py-0.5 text-xs font-bold text-white">
                      {unreadMessagesCount} unread
                    </span>
                  )}
                </h2>
                {messages.length === 0 ? (
                  <p className="text-sm text-[#745b59]">No contact inquiries yet.</p>
                ) : (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-2xl border p-4 ${
                        m.status === "unread"
                          ? "border-[#dc4c5e]/40 bg-[#fbe6e8]/25"
                          : "border-[#f2e6da] bg-[#fdf9f4]"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <strong className="text-[#2b1416]">{m.subject}</strong>
                        <div className="flex items-center gap-2">
                          <span className="text-[#8f7470]">{formatDate(m.created_at)}</span>
                          <select
                            value={m.status}
                            onChange={(e) =>
                              void handleMessageStatus(m.id, e.target.value as "read" | "unread" | "replied")
                            }
                            className="rounded-lg border border-[#e3cfbe] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#4e161e]"
                          >
                            <option value="unread">unread</option>
                            <option value="read">read</option>
                            <option value="replied">replied</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => void handleDeleteInboxItem(m.id, "message")}
                            className="text-[#9c827e] hover:text-[#b42336]"
                            aria-label="Delete message"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1.5 text-xs text-[#5c4341]">{m.message}</p>
                      <p className="mt-2 text-[11px] font-semibold text-[#dc4c5e]">
                        {m.name} — {m.email}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 lg:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-[#2b1416]">
                    <Mail className="h-4 w-4 text-[#dc4c5e]" />
                    Subscribers ({subscribers.length})
                  </h2>
                  <button
                    type="button"
                    onClick={exportSubscribersCsv}
                    className="inline-flex items-center gap-1 rounded-full bg-[#f5ece2] px-3 py-1 text-xs font-bold text-[#4e161e] hover:bg-[#eadbcb]"
                  >
                    <Download className="h-3.5 w-3.5" /> CSV
                  </button>
                </div>
                <ul className="mt-4 space-y-2 text-xs">
                  {subscribers.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#fdf9f4] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[#2b1416]">{s.email}</div>
                        <div className="text-[10px] text-[#8f7470]">
                          {s.source} • {formatDate(s.subscribed_at)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteInboxItem(s.id, "subscriber")}
                        className="text-[#9c827e] hover:text-[#b42336]"
                        aria-label="Remove subscriber"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* 9. STORE SETTINGS & SYSTEM HEALTH */}
          {section === "settings" && <SettingsPanel showToast={showToast} />}
        </div>
      </div>

      {/* Add / Edit Pattern Modal */}
      {showProdModal && (
        <PatternModal
          editingProd={editingProd}
          categories={categories}
          onClose={() => setShowProdModal(false)}
          onSaved={() => void loadAll(true)}
          showToast={showToast}
        />
      )}

      {/* PDF Files Manager Modal */}
      {pdfManagerProd && (
        <PdfFilesModal
          product={pdfManagerProd}
          onClose={() => setPdfManagerProdId(null)}
          onChanged={() => void loadAll(true)}
          showToast={showToast}
        />
      )}

      {/* Delete / Archive Pattern Confirmation Modal */}
      {deleteTargetProd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1416]/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#e6d6c6] bg-[#fffdfb] p-6 shadow-2xl">
            <h3 className="font-serif text-xl font-bold text-[#2b1416]">
              {t("delete")}: &ldquo;{deleteTargetProd.title}&rdquo;
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#6b4f4d]">
              Choose whether to <strong>archive</strong> this pattern (hide it from the storefront while keeping order history) or <strong>delete it permanently</strong> from the database.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={deletingProd}
                onClick={() => setDeleteTargetProd(null)}
                className="rounded-full border border-[#e6d6c6] px-4 py-2 text-xs font-semibold text-[#4e161e] hover:bg-[#f5ece2]"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                disabled={deletingProd}
                onClick={() => void handleDeleteProduct(deleteTargetProd, false)}
                className="rounded-full bg-[#f5ece2] px-4 py-2 text-xs font-bold text-[#4e161e] hover:bg-[#eadbcb] disabled:opacity-50"
              >
                {t("archived")}
              </button>
              <button
                type="button"
                disabled={deletingProd}
                onClick={() => void handleDeleteProduct(deleteTargetProd, true)}
                className="rounded-full bg-[#b42336] px-4 py-2 text-xs font-bold text-white hover:bg-[#911929] disabled:opacity-50"
              >
                {deletingProd ? t("loading") : t("delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
