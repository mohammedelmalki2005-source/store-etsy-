"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, Sparkles } from "lucide-react";
import { useStore } from "@/components/StoreProvider";
import { useI18n } from "@/components/I18nProvider";

function LoginForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get("next") || "/account";
  const { refreshAuth, refreshCart, refreshWishlist, showToast } = useStore();
  const { t } = useI18n();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string; user?: { role: string; name: string } };
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist()]);
      showToast(`Welcome back, ${data.user?.name || "friend"}!`);
      router.push(data.user?.role === "admin" && !sp.get("next") ? "/admin" : nextUrl);
    } catch {
      setError("Unable to sign in right now.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-8 shadow-[0_14px_40px_rgba(78,22,30,0.08)]">
        <div className="text-center">
          <div className="mx-auto h-14 w-14 overflow-hidden rounded-full border border-[#e6d6c6]">
            <img src="/images/logo-hoop.jpg" alt="CrossLab" className="h-full w-full object-cover" />
          </div>
          <h1 className="mt-4 font-serif text-3xl font-bold text-[#2b1416]">{t("loginTitle")}</h1>
          <p className="mt-1 text-sm text-[#745b59]">
            {t("loginSubtitle")}
          </p>
        </div>

        <form onSubmit={submitLogin} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">{t("emailLabel")}</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c827e]" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">{t("passwordLabel")}</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c827e]" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("passwordLabel")}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[#fdecee] px-3 py-2 text-xs font-medium text-[#b42336]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#dc4c5e] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c2394b] disabled:opacity-60"
          >
            {loading ? t("signingIn") : t("signIn")}
          </button>
        </form>

        {/* Demo Account Convenience Pills */}
        <div className="mt-6 rounded-2xl border border-[#f2e2d4] bg-[#f8f1e9] p-3.5">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4e161e]">
            <Sparkles className="h-3.5 w-3.5 text-[#dc4c5e]" />
            {t("quickDemoAccounts")}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("sarah@crosslab.com");
                setPassword("Stitch123!");
              }}
              className="rounded-xl border border-[#e3cfbe] bg-white px-3 py-2 text-left text-xs transition hover:border-[#dc4c5e]"
            >
              <div className="font-bold text-[#2b1416]">{t("customerLabel")}</div>
              <div className="text-[10px] text-[#745b59]">sarah@crosslab.com</div>
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("admin@crosslab.com");
                setPassword("Admin123!");
              }}
              className="rounded-xl border border-[#e3cfbe] bg-white px-3 py-2 text-left text-xs transition hover:border-[#4e161e]"
            >
              <div className="font-bold text-[#4e161e]">{t("adminStudio")}</div>
              <div className="text-[10px] text-[#745b59]">admin@crosslab.com</div>
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-xs text-[#745b59]">
          {t("newToCrosslab")}{" "}
          <Link href={`/auth/register?next=${encodeURIComponent(nextUrl)}`} className="font-bold text-[#dc4c5e] hover:underline">
            {t("createAccount")}
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#745b59]">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
