"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { SIZE_IDS, getProductById, getSize, type SizeId } from "@/data/products";
import { MAX_ITEMS_PER_ORDER, MAX_QTY_PER_ITEM } from "@/lib/config";
import type { CartItem } from "@/lib/schemas/cart";

type CartState = {
  items: CartItem[];
  hydrated: boolean;
  drawerOpen: boolean;
  /** Incrementa a cada item adicionado (dispara a animação do botão da sacola). */
  bump: number;
  add: (productId: string, size: SizeId, quantity: number) => { added: number };
  setQuantity: (productId: string, size: SizeId, quantity: number) => void;
  changeSize: (productId: string, from: SizeId, to: SizeId) => void;
  remove: (productId: string, size: SizeId) => void;
  clear: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
};

const same = (a: CartItem, productId: string, size: SizeId) =>
  a.productId === productId && a.size === size;

const totalQty = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);

/**
 * Mesmas regras do cartItemSchema (src/lib/schemas/cart.ts), checadas à mão para não carregar
 * o Zod em todas as páginas só por causa da sacola. O checkout valida de novo com o schema completo.
 */
function toCartItem(r: unknown): CartItem | null {
  if (typeof r !== "object" || r === null) return null;
  const { productId, size, quantity } = r as Record<string, unknown>;
  if (typeof productId !== "string" || productId.length > 64 || !/^[a-z0-9-]+$/.test(productId)) return null;
  if (typeof size !== "string" || !(SIZE_IDS as readonly string[]).includes(size)) return null;
  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ITEM) return null;
  return { productId, size: size as SizeId, quantity };
}

/** Descarta o que não passa nas regras ou não existe mais no catálogo. */
function sanitize(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const out: CartItem[] = [];
  for (const r of raw.slice(0, 20)) {
    const item = toCartItem(r);
    if (!item) continue;
    const product = getProductById(item.productId);
    if (!product || !getSize(product, item.size)) continue;
    if (out.some((o) => same(o, item.productId, item.size))) continue;
    out.push(item);
  }
  // Respeita o limite total mesmo se o localStorage foi editado à mão.
  while (totalQty(out) > MAX_ITEMS_PER_ORDER && out.length) {
    const last = out[out.length - 1];
    const excess = totalQty(out) - MAX_ITEMS_PER_ORDER;
    if (last.quantity > excess) last.quantity -= excess;
    else out.pop();
  }
  return out;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hydrated: false,
      drawerOpen: false,
      bump: 0,
      add: (productId, size, quantity) => {
        const items = get().items;
        const room = MAX_ITEMS_PER_ORDER - totalQty(items);
        const existing = items.find((i) => same(i, productId, size));
        const current = existing?.quantity ?? 0;
        const added = Math.max(0, Math.min(quantity, room, MAX_QTY_PER_ITEM - current));
        if (added === 0) return { added };
        const next = existing
          ? items.map((i) => (same(i, productId, size) ? { ...i, quantity: current + added } : i))
          : [...items, { productId, size, quantity: added }];
        set({ items: next, bump: get().bump + 1 });
        return { added };
      },
      setQuantity: (productId, size, quantity) => {
        const items = get().items;
        const others = totalQty(items.filter((i) => !same(i, productId, size)));
        const q = Math.max(1, Math.min(Math.floor(quantity), MAX_QTY_PER_ITEM, MAX_ITEMS_PER_ORDER - others));
        set({ items: items.map((i) => (same(i, productId, size) ? { ...i, quantity: q } : i)) });
      },
      changeSize: (productId, from, to) => {
        if (from === to) return;
        const items = get().items;
        const moving = items.find((i) => same(i, productId, from));
        if (!moving) return;
        const target = items.find((i) => same(i, productId, to));
        const rest = items.filter((i) => !same(i, productId, from) && !same(i, productId, to));
        const merged = Math.min((target?.quantity ?? 0) + moving.quantity, MAX_QTY_PER_ITEM);
        set({ items: [...rest, { productId, size: to, quantity: merged }] });
      },
      remove: (productId, size) =>
        set({ items: get().items.filter((i) => !same(i, productId, size)) }),
      clear: () => set({ items: [] }),
      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),
    }),
    {
      name: "pato-cookie:sacola",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Só ID, tamanho e quantidade vão pro localStorage. Nunca preço.
      partialize: (s) => ({ items: s.items.map(({ productId, size, quantity }) => ({ productId, size, quantity })) }),
      merge: (persisted, current) => ({
        ...current,
        items: sanitize((persisted as { items?: unknown } | undefined)?.items),
      }),
      skipHydration: true,
      onRehydrateStorage: () => () => {
        useCart.setState({ hydrated: true });
      },
    },
  ),
);

export const cartCount = (items: CartItem[]) => totalQty(items);
