"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail } from "lucide-react";

export function NewsletterBanner() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "homepage" }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (res.ok) {
        setStatus("success");
        setMessage(data.message || "Welcome to CrossLab!");
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data.error || "Please enter a valid email address.");
      }
    } catch {
      setStatus("error");
      setMessage("Unable to subscribe right now. Please try again.");
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl border border-[#eedbc9] bg-gradient-to-r from-[#f8ece0] via-[#fcf2e9] to-[#f8ece0] px-6 py-9 shadow-[0_6px_24px_rgba(78,22,30,0.05)] sm:px-10">
        {/* Left decorative stitched heart */}
        <div className="pointer-events-none absolute -left-3 bottom-0 hidden h-full w-64 items-center opacity-95 lg:flex">
          <img
            src="/images/newsletter-heart.jpg"
            alt=""
            className="h-full w-full object-contain object-left mix-blend-multiply"
          />
        </div>

        {/* Right decorative gift box */}
        <div className="pointer-events-none absolute -right-2 bottom-0 hidden h-full w-60 items-center opacity-95 lg:flex">
          <img
            src="/images/newsletter-gift.jpg"
            alt=""
            className="h-full w-full object-contain object-right mix-blend-multiply"
          />
        </div>

        <div className="relative z-10 mx-auto max-w-xl text-center">
          <h2 className="font-serif text-3xl font-bold text-[#2b1416] sm:text-[34px]">
            Join Our Newsletter
          </h2>
          <p className="mt-1.5 text-sm text-[#6b4f4d] sm:text-base">
            Get exclusive patterns, special offers, and 10% off your first PDF download!
          </p>

          {status === "success" ? (
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#5b9071]/30 bg-white px-5 py-2.5 text-sm font-medium text-[#2f5d43] shadow-sm">
              <CheckCircle2 className="h-4 w-4 text-[#5b9071]" />
              {message}
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="mx-auto mt-5 flex max-w-md flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9c827e]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-full border border-[#e3cfbe] bg-white py-3 pl-10 pr-4 text-sm text-[#2b1416] placeholder-[#9c827e] shadow-sm outline-none transition focus:border-[#dc4c5e]"
                />
              </div>
              <button
                type="submit"
                disabled={status === "loading"}
                className="shrink-0 rounded-full bg-[#dc4c5e] px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c2394b] active:scale-95 disabled:opacity-70"
              >
                {status === "loading" ? "Joining..." : "Subscribe"}
              </button>
            </form>
          )}
          {status === "error" && <p className="mt-2 text-xs font-medium text-[#b42336]">{message}</p>}
        </div>
      </div>
    </section>
  );
}
