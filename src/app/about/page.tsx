import Link from "next/link";
import { ArrowRight, CheckCircle2, FileDown, Heart, Sparkles } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">Our Story</p>
          <h1 className="mt-2 font-serif text-4xl font-bold leading-tight text-[#2b1416]">
            Crafted for Calm Evenings &amp; Heirloom Hoops
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#5c4341]">
            CrossLab began with a simple belief: modern cross-stitch charts should feel just as warm,
            thoughtful, and joyful as the finished piece hanging on your wall. Every pattern is
            carefully balanced for realistic DMC color blending, generous symbol spacing, and
            relaxing rhythm.
          </p>
          <p className="mt-3 text-base leading-relaxed text-[#5c4341]">
            Because we are a 100% digital pattern studio, there is no waiting for shipping boxes
            and zero paper waste. Download all four PDF formats seconds after checkout and keep
            forever in your personal CrossLab library.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/patterns"
              className="inline-flex items-center gap-2 rounded-full bg-[#dc4c5e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#c2394b]"
            >
              Explore Patterns <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-[#e6d6c6] bg-white px-6 py-3 text-sm font-semibold text-[#4e161e] hover:border-[#dc4c5e]"
            >
              Contact Studio
            </Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-3xl border border-[#ece0d3] bg-white p-3 shadow-[0_16px_42px_rgba(78,22,30,0.08)]">
          <img
            src="/images/hoop-flatlay.jpg"
            alt="CrossLab embroidery hoop and DMC thread palette"
            className="h-full w-full rounded-2xl object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {[
          {
            icon: FileDown,
            title: "4 Formats Every Time",
            desc: "Color Symbol Chart, ink-saving B&W Chart, Pattern Keeper single-page PDF, and a printable DMC Floss Shopping Checklist.",
          },
          {
            icon: Sparkles,
            title: "Test-Stitched Quality",
            desc: "Every motif uses curated DMC shades with clean contrast so your chart is effortless to read in natural light or on a tablet.",
          },
          {
            icon: Heart,
            title: "Lifetime Library Access",
            desc: "Re-download your purchased PDFs anytime from your CrossLab Account—even if you switch devices or lose a printed page.",
          },
        ].map((item) => (
          <div key={item.title} className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#fbe6e8] text-[#dc4c5e]">
              <item.icon className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-xl font-bold text-[#2b1416]">{item.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6b4f4d]">{item.desc}</p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-[#f8f1e9] p-8 sm:p-10">
        <h2 className="font-serif text-2xl font-bold text-[#2b1416]">How Digital Downloads Work</h2>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            "1. Pick your favorite patterns & add them to your cart.",
            "2. Complete secure checkout (instant Stripe or test payment).",
            "3. Download your PDF bundle immediately from your order screen or Account.",
          ].map((step) => (
            <div key={step} className="flex items-start gap-2.5 text-sm font-medium text-[#4e161e]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#dc4c5e]" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
