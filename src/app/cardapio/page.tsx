import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductPhoto } from "@/components/ProductPhoto";
import { PRODUCTS, SIZE_LABELS } from "@/data/products";
import { STORE } from "@/lib/config";
import { formatBRL } from "@/lib/format";

export const metadata: Metadata = {
  title: "Cardápio",
  description: `Chocolatudo, Nutella, Red Velvet e Tradicional. Encomenda com ${STORE.leadTimeHours}h de antecedência, entrega em ${STORE.city}.`,
  alternates: { canonical: "/cardapio" },
};

// Com 4 sabores, filtro só atrapalharia: a lista inteira cabe numa rolada.
export default function Cardapio() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-6 pb-20">
      <h1 className="font-display text-[clamp(2.6rem,8vw,4.75rem)] leading-[0.95] font-black tracking-[-0.02em]">
        Cardápio
      </h1>
      <p className="mt-4 max-w-[52ch] text-lg">
        Quatro sabores, todos assados no dia da entrega. Pede com {STORE.leadTimeHours}h de antecedência.
      </p>

      <ul className="mt-12 grid gap-14">
        {PRODUCTS.map((p, i) => (
          <li key={p.id} style={{ "--lado": i % 2 ? -1 : 1 } as CSSProperties}>
            <article className={`grid items-center gap-6 md:grid-cols-2 md:gap-12 ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}>
              <Link href={`/cardapio/${p.slug}`} tabIndex={-1} aria-hidden="true" className="group block">
                <ProductPhoto
                  product={p}
                  sizes="(min-width: 768px) 540px, 100vw"
                  ratio={i % 2 ? "aspect-[4/3]" : "aspect-[5/4]"}
                  bite={i === 0 ? "grande" : false}
                  className="cai-foto"
                />
              </Link>
              <div>
                <h2 className="cai-texto font-display text-4xl leading-none font-extrabold md:text-5xl">
                  <Link href={`/cardapio/${p.slug}`} className="hover:text-faixa">
                    {p.name}
                  </Link>
                </h2>
                <p className="cai-texto cai-2 mt-3 max-w-[40ch] text-lg">{p.short}</p>
                <table className="cai-texto cai-3 mt-5 text-left">
                  <caption className="sr-only">Preço por tamanho de {p.name}</caption>
                  <tbody>
                    {p.sizes.map((s) => (
                      <tr key={s.id}>
                        <th scope="row" className="pr-6 font-medium">
                          {SIZE_LABELS[s.id]} <span className="font-normal">({s.note})</span>
                        </th>
                        <td className="font-semibold">{formatBRL(s.priceCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="cai-texto cai-4 mt-5 flex flex-wrap items-center gap-4">
                  <Link
                    href={`/cardapio/${p.slug}`}
                    className="rounded-full border-2 border-casca px-5 py-2 font-semibold hover:bg-casca hover:text-miolo"
                  >
                    Escolher quantidade <span className="sr-only">de {p.name}</span>
                  </Link>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
