"use client";

import React, { useState } from "react";
import { FileDown, FileText, Trash2, Upload, X } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatFileSize } from "@/lib/format";

interface PdfFilesModalProps {
  product: Product;
  onClose: () => void;
  onChanged: () => void;
  showToast: (msg: string, type?: "success" | "error") => void;
}

const FILE_KIND_LABELS: Record<string, string> = {
  color_chart: "Color Symbol Chart",
  bw_chart: "B&W Print Chart",
  pattern_keeper: "Pattern Keeper",
  guide: "DMC Guide",
  bundle: "Custom / Bundle PDF",
};

export function PdfFilesModal({ product, onClose, onChanged, showToast }: PdfFilesModalProps) {
  const [label, setLabel] = useState("");
  const [fileKind, setFileKind] = useState("bundle");
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("label", label.trim() || file.name.replace(/\.pdf$/i, ""));
      fd.append("fileKind", fileKind);
      const res = await fetch(`/api/admin/products/${product.id}/files`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as { error?: string };
      if (res.ok) {
        setLabel("");
        showToast("PDF file uploaded and attached!");
        onChanged();
      } else {
        showToast(data.error || "PDF upload failed.", "error");
      }
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (fileId: number) => {
    if (!window.confirm("Permanently delete this PDF file from private storage?")) return;
    setDeletingId(fileId);
    try {
      const res = await fetch(`/api/admin/products/${product.id}/files?fileId=${fileId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        showToast("PDF file deleted.");
        onChanged();
      } else {
        showToast("Could not delete PDF file.", "error");
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1416]/55 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#e6d6c6] bg-[#fffdfb] p-6 shadow-2xl sm:p-7">
        <div className="flex items-center justify-between border-b border-[#f2e6da] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#2b1416]">PDF Files Manager</h2>
            <p className="text-xs text-[#745b59]">{product.title} — Private storage downloads</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 hover:bg-[#f5ece2]">
            <X className="h-5 w-5 text-[#4e161e]" />
          </button>
        </div>

        {/* Attached Files List */}
        <div className="mt-5 space-y-2.5">
          {!product.files || product.files.length === 0 ? (
            <p className="rounded-2xl bg-[#fdf9f4] p-6 text-center text-sm text-[#745b59]">
              No PDF files attached yet. Upload one below.
            </p>
          ) : (
            product.files.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#efe2d5] bg-[#fdf9f4] p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fbe6e8] text-[#dc4c5e]">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-[#2b1416]">{f.download_label}</div>
                    <div className="text-[11px] text-[#745b59]">
                      {FILE_KIND_LABELS[f.file_kind] || f.file_kind} • {formatFileSize(f.file_size_bytes)} •{" "}
                      {f.page_count} {f.page_count === 1 ? "page" : "pages"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/downloads/${f.id}?admin=1`}
                    className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#4e161e] border border-[#e6d6c6] hover:border-[#dc4c5e]"
                  >
                    <FileDown className="h-3.5 w-3.5" /> Test Download
                  </a>
                  <button
                    type="button"
                    disabled={deletingId === f.id}
                    onClick={() => void handleDelete(f.id)}
                    className="rounded-full p-2 text-[#9c827e] hover:bg-[#fdecee] hover:text-[#b42336] disabled:opacity-40"
                    aria-label="Delete PDF"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Upload New PDF */}
        <div className="mt-6 rounded-2xl border border-dashed border-[#dc4c5e]/40 bg-[#fbe6e8]/25 p-5">
          <h3 className="text-sm font-bold text-[#4e161e]">Upload Custom PDF Chart</h3>
          <p className="mt-0.5 text-xs text-[#745b59]">
            Validated for real <code className="font-mono">%PDF-</code> header, saved outside <code className="font-mono">public/</code> (max 25 MB).
          </p>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Download label (e.g. A3 Print Chart)"
              className="rounded-xl border border-[#e3cfbe] bg-white px-3 py-2 text-xs outline-none focus:border-[#dc4c5e]"
            />
            <select
              value={fileKind}
              onChange={(e) => setFileKind(e.target.value)}
              className="rounded-xl border border-[#e3cfbe] bg-white px-3 py-2 text-xs outline-none focus:border-[#dc4c5e]"
            >
              <option value="bundle">Custom / Bundle PDF</option>
              <option value="color_chart">Color Symbol Chart</option>
              <option value="bw_chart">B&amp;W Print Chart</option>
              <option value="pattern_keeper">Pattern Keeper PDF</option>
              <option value="guide">DMC Guide</option>
            </select>
          </div>
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#dc4c5e] px-5 py-2 text-xs font-semibold text-white hover:bg-[#c2394b]">
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading PDF..." : "Select & Upload PDF File"}
            <input
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
