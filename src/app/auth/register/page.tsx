"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, User } from "lucide-react";
import { useStore } from "@/components/StoreProvider";

function RegisterForm() {
  const router = useRouter();
  const sp = useSearchParams();
  const nextUrl = sp.get("next") || "/account";
  const { refreshAuth, refreshCart, refreshWishlist, showToast } = useStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Unable to register.");
        return;
      }
      await Promise.all([refreshAuth(), refreshCart(), refreshWishlist()]);
      showToast("Welcome to CrossLab! Your account is ready.");
      router.push(nextUrl);
    } catch {
      setError("Unable to create account right now.");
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
          <h1 className="mt-4 font-serif text-3xl font-bold text-[#2b1416]">Join CrossLab</h1>
          <p className="mt-1 text-sm text-[#745b59]">
            Save wishlists, track orders &amp; re-download your PDF charts anytime.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Full Name</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c827e]" />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Email Address</label>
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
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c827e]" />
              <input
                required
                minLength={6}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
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
            className="w-full rounded-full bg-[#dc4c5e] py-3 text-sm font-semibold text-white transition hover:bg-[#c2394b] disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#745b59]">
          Already have an account?{" "}
          <Link href="/auth/login" className="font-bold text-[#dc4c5e] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-[#745b59]">Loading...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
