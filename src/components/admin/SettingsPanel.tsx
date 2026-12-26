"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CreditCard, HardDrive, Save, Server, ShieldAlert } from "lucide-react";
import { formatFileSize } from "@/lib/format";
import { useI18n } from "../I18nProvider";

interface SettingsPanelProps {
  showToast: (msg: string, type?: "success" | "error") => void;
}

interface HealthData {
  stripe_configured: boolean;
  stripe_webhook_configured: boolean;
  private_pdf_count: number;
  private_storage_bytes: number;
  node_version: string;
}

export function SettingsPanel({ showToast }: SettingsPanelProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    store_name: "CrossLab",
    tagline: "Stitch Your Happiness",
    support_email: "hello@crosslab.shop",
    currency: "USD",
    announcement_enabled: "true",
    announcement_text: "",
    max_pdf_upload_mb: "25",
  });
  const [health, setHealth] = useState<HealthData | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      if (res.ok) {
        const data = (await res.json()) as {
          settings: typeof settings;
          health: HealthData;
        };
        setSettings((prev) => ({ ...prev, ...data.settings }));
        setHealth(data.health);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        showToast("Store settings saved!");
      } else {
        const d = (await res.json()) as { error?: string };
        showToast(d.error || "Could not save settings.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-8 text-center text-sm text-[#745b59]">
        Loading store settings & system health...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Settings Form */}
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6 xl:col-span-7"
      >
        <div>
          <h2 className="font-serif text-xl font-bold text-[#2b1416]">{t("storeConfigTitle")}</h2>
          <p className="text-xs text-[#745b59]">
            {t("storeConfigSubtitle")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">{t("storeName")}</label>
            <input
              required
              value={settings.store_name}
              onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
              className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">{t("tagline")}</label>
            <input
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
              className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">{t("supportEmail")}</label>
            <input
              required
              type="email"
              value={settings.support_email}
              onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
              className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">{t("currency")}</label>
              <select
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-sm"
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
                <option value="MAD">MAD</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">{t("maxPdfMb")}</label>
              <input
                type="number"
                min="1"
                max="100"
                value={settings.max_pdf_upload_mb}
                onChange={(e) => setSettings({ ...settings, max_pdf_upload_mb: e.target.value })}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2.5 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Announcement Banner */}
        <div className="rounded-2xl border border-[#efe2d5] bg-[#fdf9f4] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-[#4e161e]">
                {t("announcementBar")}
              </div>
              <p className="text-[11px] text-[#745b59]">{t("announcementDesc")}</p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSettings({
                  ...settings,
                  announcement_enabled: settings.announcement_enabled === "true" ? "false" : "true",
                })
              }
              className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                settings.announcement_enabled === "true"
                  ? "bg-[#2e6346] text-white"
                  : "bg-[#e6d6c6] text-[#5c4341]"
              }`}
            >
              {settings.announcement_enabled === "true" ? t("enabled") : t("disabled")}
            </button>
          </div>
          <input
            value={settings.announcement_text}
            onChange={(e) => setSettings({ ...settings, announcement_text: e.target.value })}
            placeholder="Use code STITCH15 for 15% off your pattern bundle!"
            className="w-full rounded-xl border border-[#e3cfbe] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#dc4c5e]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-[#dc4c5e] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#c2394b] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? t("saving") : t("saveSettings")}
        </button>
      </form>

      {/* System Health Cards */}
      <div className="space-y-4 xl:col-span-5">
        <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] p-6">
          <h2 className="font-serif text-xl font-bold text-[#2b1416]">{t("systemHealth")}</h2>
          <p className="text-xs text-[#745b59]">{t("systemHealthDesc")}</p>

          {health && (
            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-[#fdf9f4] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fbe6e8] text-[#dc4c5e]">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#2b1416]">{t("stripeCheckout")}</div>
                    <div className="text-[11px] text-[#745b59]">
                      {health.stripe_configured ? "Live / Test key configured" : "Sandbox instant checkout mode"}
                    </div>
                  </div>
                </div>
                {health.stripe_configured ? (
                  <CheckCircle2 className="h-5 w-5 text-[#2e6346]" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-[#b97a16]" />
                )}
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#fdf9f4] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f5ece2] text-[#4e161e]">
                    <Server className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#2b1416]">{t("stripeWebhook")}</div>
                    <div className="text-[11px] text-[#745b59]">
                      {health.stripe_webhook_configured ? "Signed webhook active" : "Not configured in .env.local"}
                    </div>
                  </div>
                </div>
                {health.stripe_webhook_configured ? (
                  <CheckCircle2 className="h-5 w-5 text-[#2e6346]" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-[#b97a16]" />
                )}
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#fdf9f4] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef6f1] text-[#2e6346]">
                    <HardDrive className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#2b1416]">{t("privatePdfStorage")}</div>
                    <div className="text-[11px] text-[#745b59]">
                      {health.private_pdf_count} PDF
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-[#eef6f1] px-2.5 py-1 text-xs font-bold text-[#2e6346]">
                  {formatFileSize(health.private_storage_bytes)}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-[#efe2d5] bg-white px-4 py-3 text-xs">
                <span className="font-semibold text-[#745b59]">{t("nodeRuntime")}</span>
                <span className="font-mono font-bold text-[#4e161e]">{health.node_version}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
