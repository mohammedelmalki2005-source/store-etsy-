"use client";

import React, { useState } from "react";
import { CheckCircle2, ImagePlus, Plus, Trash2, Upload, X } from "lucide-react";
import type { Category, DifficultyLevel, DmcColor, Product, ProductImage } from "@/lib/types";

interface PatternModalProps {
  editingProd: Product | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
  showToast: (msg: string, type?: "success" | "error") => void;
}

const DEFAULT_IMAGE: ProductImage = { url: "/images/hoop-flatlay.jpg", alt: "Cross stitch pattern" };

export function PatternModal({
  editingProd,
  categories,
  onClose,
  onSaved,
  showToast,
}: PatternModalProps) {
  const [title, setTitle] = useState(editingProd?.title ?? "");
  const [categoryId, setCategoryId] = useState(editingProd?.category_id ?? categories[0]?.id ?? 1);
  const [shortDesc, setShortDesc] = useState(editingProd?.short_description ?? "");
  const [description, setDescription] = useState(editingProd?.description ?? "");
  const [price, setPrice] = useState(editingProd ? (editingProd.price_cents / 100).toFixed(2) : "4.99");
  const [compareAt, setCompareAt] = useState(
    editingProd?.compare_at_price_cents ? (editingProd.compare_at_price_cents / 100).toFixed(2) : ""
  );
  const [stitchWidth, setStitchWidth] = useState(String(editingProd?.stitch_width ?? 70));
  const [stitchHeight, setStitchHeight] = useState(String(editingProd?.stitch_height ?? 70));
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(editingProd?.difficulty ?? "Beginner");
  const [fabric, setFabric] = useState(editingProd?.fabric_recommendation ?? "14 ct white Aida");
  const [tagsText, setTagsText] = useState((editingProd?.tags ?? []).join(", "));
  const [images, setImages] = useState<ProductImage[]>(
    editingProd?.images?.length ? editingProd.images : [{ ...DEFAULT_IMAGE }]
  );
  const [dmcColors, setDmcColors] = useState<DmcColor[]>(editingProd?.dmc_colors ?? []);
  const [isFeatured, setIsFeatured] = useState(editingProd?.is_featured ?? false);
  const [isBestseller, setIsBestseller] = useState(editingProd?.is_bestseller ?? false);
  const [isNewArrival, setIsNewArrival] = useState(editingProd?.is_new_arrival ?? true);
  const [isActive, setIsActive] = useState(editingProd?.is_active ?? true);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newDmc, setNewDmc] = useState<DmcColor>({
    code: "",
    name: "",
    hex: "#dc4c5e",
    skeins: 1,
    symbol: "●",
  });

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/uploads/image", { method: "POST", body: fd });
      const data = (await res.json()) as { url?: string; error?: string };
      if (res.ok && data.url) {
        setImages((prev) => [...prev, { url: data.url!, alt: title || file.name }]);
        showToast("Image uploaded and added!");
      } else {
        showToast(data.error || "Image upload failed.", "error");
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const addDmcColor = () => {
    if (!newDmc.code.trim() || !newDmc.name.trim()) return;
    setDmcColors((prev) => [
      ...prev,
      {
        code: newDmc.code.trim(),
        name: newDmc.name.trim(),
        hex: newDmc.hex,
        skeins: Math.max(1, Number(newDmc.skeins) || 1),
        symbol: (newDmc.symbol || "X").slice(0, 2),
      },
    ]);
    setNewDmc({ code: "", name: "", hex: "#4e161e", skeins: 1, symbol: "▲" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanImages = images.filter((img) => img.url.trim().length > 0);
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        category_id: Number(categoryId),
        short_description: shortDesc.trim(),
        description: description.trim(),
        price_cents: Math.round(Number(price) * 100),
        compare_at_price_cents: compareAt ? Math.round(Number(compareAt) * 100) : null,
        stitch_width: Number(stitchWidth),
        stitch_height: Number(stitchHeight),
        difficulty,
        fabric_recommendation: fabric.trim(),
        images: cleanImages.length ? cleanImages : [{ url: "/images/hoop-flatlay.jpg", alt: title }],
        tags,
        ...(dmcColors.length > 0 ? { dmc_colors: dmcColors } : {}),
        is_featured: isFeatured,
        is_bestseller: isBestseller,
        is_new_arrival: isNewArrival,
        is_active: isActive,
        auto_generate_pdfs: true,
      };

      const res = editingProd
        ? await fetch(`/api/admin/products/${editingProd.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/admin/products", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      if (res.ok) {
        showToast(editingProd ? "Pattern updated!" : "Pattern created with 4 generated PDF charts!");
        onSaved();
        onClose();
      } else {
        const err = (await res.json()) as { error?: string };
        showToast(err.error || "Could not save pattern.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1416]/55 p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#e6d6c6] bg-[#fffdfb] p-6 shadow-2xl sm:p-8">
        <div className="flex items-center justify-between border-b border-[#f2e6da] pb-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-[#2b1416]">
              {editingProd ? `Edit "${editingProd.title}"` : "Add New PDF Pattern"}
            </h2>
            <p className="text-xs text-[#745b59]">Full pattern details, images, DMC palette & visibility flags</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 hover:bg-[#f5ece2]">
            <X className="h-5 w-5 text-[#4e161e]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Core Info */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Pattern Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2 text-sm outline-none focus:border-[#dc4c5e]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Category</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2 text-sm outline-none focus:border-[#dc4c5e]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Short Description</label>
            <input
              required
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2 text-sm outline-none focus:border-[#dc4c5e]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Full Description</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3.5 py-2 text-sm outline-none focus:border-[#dc4c5e]"
            />
          </div>

          {/* Pricing & Dimensions */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Price ($)</label>
              <input
                required
                type="number"
                step="0.01"
                min="0.99"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Compare At ($)</label>
              <input
                type="number"
                step="0.01"
                value={compareAt}
                onChange={(e) => setCompareAt(e.target.value)}
                placeholder="Optional"
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Width (st)</label>
              <input
                required
                type="number"
                min="10"
                max="600"
                value={stitchWidth}
                onChange={(e) => setStitchWidth(e.target.value)}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Height (st)</label>
              <input
                required
                type="number"
                min="10"
                max="600"
                value={stitchHeight}
                onChange={(e) => setStitchHeight(e.target.value)}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Difficulty, Fabric & Tags */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Easy">Easy</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Fabric Recommendation</label>
              <input
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                placeholder="14 ct white Aida"
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#4e161e]">Tags (comma separated)</label>
              <input
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="christmas, cute, beginner"
                className="w-full rounded-xl border border-[#e3cfbe] bg-[#fdf9f4] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Gallery Images */}
          <div className="rounded-2xl border border-[#efe2d5] bg-[#fdf9f4] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-bold uppercase tracking-wide text-[#4e161e]">
                Preview Gallery ({images.length})
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setImages((prev) => [...prev, { url: "", alt: title }])}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#4e161e] border border-[#e6d6c6] hover:border-[#dc4c5e]"
                >
                  <ImagePlus className="h-3.5 w-3.5" /> Add URL
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#4e161e] px-3 py-1 text-xs font-semibold text-white hover:bg-[#360e14]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingImage ? "Uploading..." : "Upload Image"}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImageUpload(f);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="space-y-2">
              {images.map((img, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  {img.url ? (
                    <img
                      src={img.url}
                      alt={img.alt || "Preview"}
                      className="h-9 w-9 shrink-0 rounded-lg border border-[#e6d6c6] object-cover"
                    />
                  ) : (
                    <div className="h-9 w-9 shrink-0 rounded-lg border border-dashed border-[#d9c5b2] bg-white" />
                  )}
                  <input
                    value={img.url}
                    onChange={(e) => {
                      const val = e.target.value;
                      setImages((prev) => prev.map((it, i) => (i === idx ? { ...it, url: val } : it)));
                    }}
                    placeholder="/images/..."
                    className="min-w-0 flex-1 rounded-lg border border-[#e3cfbe] bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={img.alt}
                    onChange={(e) => {
                      const val = e.target.value;
                      setImages((prev) => prev.map((it, i) => (i === idx ? { ...it, alt: val } : it)));
                    }}
                    placeholder="Alt text"
                    className="hidden w-36 rounded-lg border border-[#e3cfbe] bg-white px-2.5 py-1.5 text-xs sm:block"
                  />
                  <button
                    type="button"
                    disabled={images.length === 1}
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="rounded-lg p-1.5 text-[#9c827e] hover:bg-[#fdecee] hover:text-[#b42336] disabled:opacity-30"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* DMC Colors Editor */}
          <div className="rounded-2xl border border-[#efe2d5] bg-[#fdf9f4] p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-[#4e161e]">
                DMC Thread Palette ({dmcColors.length})
              </label>
              <span className="text-[11px] text-[#745b59]">Shown in swatch table & generated PDFs</span>
            </div>
            {dmcColors.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {dmcColors.map((c, idx) => (
                  <span
                    key={`${c.code}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e6d6c6] bg-white py-0.5 pl-1 pr-2 text-[11px]"
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/10"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="font-mono font-bold text-[#2b1416]">{c.code}</span>
                    <span className="text-[#6b4f4d]">{c.name}</span>
                    <span className="text-[#9c827e]">({c.symbol})</span>
                    <button
                      type="button"
                      onClick={() => setDmcColors((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-[#b42336] hover:opacity-70"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
              <input
                value={newDmc.code}
                onChange={(e) => setNewDmc({ ...newDmc, code: e.target.value })}
                placeholder="DMC #"
                className="rounded-lg border border-[#e3cfbe] bg-white px-2.5 py-1.5 text-xs"
              />
              <input
                value={newDmc.name}
                onChange={(e) => setNewDmc({ ...newDmc, name: e.target.value })}
                placeholder="Color name"
                className="rounded-lg border border-[#e3cfbe] bg-white px-2.5 py-1.5 text-xs sm:col-span-2"
              />
              <input
                type="color"
                value={newDmc.hex}
                onChange={(e) => setNewDmc({ ...newDmc, hex: e.target.value })}
                className="h-8 w-full cursor-pointer rounded-lg border border-[#e3cfbe] bg-white p-0.5"
                title="Thread hex color"
              />
              <input
                value={newDmc.symbol}
                maxLength={2}
                onChange={(e) => setNewDmc({ ...newDmc, symbol: e.target.value })}
                placeholder="Sym"
                className="rounded-lg border border-[#e3cfbe] bg-white px-2.5 py-1.5 text-center text-xs"
              />
              <button
                type="button"
                onClick={addDmcColor}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#4e161e] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#360e14]"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Flags */}
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-[#4f3836]">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="accent-[#dc4c5e]"
              />
              Featured
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isBestseller}
                onChange={(e) => setIsBestseller(e.target.checked)}
                className="accent-[#dc4c5e]"
              />
              Best Seller
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isNewArrival}
                onChange={(e) => setIsNewArrival(e.target.checked)}
                className="accent-[#dc4c5e]"
              />
              New Arrival
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#2e6346]"
              />
              Active (Visible in Store)
            </label>
          </div>

          {!editingProd && (
            <p className="flex items-center gap-2 rounded-xl bg-[#eef6f1] px-3.5 py-2.5 text-xs font-medium text-[#2e6346]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Automatically generates 4 real printable PDF pattern files (Color Chart, B&amp;W Chart, Pattern Keeper, DMC Guide). You can manage or upload custom PDFs afterward.
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-[#f2e6da] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#e6d6c6] px-5 py-2.5 text-sm font-semibold text-[#4e161e] hover:bg-[#f5ece2]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-[#dc4c5e] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#c2394b] disabled:opacity-60"
            >
              {saving ? "Saving..." : editingProd ? "Save Changes" : "Create Pattern"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
