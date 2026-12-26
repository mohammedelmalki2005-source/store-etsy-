"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, FileDown, Lock, Printer, Tablet } from "lucide-react";
import type { Order } from "@/lib/types";
import { formatDate, formatFileSize, formatPrice } from "@/lib/format";

export default function OrderConfirmationPage() {
  const params = useParams<{ orderNumber: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const run = async () => {
      try {
        const res = await fetch(`/api/orders/${params.orderNumber}`, { cache: "no-store" });
        const data = (await res.json()) as { order?: Order; error?: string };
        if (res.ok && data.order) {
          setOrder(data.order);
        } else {
          setError(data.error || "Unable to load order.");
        }
      } finally {
        setLoading(false);
      }
    };
    void run();
  }, [params.orderNumber]);

  if (loading) {
    return <div className="py-20 text-center text-sm text-[#745b59]">Loading your order &amp; PDF downloads...</div>;
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Lock className="mx-auto h-10 w-10 text-[#dc4c5e]" />
        <h1 className="mt-4 font-serif text-2xl font-bold text-[#2b1416]">Order Unavailable</h1>
        <p className="mt-2 text-sm text-[#745b59]">{error || "Please sign in with the account that placed this order."}</p>
        <Link href="/auth/login" className="mt-5 inline-block rounded-full bg-[#dc4c5e] px-6 py-2.5 text-sm font-semibold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="rounded-3xl border border-[#d7e8dc] bg-gradient-to-br from-[#f3fbf5] to-[#fffdfb] p-8 text-center shadow-xs">
        <CheckCircle2 className="mx-auto h-14 w-14 text-[#4a8564]" />
        <p className="mt-3 text-xs font-bold uppercase tracking-widest text-[#4a8564]">
          Order Confirmed • {order.order_number}
        </p>
        <h1 className="mt-1 font-serif text-3xl font-bold text-[#2b1416] sm:text-4xl">
          Your Patterns Are Ready to Stitch!
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-[#5c4341]">
          Thank you, <strong>{order.customer_name}</strong>! Click any file below to download your
          secure PDF charts immediately. You can also re-download them anytime from your Account Library.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-[#745b59]">
          <span>Date: {formatDate(order.created_at)}</span>
          <span>•</span>
          <span>Total Paid: <strong className="text-[#2b1416]">{formatPrice(order.total_cents)}</strong></span>
          <span>•</span>
          <span className="capitalize">Status: <strong className="text-[#2e6346]">{order.status}</strong></span>
        </div>
      </div>

      {/* Digital Downloads Hub */}
      <div className="mt-8 space-y-6">
        {(order.items || []).map((item) => (
          <div
            key={item.id}
            className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 shadow-xs"
          >
            <div className="flex flex-col gap-4 border-b border-[#f3e8dd] pb-4 sm:flex-row sm:items-center">
              <img
                src={item.product_image_snapshot}
                alt={item.product_title_snapshot}
                className="h-20 w-20 rounded-2xl border border-[#f2e6da] object-cover"
              />
              <div className="flex-1">
                <h2 className="font-serif text-2xl font-bold text-[#2b1416]">
                  {item.product_title_snapshot}
                </h2>
                <p className="text-xs text-[#745b59]">
                  {item.files?.length || 0} downloadable files unlocked • {formatPrice(item.unit_price_cents)}
                </p>
              </div>
              {item.product_slug && (
                <Link
                  href={`/patterns/${item.product_slug}`}
                  className="text-xs font-semibold text-[#dc4c5e] hover:underline"
                >
                  View pattern page →
                </Link>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(item.files || []).map((file) => (
                <a
                  key={file.id}
                  href={`/api/downloads/${file.id}?order=${encodeURIComponent(order.order_number)}`}
                  className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e6d6c6] bg-[#fdf9f4] px-4 py-3.5 transition hover:border-[#dc4c5e] hover:bg-[#fbe6e8]/60"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#dc4c5e] shadow-xs">
                      {file.file_kind === "pattern_keeper" ? (
                        <Tablet className="h-5 w-5" />
                      ) : file.file_kind === "bw_chart" ? (
                        <Printer className="h-5 w-5" />
                      ) : (
                        <FileDown className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-[#2b1416]">
                        {file.download_label}
                      </div>
                      <div className="text-[11px] text-[#745b59]">
                        PDF • {file.page_count} page{file.page_count > 1 ? "s" : ""} • {formatFileSize(file.file_size_bytes)}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#4e161e] px-3 py-1 text-xs font-semibold text-white group-hover:bg-[#dc4c5e]">
                    Download
                  </span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/account?tab=downloads"
          className="rounded-full bg-[#4e161e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#360e14]"
        >
          Go to My Download Library
        </Link>
        <Link
          href="/patterns"
          className="rounded-full border border-[#e6d6c6] bg-white px-6 py-3 text-sm font-semibold text-[#4e161e] hover:border-[#dc4c5e]"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}
