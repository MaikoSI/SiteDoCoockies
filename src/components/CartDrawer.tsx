"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { SIZE_LABELS } from "@/data/products";
import { cartCount, useCart } from "@/lib/cart-store";
import { MAX_ITEMS_PER_ORDER, MAX_QTY_PER_ITEM } from "@/lib/config";
import { formatBRL } from "@/lib/format";
import { priceItems } from "@/lib/pricing";
import { ProductPhoto } from "./ProductPhoto";
import { QuantityStepper } from "./QuantityStepper";

/** Gaveta lateral da sacola. Usa <dialog> nativo: foco preso, Esc fecha, fundo inerte. */
export function CartDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const { items, drawerOpen, closeDrawer, setQuantity, changeSize, remove, hydrated } = useCart();

  // Carrega a sacola do localStorage só no cliente (evita divergência de hidratação).
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (drawerOpen && !d.open) d.showModal();
    if (!drawerOpen && d.open) d.close();
  }, [drawerOpen]);

  const { lines, subtotalCents } = priceItems(items);
  const total = cartCount(items);

  return (
    <dialog
      ref={ref}
      className="gaveta m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-manteiga p-0 text-casca"
      aria-labelledby="titulo-sacola"
      onClose={closeDrawer}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b-2 border-casca px-5 py-4">
          <h2 id="titulo-sacola" className="font-display text-3xl font-extrabold">
            Sua sacola
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            className="rounded-full px-3 py-1 font-medium underline underline-offset-4 hover:text-faixa"
          >
            Fechar
          </button>
        </div>

        {!hydrated ? null : lines.length === 0 ? (
          <div className="flex flex-1 flex-col justify-center px-5">
            <p className="font-display text-2xl font-extrabold">Ainda não tem nenhum cookie aqui.</p>
            <p className="mt-2">Escolhe um sabor no cardápio que o pato guarda pra você.</p>
            <Link
              href="/cardapio"
              onClick={closeDrawer}
              className="mt-6 self-start rounded-full bg-faixa px-6 py-3 font-semibold text-miolo hover:bg-faixa-escura"
            >
              Ver o cardápio
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-casca/20 overflow-y-auto px-5">
              {lines.map(({ item, product, lineCents }) => (
                <li key={`${item.productId}-${item.size}`} className="anima-cai flex gap-4 py-5">
                  <ProductPhoto product={product} sizes="88px" ratio="aspect-square" className="w-22 shrink-0 rounded-sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-xl font-extrabold leading-tight">{product.name}</h3>
                      <span className="font-semibold">{formatBRL(lineCents)}</span>
                    </div>
                    {product.sizes.length > 1 ? (
                      <label className="mt-1 block text-sm">
                        Tamanho{" "}
                        <select
                          value={item.size}
                          onChange={(e) => changeSize(item.productId, item.size, e.target.value as typeof item.size)}
                          className="ml-1 rounded border border-casca/40 bg-miolo px-2 py-1"
                        >
                          {product.sizes.map((s) => (
                            <option key={s.id} value={s.id}>
                              {SIZE_LABELS[s.id]}
                            </option>
                          ))}
                        </select>
                      </label>
                    ) : (
                      <p className="text-sm">{SIZE_LABELS[item.size]}</p>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <QuantityStepper
                        size="sm"
                        value={item.quantity}
                        max={Math.min(MAX_QTY_PER_ITEM, MAX_ITEMS_PER_ORDER - (total - item.quantity))}
                        onChange={(q) => setQuantity(item.productId, item.size, q)}
                        label={`Quantidade de ${product.name}`}
                      />
                      <button
                        type="button"
                        onClick={() => remove(item.productId, item.size)}
                        className="text-sm underline underline-offset-4 hover:text-erro"
                      >
                        Tirar <span className="sr-only">{product.name} da sacola</span>
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t-2 border-casca bg-miolo px-5 py-5">
              <div className="flex items-baseline justify-between">
                <span>
                  Subtotal estimado <span className="text-sm">({total} {total === 1 ? "cookie" : "cookies"})</span>
                </span>
                <span className="font-display text-2xl font-extrabold">{formatBRL(subtotalCents)}</span>
              </div>
              <p className="mt-1 text-sm">O valor final, com entrega, é confirmado no checkout.</p>
              {total >= MAX_ITEMS_PER_ORDER && (
                <p className="mt-2 text-sm font-medium">
                  Chegou no limite de {MAX_ITEMS_PER_ORDER} por pedido. Pra encomenda maior, chama no WhatsApp.
                </p>
              )}
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="mt-4 block rounded-full bg-faixa px-6 py-3.5 text-center text-lg font-semibold text-miolo hover:bg-faixa-escura"
              >
                Fechar pedido
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
