"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, FileDown, Lock, ShieldCheck, Tag } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { formatPrice } from "@/lib/format";

function CheckoutContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { user, authLoading, cartItems, cartSubtotalCents, refreshCart, showToast } = useStore();

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [couponInput, setCouponInput] = useState(sp.get("coupon") || "");
  const [discountCents, setDiscountCents] = useState(0);
  const [appliedCode, setAppliedCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
    }
  }, [user]);

  useEffect(() => {
    const c = sp.get("coupon");
    if (c && cartSubtotalCents > 0) {
      fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: c, subtotalCents: cartSubtotalCents }),
      })
        .then((r) => r.json())
        .then((d: { valid: boolean; code: string | null; discountCents: number }) => {
          if (d.valid && d.code) {
            setAppliedCode(d.code);
            setDiscountCents(d.discountCents);
          }
        })
        .catch(() => {});
    }
  }, [sp, cartSubtotalCents]);

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput, subtotalCents: cartSubtotalCents }),
    });
    const d = (await res.json()) as { valid: boolean; code: string | null; discountCents: number; message: string };
    if (d.valid && d.code) {
      setAppliedCode(d.code);
      setDiscountCents(d.discountCents);
      showToast(d.message);
    } else {
      setAppliedCode(null);
      setDiscountCents(0);
      showToast(d.message || "Invalid coupon.", "error");
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/auth/login?next=/checkout");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/create-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          couponCode: appliedCode,
        }),
      });
      const data = (await res.json()) as {
        mode?: string;
        checkoutUrl?: string;
        redirectUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast(data.error || "Checkout failed.", "error");
        return;
      }
      if (data.mode === "stripe" && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      await refreshCart();
      showToast("Payment complete! Your PDF patterns are ready to download.");
      router.push(data.redirectUrl || "/account?tab=downloads");
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading) {
    return <div className="py-20 text-center text-sm text-[#745b59]">Preparing secure checkout...</div>;
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl font-bold text-[#2b1416]">Your Cart is Empty</h1>
        <p className="mt-2 text-sm text-[#745b59]">Add a pattern before checking out.</p>
        <Link href="/patterns" className="mt-6 inline-block rounded-full bg-[#dc4c5e] px-6 py-3 text-sm font-semibold text-white">
          Browse Patterns
        </Link>
      </div>
    );
  }

  const totalCents = Math.max(0, cartSubtotalCents - discountCents);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">
            Encrypted Digital Checkout
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#2b1416]">Complete Your Order</h1>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef6f1] px-3 py-1.5 text-xs font-semibold text-[#2e6346]">
          <Lock className="h-3.5 w-3.5" />
          SSL Protected
        </span>
      </div>

      {!user && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#f2cfd4] bg-[#fdf0f1] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-[#4e161e]">Sign in required for lifetime PDF access</p>
            <p className="text-xs text-[#745b59]">
              Your account securely locks your purchased patterns so only you can download them anytime.
            </p>
          </div>
          <div className="flex gap-2">
            <Link href="/auth/login?next=/checkout" className="rounded-full bg-[#dc4c5e] px-5 py-2 text-xs font-bold text-white">
              Sign In
            </Link>
            <Link href="/auth/register?next=/checkout" className="rounded-full border border-[#4e161e]/25 bg-white px-5 py-2 text-xs font-bold text-[#4e161e]">
              Register
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleCheckout} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6">
            <h2 className="font-serif text-xl font-bold text-[#2b1416]">1. Billing &amp; Delivery Email</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Full Name</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Email for Receipts</label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
                />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-[#2b1416]">2. Payment Method</h2>
              <CreditCard className="h-5 w-5 text-[#4e161e]" />
            </div>

            <div className="mt-4 rounded-2xl border-2 border-[#dc4c5e]/50 bg-[#fdf7f5] p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#2b1416]">
                  Card / Stripe Express Checkout
                </span>
                <span className="rounded-full bg-[#4e161e] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  TEST / LIVE READY
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6b4f4d]">
                If <code className="rounded bg-white px-1 py-0.5 text-[10px]">STRIPE_SECRET_KEY</code> is configured,
                you will be redirected to Stripe Checkout. Otherwise, this order completes immediately in
                <strong> Sandbox Test Mode</strong> (no real card charged) and unlocks your real downloadable PDF files right away.
              </p>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-5">
          <div className="sticky top-28 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 shadow-xs">
            <h2 className="font-serif text-xl font-bold text-[#2b1416]">Your Digital Patterns</h2>
            <ul className="mt-4 divide-y divide-[#f3e8dd]">
              {cartItems.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-3">
                  <img
                    src={p.images[0]?.url || "/images/hoop-flatlay.jpg"}
                    alt={p.title}
                    className="h-14 w-14 rounded-xl border border-[#f2e6da] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-[#2b1416]">{p.title}</div>
                    <div className="flex items-center gap-1 text-[11px] text-[#2e6346]">
                      <FileDown className="h-3 w-3" /> 4 PDF files included
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#2b1416]">{formatPrice(p.price_cents)}</div>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex gap-2 border-t border-[#f2e6da] pt-4">
              <div className="relative flex-1">
                <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9c827e]" />
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Promo code"
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] py-2 pl-8 pr-3 text-xs font-semibold uppercase outline-none focus:border-[#dc4c5e]"
                />
              </div>
              <button
                type="button"
                onClick={() => void applyCoupon()}
                className="rounded-xl bg-[#f5ece2] px-3.5 py-2 text-xs font-bold text-[#4e161e]"
              >
                Apply
              </button>
            </div>

            <div className="mt-4 space-y-2 border-t border-[#f2e6da] pt-4 text-sm">
              <div className="flex justify-between text-[#5c4341]">
                <span>Subtotal</span>
                <span>{formatPrice(cartSubtotalCents)}</span>
              </div>
              {appliedCode && (
                <div className="flex justify-between font-medium text-[#2e6346]">
                  <span>Discount ({appliedCode})</span>
                  <span>-{formatPrice(discountCents)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#e6d6c6] pt-3 text-lg font-bold text-[#2b1416]">
                <span>Total Due</span>
                <span>{formatPrice(totalCents)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !user}
              className="mt-6 w-full rounded-full bg-[#dc4c5e] py-3.5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(220,76,94,0.28)] transition hover:bg-[#c2394b] disabled:opacity-60"
            >
              {submitting ? "Processing order..." : `Pay ${formatPrice(totalCents)} & Unlock PDFs`}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#745b59]">
              <ShieldCheck className="h-4 w-4 text-[#5b9071]" />
              Automatic download access granted right after payment
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-sm text-[#745b59]">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
