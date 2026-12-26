"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Product, User } from "@/lib/types";
import { CheckCircle2, Heart, ShoppingBag, AlertCircle, X } from "lucide-react";

interface Toast {
  id: number;
  message: string;
  type: "success" | "error" | "info";
}

interface StoreContextValue {
  user: User | null;
  authLoading: boolean;
  cartItems: Product[];
  cartSubtotalCents: number;
  cartCount: number;
  wishlistIds: number[];
  refreshAuth: () => Promise<void>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: number, silent?: boolean) => Promise<boolean>;
  removeFromCart: (productId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
  logout: () => Promise<void>;
  showToast: (message: string, type?: Toast["type"]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [cartSubtotalCents, setCartSubtotalCents] = useState(0);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: Toast["type"] = "success") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: User | null };
        setUser(data.user);
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch("/api/cart", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { items: Product[]; subtotal_cents: number };
        setCartItems(data.items || []);
        setCartSubtotalCents(data.subtotal_cents || 0);
      }
    } catch {
      // ignore network error
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await fetch("/api/wishlist", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { ids: number[] };
        setWishlistIds(data.ids || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
    void refreshCart();
    void refreshWishlist();
  }, [refreshAuth, refreshCart, refreshWishlist]);

  const addToCart = useCallback(
    async (productId: number, silent = false) => {
      const already = cartItems.some((p) => p.id === productId);
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (!res.ok) {
        showToast("Could not add pattern to cart.", "error");
        return false;
      }
      const data = (await res.json()) as { items: Product[]; subtotal_cents: number };
      setCartItems(data.items || []);
      setCartSubtotalCents(data.subtotal_cents || 0);
      if (!silent) {
        showToast(already ? "Already in your cart (1 digital license)." : "Added pattern to your cart!", "success");
      }
      return true;
    },
    [cartItems, showToast]
  );

  const removeFromCart = useCallback(
    async (productId: number) => {
      const res = await fetch(`/api/cart?productId=${productId}`, { method: "DELETE" });
      if (res.ok) {
        const data = (await res.json()) as { items: Product[]; subtotal_cents: number };
        setCartItems(data.items || []);
        setCartSubtotalCents(data.subtotal_cents || 0);
        showToast("Removed from cart.", "info");
      }
    },
    [showToast]
  );

  const clearCart = useCallback(async () => {
    const res = await fetch("/api/cart?clear=1", { method: "DELETE" });
    if (res.ok) {
      setCartItems([]);
      setCartSubtotalCents(0);
    }
  }, []);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!user) {
        showToast("Please sign in to save patterns to your wishlist.", "info");
        return false;
      }
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (!res.ok) {
        showToast("Please sign in to use your wishlist.", "error");
        return false;
      }
      const data = (await res.json()) as { wished: boolean; ids: number[] };
      setWishlistIds(data.ids || []);
      showToast(data.wished ? "Saved to your wishlist!" : "Removed from wishlist.", data.wished ? "success" : "info");
      return data.wished;
    },
    [user, showToast]
  );

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setWishlistIds([]);
    await refreshCart();
    showToast("Signed out safely.", "info");
  }, [refreshCart, showToast]);

  return (
    <StoreContext.Provider
      value={{
        user,
        authLoading,
        cartItems,
        cartSubtotalCents,
        cartCount: cartItems.length,
        wishlistIds,
        refreshAuth,
        refreshCart,
        refreshWishlist,
        addToCart,
        removeFromCart,
        clearCart,
        toggleWishlist,
        logout,
        showToast,
      }}
    >
      {children}
      {/* Warm Editorial Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto animate-fade-up flex items-center gap-3 rounded-2xl border border-[#e6d6c6] bg-[#fffdfb] px-4 py-3 text-sm font-medium text-[#2b1416] shadow-[0_12px_32px_rgba(78,22,30,0.14)]"
          >
            {toast.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#dc4c5e]" />}
            {toast.type === "error" && <AlertCircle className="h-4 w-4 shrink-0 text-[#b42336]" />}
            {toast.type === "info" &&
              (toast.message.toLowerCase().includes("wishlist") ? (
                <Heart className="h-4 w-4 shrink-0 text-[#dc4c5e]" />
              ) : (
                <ShoppingBag className="h-4 w-4 shrink-0 text-[#4e161e]" />
              ))}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-[#9e8682] hover:text-[#2b1416]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used within StoreProvider");
  }
  return ctx;
}
