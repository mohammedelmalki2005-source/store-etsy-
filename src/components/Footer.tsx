"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, FileDown, Lock } from "lucide-react";
import { useI18n } from "./I18nProvider";

export function Footer() {
  const pathname = usePathname();
  const { t } = useI18n();
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <footer className="mt-16 border-t border-[#eadbcb] bg-[#fffdfb]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-11 w-11 overflow-hidden rounded-full border border-[#e6d6c6] bg-[#fdf9f4]">
              <img
                src="/images/logo-hoop.jpg"
                alt="CrossLab Logo"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <div className="font-serif text-2xl font-bold leading-none text-[#2b1416]">
                CrossLab
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#745b59]">
                {t("brandTagline")}
              </div>
            </div>
          </Link>

          {/* Navigation links matching reference */}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-medium text-[#4f3836]">
            <Link href="/" className="transition hover:text-[#dc4c5e]">
              {t("navHome")}
            </Link>
            <span className="text-[#d9c5b4]">|</span>
            <Link href="/patterns" className="transition hover:text-[#dc4c5e]">
              {t("navPatterns")}
            </Link>
            <span className="text-[#d9c5b4]">|</span>
            <Link href="/collections" className="transition hover:text-[#dc4c5e]">
              {t("navCollections")}
            </Link>
            <span className="text-[#d9c5b4]">|</span>
            <Link href="/about" className="transition hover:text-[#dc4c5e]">
              {t("navAbout")}
            </Link>
            <span className="text-[#d9c5b4]">|</span>
            <Link href="/blog" className="transition hover:text-[#dc4c5e]">
              {t("navBlog")}
            </Link>
            <span className="text-[#d9c5b4]">|</span>
            <Link href="/contact" className="transition hover:text-[#dc4c5e]">
              {t("navContact")}
            </Link>
          </div>

          {/* Social icon badges matching reference */}
          <div className="flex items-center gap-2.5">
            <a
              href="https://pinterest.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Pinterest"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#c8232c] text-xs font-bold text-white shadow-sm transition hover:scale-105"
            >
              P
            </a>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7] text-xs font-bold text-white shadow-sm transition hover:scale-105"
            >
              IG
            </a>
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1877f2] text-xs font-bold text-white shadow-sm transition hover:scale-105"
            >
              f
            </a>
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff0000] text-xs font-bold text-white shadow-sm transition hover:scale-105"
            >
              ▶
            </a>
          </div>
        </div>

        {/* Bottom strip */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#f2e6da] pt-6 text-xs text-[#745b59] sm:flex-row">
          <p>© {new Date().getFullYear()} CrossLab. {t("footerCopyright")}</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span className="inline-flex items-center gap-1">
              <FileDown className="h-3.5 w-3.5 text-[#dc4c5e]" />
              {t("footerInstantPdf")}
            </span>
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3.5 w-3.5 text-[#4e161e]" />
              {t("footerStripeSecured")}
            </span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[#5b9071]" />
              {t("footerPatternKeeper")}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
