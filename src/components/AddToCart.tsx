"use client";

import { useState } from "react";
import { SIZE_LABELS, type Product, type SizeId } from "@/data/products";
import { cartCount, useCart } from "@/lib/cart-store";
import { MAX_ITEMS_PER_ORDER, MAX_QTY_PER_ITEM } from "@/lib/config";
import { formatBRL } from "@/lib/format";
import { QuantityStepper } from "./QuantityStepper";

export function AddToCart({ product }: { product: Product }) {
  const [size, setSize] = useState<SizeId>(product.sizes[0].id);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);
  const add = useCart((s) => s.add);
  const openDrawer = useCart((s) => s.openDrawer);
  const items = useCart((s) => s.items);

  const selected = product.sizes.find((s) => s.id === size) ?? product.sizes[0];
  const inCart = items.find((i) => i.productId === product.id && i.size === size)?.quantity ?? 0;
  const room = Math.max(0, Math.min(MAX_QTY_PER_ITEM - inCart, MAX_ITEMS_PER_ORDER - cartCount(items)));
  const max = Math.max(1, room);

  function onAdd() {
    const { added } = add(product.id, size, Math.min(qty, room));
    if (added === 0) {
      setMsg(`Sua sacola já está no limite de ${MAX_ITEMS_PER_ORDER} cookies por pedido.`);
      return;
    }
    setMsg(`${added} ${product.name} na sacola.`);
    setQty(1);
    openDrawer();
  }

  return (
    <div className="mt-8">
      {product.sizes.length > 1 ? (
        <fieldset>
          <legend className="font-semibold">Tamanho</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {product.sizes.map((s) => (
              <label
                key={s.id}
                className="cursor-pointer rounded-full border-2 border-casca px-4 py-2 has-[:checked]:bg-casca has-[:checked]:text-miolo has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-faixa"
              >
                <input
                  type="radio"
                  name="tamanho"
                  value={s.id}
                  checked={size === s.id}
                  onChange={() => setSize(s.id)}
                  className="sr-only"
                />
                {SIZE_LABELS[s.id]}, {formatBRL(s.priceCents)}
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <p>
          <span className="font-semibold">{SIZE_LABELS[selected.id]}</span>, {selected.note}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-4">
        <QuantityStepper value={Math.min(qty, max)} max={max} onChange={setQty} label={`Quantidade de ${product.name}`} />
        <button
          type="button"
          onClick={onAdd}
          disabled={room === 0}
          className="rounded-full bg-faixa px-7 py-3 text-lg font-semibold text-miolo transition-transform hover:bg-faixa-escura active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Pôr na sacola: {formatBRL(selected.priceCents * Math.min(qty, max))}
        </button>
      </div>
      <p className="mt-2 text-sm" role="status" aria-live="polite">
        {msg ?? `Até ${MAX_QTY_PER_ITEM} unidades por pedido.`}
      </p>
    </div>
  );
}
