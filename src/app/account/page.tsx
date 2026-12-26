"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  User as UserIcon,
} from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import type { Order, Product } from "@/lib/types";
import { formatDate, formatFileSize, formatPrice } from "@/lib/format";
import { ProductCard } from "@/components/ProductCard";

type TabKey = "downloads" | "orders" | "wishlist" | "profile";

function AccountContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const initialTab = (sp.get("tab") as TabKey) || "downloads";
  const { user, authLoading, logout, refreshAuth, showToast } = useStore();

  const [tab, setTab] = useState<TabKey>(initialTab);
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [profileForm, setProfileForm] = useState({ name: "", bio: "", preferred_aida: 14 });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = sp.get("tab") as TabKey;
    if (t && ["downloads", "orders", "wishlist", "profile"].includes(t)) {
      setTab(t);
    }
  }, [sp]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth/login?next=/account");
      return;
    }
    if (user) {
      setProfileForm({
        name: user.name,
        bio: user.bio || "",
        preferred_aida: user.preferred_aida || 14,
      });
      fetch("/api/orders", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { orders?: Order[] }) => setOrders(d.orders || []))
        .catch(() => {});
      fetch("/api/wishlist", { cache: "no-store" })
        .then((r) => r.json())
        .then((d: { items?: Product[] }) => setWishlistItems(d.items || []))
        .catch(() => {});
    }
  }, [user, authLoading, router]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profileForm),
      });
      if (res.ok) {
        await refreshAuth();
        showToast("Profile updated!");
      } else {
        showToast("Could not update profile.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user) {
    return <div className="py-20 text-center text-sm text-[#745b59]">Loading your account...</div>;
  }

  const paidOrders = orders.filter((o) => o.status === "paid");
  const libraryItems = paidOrders.flatMap((o) =>
    (o.items || []).map((item) => ({ ...item, orderNumber: o.order_number, paidAt: o.paid_at || o.created_at }))
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-[#ece0d3] bg-gradient-to-r from-[#f8f1e9] to-[#fdf0f1] p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#4e161e] font-serif text-2xl font-bold text-[#fdf9f4]">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#2b1416] sm:text-3xl">
              Hello, {user.name}
            </h1>
            <p className="text-xs text-[#745b59]">
              {user.email} • Preferred fabric: {user.preferred_aida} ct Aida
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {user.role === "admin" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4e161e] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#360e14]"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.push("/");
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e6d6c6] bg-white px-5 py-2.5 text-xs font-bold text-[#4e161e] hover:border-[#dc4c5e]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[#eadbcb] pb-3">
        {(
          [
            ["downloads", "My Downloads", FileDown, libraryItems.length],
            ["orders", "Order History", Package, orders.length],
            ["wishlist", "Wishlist", Heart, wishlistItems.length],
            ["profile", "Profile Settings", Settings, null],
          ] as const
        ).map(([key, label, Icon, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === key
                ? "bg-[#dc4c5e] text-white shadow-xs"
                : "bg-white text-[#4e161e] hover:bg-[#fbe6e8]"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
            {count != null && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  tab === key ? "bg-white/25 text-white" : "bg-[#f5ece2] text-[#4e161e]"
                }`}
              >
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === "downloads" && (
          <div className="space-y-4">
            {libraryItems.length === 0 ? (
              <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] py-16 text-center">
                <FileDown className="mx-auto h-10 w-10 text-[#dc4c5e]" />
                <p className="mt-3 font-serif text-xl font-bold text-[#2b1416]">
                  No downloaded patterns yet
                </p>
                <p className="mt-1 text-sm text-[#745b59]">
                  Once you purchase a pattern, all 4 PDF files appear right here forever.
                </p>
                <Link href="/patterns" className="mt-5 inline-block rounded-full bg-[#dc4c5e] px-6 py-2.5 text-sm font-semibold text-white">
                  Explore Patterns
                </Link>
              </div>
            ) : (
              libraryItems.map((item, idx) => (
                <div
                  key={`${item.id}-${idx}`}
                  className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-5 shadow-xs"
                >
                  <div className="flex flex-col gap-4 border-b border-[#f3e8dd] pb-4 sm:flex-row sm:items-center">
                    <img
                      src={item.product_image_snapshot}
                      alt={item.product_title_snapshot}
                      className="h-16 w-16 rounded-xl border border-[#f2e6da] object-cover"
                    />
                    <div className="flex-1">
                      <h2 className="font-serif text-xl font-bold text-[#2b1416]">
                        {item.product_title_snapshot}
                      </h2>
                      <p className="text-xs text-[#745b59]">
                        Order {item.orderNumber} • Purchased {formatDate(item.paidAt)} • Downloaded {item.download_count} time{item.download_count === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                    {(item.files || []).map((f) => (
                      <a
                        key={f.id}
                        href={`/api/downloads/${f.id}?order=${encodeURIComponent(item.orderNumber)}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[#e6d6c6] bg-[#fdf9f4] px-3 py-2.5 text-xs font-semibold text-[#4e161e] transition hover:border-[#dc4c5e] hover:bg-[#fbe6e8]"
                      >
                        <span className="truncate">{f.download_label}</span>
                        <span className="shrink-0 text-[10px] text-[#745b59]">{formatFileSize(f.file_size_bytes)}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <p className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-10 text-center text-sm text-[#745b59]">
                You haven&apos;t placed any orders yet.
              </p>
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#2b1416]">
                        {order.order_number}
                      </span>
                      <span className="rounded-full bg-[#eef6f1] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#2e6346]">
                        {order.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#745b59]">
                      {formatDate(order.created_at)} • {order.items?.length || 0} pattern{(order.items?.length || 0) === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-lg font-bold text-[#2b1416]">
                      {formatPrice(order.total_cents)}
                    </span>
                    <Link
                      href={`/orders/${order.order_number}`}
                      className="rounded-full bg-[#fbe6e8] px-4 py-2 text-xs font-bold text-[#4e161e] hover:bg-[#dc4c5e] hover:text-white"
                    >
                      View &amp; Download
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "wishlist" && (
          <div>
            {wishlistItems.length === 0 ? (
              <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] py-16 text-center">
                <Heart className="mx-auto h-10 w-10 text-[#dc4c5e]" />
                <p className="mt-3 font-serif text-xl font-bold text-[#2b1416]">
                  Your wishlist is waiting for inspiration
                </p>
                <Link href="/patterns" className="mt-4 inline-block rounded-full bg-[#dc4c5e] px-6 py-2.5 text-sm font-semibold text-white">
                  Browse Patterns
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {wishlistItems.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "profile" && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-xl space-y-4 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 sm:p-8"
          >
            <h2 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#2b1416]">
              <UserIcon className="h-5 w-5 text-[#dc4c5e]" />
              Stitcher Profile
            </h2>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Full Name</label>
              <input
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Preferred Aida Count</label>
              <select
                value={profileForm.preferred_aida}
                onChange={(e) => setProfileForm({ ...profileForm, preferred_aida: Number(e.target.value) })}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
              >
                <option value={14}>14 Count Aida</option>
                <option value={16}>16 Count Aida</option>
                <option value={18}>18 Count Aida</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Bio</label>
              <textarea
                rows={3}
                value={profileForm.bio}
                onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#4e161e] px-7 py-2.5 text-sm font-semibold text-white hover:bg-[#360e14]"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#745b59]">Loading account...</div>}>
      <AccountContent />
    </Suspense>
  );
}
