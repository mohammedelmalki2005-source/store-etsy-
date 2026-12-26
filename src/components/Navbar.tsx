"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  Home,
  LayoutDashboard,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { useStore } from "./StoreProvider";
import { LanguageSwitcher, useI18n } from "./I18nProvider";
import type { TranslationKeys } from "@/lib/i18n";

const PATTERN_LINKS: Array<{ key: TranslationKeys; href: string }> = [
  { key: "allPatterns", href: "/patterns" },
  { key: "catChristmas", href: "/patterns?category=christmas" },
  { key: "catAnimals", href: "/patterns?category=animals" },
  { key: "catFlowers", href: "/patterns?category=flowers" },
  { key: "catBaby", href: "/patterns?category=baby" },
  { key: "catSeasons", href: "/patterns?category=seasons" },
  { key: "catLove", href: "/patterns?category=love" },
  { key: "catHome", href: "/patterns?category=home" },
  { key: "catHalloween", href: "/patterns?category=halloween" },
];

const COLLECTION_LINKS: Array<{ key: TranslationKeys; href: string }> = [
  { key: "featuredPatterns", href: "/patterns?featured=1" },
  { key: "bestSellers", href: "/patterns?sort=popular" },
  { key: "newArrivals", href: "/patterns?new=1" },
  { key: "specialOffers", href: "/patterns?sale=1" },
  { key: "beginnerFriendly", href: "/patterns?difficulty=Beginner" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, cartCount, wishlistIds } = useStore();
  const { t } = useI18n();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [announcement, setAnnouncement] = useState<{ enabled: boolean; text: string } | null>(null);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d: { settings?: { announcement_enabled?: string; announcement_text?: string } }) => {
        if (d.settings?.announcement_enabled === "true" && d.settings?.announcement_text) {
          setAnnouncement({ enabled: true, text: d.settings.announcement_text });
        } else {
          setAnnouncement(null);
        }
      })
      .catch(() => {});
  }, [pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/patterns?q=${encodeURIComponent(q)}` : "/patterns");
    setMobileOpen(false);
  };

  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#efe2d5] bg-[#fffdfb]/95 backdrop-blur-md">
      {announcement?.enabled && (
        <div className="bg-[#4e161e] px-4 py-1.5 text-center text-[11px] font-medium tracking-wide text-[#fdf9f4]">
          {announcement.text}
        </div>
      )}
      {/* Main Brand + Search + Icons Row */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand Logo */}
        <Link href="/" className="group flex shrink-0 items-center gap-2.5">
          <div className="relative h-11 w-11 overflow-hidden rounded-full border border-[#e6d6c6] bg-[#fdf9f4] shadow-sm transition-transform duration-300 group-hover:scale-105">
            <img
              src="/images/logo-hoop.jpg"
              alt="CrossLab embroidery hoop heart logo"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="leading-tight">
            <div className="font-serif text-[26px] font-bold tracking-tight text-[#2b1416] leading-none">
              CrossLab
            </div>
            <div className="mt-0.5 text-[11px] font-medium tracking-wide text-[#745b59]">
              {t("brandTagline")}
            </div>
          </div>
        </Link>

        {/* Centered Pill Search Bar */}
        <form
          onSubmit={handleSearch}
          className="hidden max-w-md flex-1 items-center rounded-full border border-[#e6d6c6] bg-[#f5ece2]/65 px-4 py-2 transition focus-within:border-[#dc4c5e] focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(220,76,94,0.12)] md:flex"
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("searchPlaceholder")}
            className="w-full bg-transparent text-sm text-[#2b1416] placeholder-[#8f7470] outline-none"
          />
          <button
            type="submit"
            className="ml-2 text-[#4e161e] transition hover:text-[#dc4c5e]"
            aria-label={t("search")}
          >
            <Search className="h-[18px] w-[18px]" />
          </button>
        </form>

        {/* Right Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <LanguageSwitcher variant="light" />
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className="hidden items-center gap-1.5 rounded-full border border-[#4e161e]/20 bg-[#4e161e] px-3 py-1.5 text-xs font-semibold text-[#fdf9f4] transition hover:bg-[#360e14] lg:inline-flex"
            >
              <LayoutDashboard className="h-3.5 w-3.5" />
              {t("admin")}
            </Link>
          )}
          <Link
            href={user ? "/account?tab=wishlist" : "/auth/login?next=/account?tab=wishlist"}
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#2b1416] transition hover:bg-[#fbe6e8] hover:text-[#dc4c5e]"
            aria-label="Wishlist"
            title="Wishlist"
          >
            <Heart className="h-[21px] w-[21px]" strokeWidth={1.9} />
            {wishlistIds.length > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#dc4c5e] px-1 text-[10px] font-bold text-white">
                {wishlistIds.length}
              </span>
            )}
          </Link>
          <Link
            href={user ? "/account" : "/auth/login"}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#2b1416] transition hover:bg-[#fbe6e8] hover:text-[#dc4c5e]"
            aria-label={user ? "My account" : "Sign in"}
            title={user ? user.name : "Sign in"}
          >
            <User className="h-[21px] w-[21px]" strokeWidth={1.9} />
          </Link>
          <Link
            href="/cart"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#2b1416] transition hover:bg-[#fbe6e8] hover:text-[#dc4c5e]"
            aria-label="Shopping cart"
            title="Shopping cart"
          >
            <ShoppingCart className="h-[21px] w-[21px]" strokeWidth={1.9} />
            {cartCount > 0 && (
              <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#4e161e] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#2b1416] hover:bg-[#f5ece2] md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Desktop Sub-Nav Row matching reference */}
      <nav className="hidden border-t border-[#f3e8dd] bg-[#fffdfb] md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-1.5">
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              pathname === "/"
                ? "bg-[#fbe6e8] text-[#4e161e] font-semibold"
                : "text-[#2b1416] hover:bg-[#f5ece2] hover:text-[#4e161e]"
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            {t("navHome")}
          </Link>

          {/* Patterns Dropdown */}
          <div className="group relative">
            <Link
              href="/patterns"
              className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                pathname?.startsWith("/patterns")
                  ? "bg-[#fbe6e8] text-[#4e161e] font-semibold"
                  : "text-[#2b1416] hover:bg-[#f5ece2] hover:text-[#4e161e]"
              }`}
            >
              {t("navPatterns")}
              <ChevronDown className="h-3.5 w-3.5 opacity-70 transition group-hover:rotate-180" />
            </Link>
            <div className="invisible absolute left-1/2 top-full z-50 w-52 -translate-x-1/2 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100">
              <div className="rounded-2xl border border-[#e6d6c6] bg-[#fffdfb] p-2 shadow-[0_16px_40px_rgba(78,22,30,0.12)]">
                {PATTERN_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-xl px-3 py-2 text-sm text-[#2b1416] transition hover:bg-[#fbe6e8] hover:text-[#4e161e]"
                  >
                    {t(item.key)}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Collections Dropdown */}
          <div className="group relative">
            <Link
              href="/collections"
              className={`inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                pathname === "/collections"
                  ? "bg-[#fbe6e8] text-[#4e161e] font-semibold"
                  : "text-[#2b1416] hover:bg-[#f5ece2] hover:text-[#4e161e]"
              }`}
            >
              {t("navCollections")}
              <ChevronDown className="h-3.5 w-3.5 opacity-70 transition group-hover:rotate-180" />
            </Link>
            <div className="invisible absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100">
              <div className="rounded-2xl border border-[#e6d6c6] bg-[#fffdfb] p-2 shadow-[0_16px_40px_rgba(78,22,30,0.12)]">
                {COLLECTION_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="block rounded-xl px-3 py-2 text-sm text-[#2b1416] transition hover:bg-[#fbe6e8] hover:text-[#4e161e]"
                  >
                    {t(item.key)}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <Link
            href="/about"
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              pathname === "/about"
                ? "bg-[#fbe6e8] text-[#4e161e] font-semibold"
                : "text-[#2b1416] hover:bg-[#f5ece2] hover:text-[#4e161e]"
            }`}
          >
            {t("navAbout")}
          </Link>
          <Link
            href="/blog"
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              pathname?.startsWith("/blog")
                ? "bg-[#fbe6e8] text-[#4e161e] font-semibold"
                : "text-[#2b1416] hover:bg-[#f5ece2] hover:text-[#4e161e]"
            }`}
          >
            {t("navBlog")}
          </Link>
          <Link
            href="/contact"
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              pathname === "/contact"
                ? "bg-[#fbe6e8] text-[#4e161e] font-semibold"
                : "text-[#2b1416] hover:bg-[#f5ece2] hover:text-[#4e161e]"
            }`}
          >
            {t("navContact")}
          </Link>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#e6d6c6] bg-[#fffdfb] px-4 pb-5 pt-3 md:hidden">
          <form
            onSubmit={handleSearch}
            className="mb-4 flex items-center rounded-full border border-[#e6d6c6] bg-[#f5ece2]/70 px-4 py-2"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("searchPlaceholder")}
              className="w-full bg-transparent text-sm text-[#2b1416] outline-none"
            />
            <button type="submit" aria-label={t("search")}>
              <Search className="h-4 w-4 text-[#4e161e]" />
            </button>
          </form>
          <div className="flex flex-col gap-1">
            {[
              [t("navHome"), "/"],
              [t("allPatterns"), "/patterns"],
              [t("navCollections"), "/collections"],
              [t("navAbout"), "/about"],
              [t("navBlog"), "/blog"],
              [t("navContact"), "/contact"],
              [t("myAccount"), "/account"],
              ...(user?.role === "admin" ? [[t("adminStudio"), "/admin"]] : []),
            ].map(([label, href]) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#2b1416] hover:bg-[#fbe6e8]"
              >
                {label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
