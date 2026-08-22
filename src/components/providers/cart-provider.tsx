"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Product } from "@/types";
import { useAuth } from "@/components/providers/auth-provider";

export interface CartLine {
  productId: string;
  quantity: number;
  product?: Product;
}

interface CartState {
  items: CartLine[];
  refresh: () => Promise<void>;
  setQty: (productId: string, quantity: number) => Promise<void>;
}

const Ctx = createContext<CartState>({
  items: [],
  refresh: async () => {},
  setQty: async () => {},
});

const LOCAL_KEY = "dk_cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartLine[]>([]);

  const refresh = async () => {
    if (user) {
      const res = await fetch("/api/cart");
      const data = await res.json();
      setItems(data.items || []);
      return;
    }
    const raw = localStorage.getItem(LOCAL_KEY);
    setItems(raw ? JSON.parse(raw) : []);
  };

  useEffect(() => {
    let active = true;
    if (user) {
      fetch("/api/cart")
        .then((r) => r.json())
        .then((data) => {
          if (active) setItems(data.items || []);
        });
    } else {
      const raw = typeof window !== "undefined" ? localStorage.getItem(LOCAL_KEY) : null;
      queueMicrotask(() => {
        if (active) setItems(raw ? JSON.parse(raw) : []);
      });
    }
    return () => {
      active = false;
    };
  }, [user]);

  const setQty = async (productId: string, quantity: number) => {
    if (user) {
      await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, quantity }),
      });
      await refresh();
      return;
    }
    setItems((prev) => {
      const next =
        quantity === 0
          ? prev.filter((i) => i.productId !== productId)
          : prev.some((i) => i.productId === productId)
            ? prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
            : [...prev, { productId, quantity }];
      localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      return next;
    });
  };

  return <Ctx.Provider value={{ items, refresh, setQty }}>{children}</Ctx.Provider>;
}

export function useCart() {
  return useContext(Ctx);
}
