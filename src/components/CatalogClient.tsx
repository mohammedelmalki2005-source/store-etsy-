"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import type { Category, Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

interface CatalogClientProps {
  categories: Category[];
  initialProducts: Product[];
  initialTotal: number;
  initialTotalPages: number;
  initialPage: number;
}

export function CatalogClient({
  categories,
  initialProducts,
  initialTotal,
  initialTotalPages,
  initialPage,
}: CatalogClientProps) {
  const router = useRouter();
  const sp = useSearchParams();

  const [products, setProducts] = useState(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);

  const [category, setCategory] = useState(sp.get("category") || "all");
  const [difficulty, setDifficulty] = useState(sp.get("difficulty") || "all");
  const [search, setSearch] = useState(sp.get("q") || "");
  const [maxPrice, setMaxPrice] = useState(sp.get("maxPrice") || "");
  const [sort, setSort] = useState(sp.get("sort") || "featured");
  const [saleOnly, setSaleOnly] = useState(sp.get("sale") === "1");
  const [featuredOnly, setFeaturedOnly] = useState(sp.get("featured") === "1");
  const [newOnly, setNewOnly] = useState(sp.get("new") === "1");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Sync from URL changes (e.g., navbar search)
  useEffect(() => {
    setCategory(sp.get("category") || "all");
    setDifficulty(sp.get("difficulty") || "all");
    setSearch(sp.get("q") || "");
    setMaxPrice(sp.get("maxPrice") || "");
    setSort(sp.get("sort") || "featured");
    setSaleOnly(sp.get("sale") === "1");
    setFeaturedOnly(sp.get("featured") === "1");
    setNewOnly(sp.get("new") === "1");
    setPage(Number(sp.get("page") || 1));
  }, [sp]);

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      const qs = new URLSearchParams();
      if (category !== "all") qs.set("category", category);
      if (difficulty !== "all") qs.set("difficulty", difficulty);
      if (search.trim()) qs.set("q", search.trim());
      if (maxPrice) qs.set("maxPrice", maxPrice);
      if (sort) qs.set("sort", sort);
      if (saleOnly) qs.set("sale", "1");
      if (featuredOnly) qs.set("featured", "1");
      if (newOnly) qs.set("new", "1");
      qs.set("page", String(page));
      qs.set("limit", "12");

      try {
        const res = await fetch(`/api/products?${qs.toString()}`, { signal: controller.signal });
        if (res.ok) {
          const data = (await res.json()) as {
            products: Product[];
            total: number;
            totalPages: number;
          };
          setProducts(data.products);
          setTotal(data.total);
          setTotalPages(data.totalPages);
        }
      } catch {
        // aborted
      } finally {
        setLoading(false);
      }
    };
    void run();
    return () => controller.abort();
  }, [category, difficulty, search, maxPrice, sort, saleOnly, featuredOnly, newOnly, page]);

  const applyFilterUrl = (overrides: Record<string, string | null>) => {
    const qs = new URLSearchParams(sp.toString());
    Object.entries(overrides).forEach(([k, v]) => {
      if (!v || v === "all") qs.delete(k);
      else qs.set(k, v);
    });
    if (!("page" in overrides)) qs.delete("page");
    router.replace(`/patterns${qs.toString() ? `?${qs.toString()}` : ""}`, { scroll: false });
  };

  const clearAll = () => {
    router.replace("/patterns", { scroll: false });
  };

  const activeCategoryName =
    category === "all"
      ? "All Patterns"
      : categories.find((c) => c.slug === category)?.name || category;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-[#eadbcb] pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">
            CrossLab Digital Marketplace
          </p>
          <h1 className="mt-1 font-serif text-3xl font-bold text-[#2b1416] sm:text-4xl">
            {featuredOnly
              ? "Featured Patterns"
              : newOnly
                ? "New Arrivals"
                : saleOnly
                  ? "Special Offers"
                  : activeCategoryName}
          </h1>
          <p className="mt-1.5 text-sm text-[#745b59]">
            {total} instant-download PDF pattern{total === 1 ? "" : "s"} ready to stitch
          </p>
        </div>

        {/* Search + Sort Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8f7470]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by keyword..."
              className="w-48 rounded-full border border-[#e6d6c6] bg-white py-2 pl-9 pr-3 text-sm text-[#2b1416] outline-none focus:border-[#dc4c5e] sm:w-56"
            />
          </div>
          <select
            value={sort}
            onChange={(e) => applyFilterUrl({ sort: e.target.value })}
            aria-label="Sort patterns"
            className="rounded-full border border-[#e6d6c6] bg-white px-4 py-2 text-sm font-medium text-[#2b1416] outline-none focus:border-[#dc4c5e]"
          >
            <option value="featured">Sort: Featured</option>
            <option value="popular">Best Selling</option>
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
          </select>
          <button
            type="button"
            onClick={() => setShowMobileFilters((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#e6d6c6] bg-white px-4 py-2 text-sm font-semibold text-[#4e161e] lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Sidebar Filters */}
        <aside
          className={`lg:col-span-3 ${showMobileFilters ? "block" : "hidden lg:block"}`}
        >
          <div className="sticky top-28 space-y-6 rounded-2xl border border-[#ece0d3] bg-[#fffdfb] p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[#2b1416]">Filters</h2>
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-semibold text-[#dc4c5e] hover:underline"
              >
                Reset all
              </button>
            </div>

            {/* Categories */}
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#745b59]">
                Categories
              </h3>
              <div className="flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => applyFilterUrl({ category: "all" })}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                    category === "all"
                      ? "bg-[#fbe6e8] font-semibold text-[#4e161e]"
                      : "text-[#4f3836] hover:bg-[#f5ece2]"
                  }`}
                >
                  <span>All Categories</span>
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => applyFilterUrl({ category: c.slug })}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                      category === c.slug
                        ? "bg-[#fbe6e8] font-semibold text-[#4e161e]"
                        : "text-[#4f3836] hover:bg-[#f5ece2]"
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className="text-xs opacity-70">{c.product_count ?? ""}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter */}
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#745b59]">
                Max Price
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {[
                  ["", "Any"],
                  ["5", "Under $5"],
                  ["7", "Under $7"],
                  ["10", "Under $10"],
                ].map(([val, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => applyFilterUrl({ maxPrice: val || null })}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      maxPrice === val
                        ? "border-[#dc4c5e] bg-[#dc4c5e] text-white"
                        : "border-[#e6d6c6] bg-[#fdf9f4] text-[#4e161e] hover:border-[#dc4c5e]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Difficulty Filter */}
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#745b59]">
                Skill Level
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {["all", "Beginner", "Easy", "Intermediate"].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => applyFilterUrl({ difficulty: lvl })}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      difficulty === lvl
                        ? "border-[#4e161e] bg-[#4e161e] text-white"
                        : "border-[#e6d6c6] bg-[#fdf9f4] text-[#4e161e] hover:border-[#4e161e]"
                    }`}
                  >
                    {lvl === "all" ? "All Levels" : lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick flags */}
            <div className="space-y-2 border-t border-[#f3e8dd] pt-4">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#4f3836]">
                <input
                  type="checkbox"
                  checked={saleOnly}
                  onChange={(e) => applyFilterUrl({ sale: e.target.checked ? "1" : null })}
                  className="accent-[#dc4c5e]"
                />
                Special Offers Only
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#4f3836]">
                <input
                  type="checkbox"
                  checked={newOnly}
                  onChange={(e) => applyFilterUrl({ new: e.target.checked ? "1" : null })}
                  className="accent-[#dc4c5e]"
                />
                New Arrivals
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {/* Active filter pills */}
          {(category !== "all" || difficulty !== "all" || maxPrice || saleOnly || newOnly || featuredOnly || search) && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {category !== "all" && (
                <button
                  onClick={() => applyFilterUrl({ category: null })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#fbe6e8] px-3 py-1 text-xs font-semibold text-[#4e161e]"
                >
                  {activeCategoryName} <X className="h-3 w-3" />
                </button>
              )}
              {difficulty !== "all" && (
                <button
                  onClick={() => applyFilterUrl({ difficulty: null })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#fbe6e8] px-3 py-1 text-xs font-semibold text-[#4e161e]"
                >
                  {difficulty} <X className="h-3 w-3" />
                </button>
              )}
              {maxPrice && (
                <button
                  onClick={() => applyFilterUrl({ maxPrice: null })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#fbe6e8] px-3 py-1 text-xs font-semibold text-[#4e161e]"
                >
                  Under ${maxPrice} <X className="h-3 w-3" />
                </button>
              )}
              {saleOnly && (
                <button
                  onClick={() => applyFilterUrl({ sale: null })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#fbe6e8] px-3 py-1 text-xs font-semibold text-[#4e161e]"
                >
                  On Sale <X className="h-3 w-3" />
                </button>
              )}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-[#ece0d3] bg-[#f5ece2]/60"
                />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-[#ece0d3] bg-[#fffdfb] px-6 py-16 text-center">
              <p className="font-serif text-2xl font-bold text-[#2b1416]">
                No patterns matched your filters
              </p>
              <p className="mt-2 text-sm text-[#745b59]">
                Try clearing a filter or searching for another theme like &ldquo;fox&rdquo;, &ldquo;cottage&rdquo;, or &ldquo;floral&rdquo;.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-5 rounded-full bg-[#dc4c5e] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#c2394b]"
              >
                Show All Patterns
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => applyFilterUrl({ page: String(page - 1) })}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e6d6c6] bg-white text-[#4e161e] disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applyFilterUrl({ page: String(p) })}
                    className={`h-10 w-10 rounded-full text-sm font-semibold transition ${
                      page === p
                        ? "bg-[#4e161e] text-white"
                        : "border border-[#e6d6c6] bg-white text-[#4e161e] hover:bg-[#fbe6e8]"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => applyFilterUrl({ page: String(page + 1) })}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#e6d6c6] bg-white text-[#4e161e] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
