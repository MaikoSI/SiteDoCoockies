import type { CSSProperties } from "react";
import Link from "next/link";
import { PRODUCTS, lowestPriceCents } from "@/data/products";
import { formatBRLShort } from "@/lib/format";
import { STORE } from "@/lib/config";

/** O "quadro de padaria": sabores com pontilhado até o preço. */
export function MenuBoard() {
  return (
    <nav aria-label="Sabores e preços">
      <ul className="border-t-2 border-casca">
        {PRODUCTS.map((p, i) => (
          <li key={p.id} className="anima-desliza border-b border-casca/20" style={{ "--i": i } as CSSProperties}>
            <Link
              href={`/cardapio/${p.slug}`}
              className="group flex items-baseline gap-3 py-3.5 font-display text-2xl font-extrabold leading-tight no-underline transition-colors hover:text-faixa sm:text-[1.7rem]"
            >
              <span className="decoration-2 underline-offset-4 group-hover:underline">{p.name}</span>
              <span className="pontilhado" aria-hidden="true" />
              <span className="font-sans text-base font-semibold">{formatBRLShort(lowestPriceCents(p))}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm">
        Encomenda com {STORE.leadTimeHours}h de antecedência. Entrega em toda {STORE.city} ou retirada.
      </p>
    </nav>
  );
}
