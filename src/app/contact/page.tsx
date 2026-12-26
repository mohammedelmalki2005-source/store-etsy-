"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, Mail, MessageCircleHeart } from "lucide-react";

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setFeedback("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (res.ok) {
        setStatus("success");
        setFeedback(data.message || "Message received!");
        setForm({ name: "", email: "", subject: "", message: "" });
      } else {
        setStatus("error");
        setFeedback(data.error || "Please check all fields.");
      }
    } catch {
      setStatus("error");
      setFeedback("Unable to send message right now.");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-xl text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">We&apos;re Here to Help</p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-[#2b1416]">Contact CrossLab</h1>
        <p className="mt-2 text-sm text-[#6b4f4d]">
          Questions about opening a PDF chart, Pattern Keeper setup, or custom requests? Drop us a note anytime!
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          {[
            { icon: Mail, title: "Email Support", text: "hello@crosslab.shop" },
            { icon: Clock, title: "Response Time", text: "Typically under 24 hours, 7 days a week" },
            { icon: MessageCircleHeart, title: "Pattern Assistance", text: "Free help with printing scale, DMC swaps & Pattern Keeper" },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fbe6e8] text-[#dc4c5e]">
                  <item.icon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#2b1416]">{item.title}</h2>
                  <p className="text-xs text-[#745b59]">{item.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 shadow-xs sm:p-8 md:col-span-7"
        >
          {status === "success" ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#5b9071]" />
              <h2 className="mt-3 font-serif text-2xl font-bold text-[#2b1416]">Message Sent!</h2>
              <p className="mt-2 text-sm text-[#6b4f4d]">{feedback}</p>
              <button
                type="button"
                onClick={() => setStatus("idle")}
                className="mt-5 rounded-full bg-[#fbe6e8] px-5 py-2 text-xs font-bold text-[#4e161e]"
              >
                Send another message
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Your Name</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Email Address</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Subject</label>
                <input
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g., Question about Aida size"
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Message</label>
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e] focus:bg-white"
                />
              </div>
              {status === "error" && <p className="text-xs font-medium text-[#b42336]">{feedback}</p>}
              <button
                type="submit"
                disabled={status === "loading"}
                className="w-full rounded-full bg-[#dc4c5e] py-3 text-sm font-semibold text-white transition hover:bg-[#c2394b] disabled:opacity-70"
              >
                {status === "loading" ? "Sending..." : "Send Message"}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
