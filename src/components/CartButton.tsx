"use client";

import { cartCount, useCart } from "@/lib/cart-store";

export function CartButton() {
  const items = useCart((s) => s.items);
  const hydrated = useCart((s) => s.hydrated);
  const bump = useCart((s) => s.bump);
  const open = useCart((s) => s.openDrawer);
  const n = hydrated ? cartCount(items) : 0;

  return (
    <button
      type="button"
      onClick={open}
      className="inline-flex items-center gap-2 rounded-full bg-casca px-4 py-2 font-medium text-miolo transition-colors hover:bg-faixa"
      aria-label={`Abrir sacola, ${n} ${n === 1 ? "cookie" : "cookies"}`}
    >
      Sacola
      <span
        key={bump}
        className={`grid min-w-6 place-items-center rounded-full bg-massa px-1.5 text-sm font-bold text-casca ${bump ? "anima-pulinho" : ""}`}
        aria-hidden="true"
      >
        {n}
      </span>
    </button>
  );
}
