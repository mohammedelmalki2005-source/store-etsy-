"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Globe } from "lucide-react";
import {
  DICTIONARIES,
  LOCALE_META,
  SUPPORTED_LOCALES,
  type Dictionary,
  type Locale,
  type TranslationKeys,
} from "@/lib/i18n";

const STORAGE_KEY = "crosslab_locale";

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKeys) => string;
  dict: Dictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
      if (saved && SUPPORTED_LOCALES.includes(saved)) {
        setLocaleState(saved);
        document.documentElement.lang = saved;
        document.documentElement.dir = LOCALE_META[saved].dir;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.documentElement.lang = next;
    document.documentElement.dir = LOCALE_META[next].dir;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const dict = DICTIONARIES[locale];
  const t = useCallback((key: TranslationKeys) => dict[key] ?? DICTIONARIES.en[key] ?? key, [dict]);

  return (
    <I18nContext.Provider value={{ locale, dir: LOCALE_META[locale].dir, setLocale, t, dict }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}

interface LanguageSwitcherProps {
  variant?: "light" | "dark";
}

export function LanguageSwitcher({ variant = "light" }: LanguageSwitcherProps) {
  const { locale, setLocale } = useI18n();

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
        variant === "dark"
          ? "border-white/20 bg-white/10 text-[#fdf9f4]"
          : "border-[#e6d6c6] bg-[#fdf9f4] text-[#4e161e]"
      }`}
    >
      <Globe className="h-3.5 w-3.5 shrink-0 opacity-80" />
      <select
        aria-label="Language"
        value={locale}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className={`cursor-pointer bg-transparent text-xs font-semibold outline-none ${
          variant === "dark" ? "text-[#fdf9f4]" : "text-[#4e161e]"
        }`}
      >
        {SUPPORTED_LOCALES.map((code) => (
          <option
            key={code}
            value={code}
            className="bg-white text-[#2b1416]"
          >
            {LOCALE_META[code].nativeLabel} ({LOCALE_META[code].flag})
          </option>
        ))}
      </select>
    </div>
  );
}
