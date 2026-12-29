import type { CSSProperties } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart } from "@/components/AddToCart";
import { ProductPhoto } from "@/components/ProductPhoto";
import { PRODUCTS, getProductBySlug, lowestPriceCents } from "@/data/products";
import { STORE } from "@/lib/config";
import { formatBRL } from "@/lib/format";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/cardapio/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProductBySlug(slug);
  if (!p) return {};
  return {
    title: `Cookie ${p.name}`,
    description: `${p.short} ${formatBRL(lowestPriceCents(p))}, entrega em ${STORE.city}.`,
    alternates: { canonical: `/cardapio/${p.slug}` },
    openGraph: p.photo ? { images: [{ url: p.photo.src, alt: p.photo.alt }] } : undefined,
  };
}

export default async function ProductPage({ params }: PageProps<"/cardapio/[slug]">) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();
  const others = PRODUCTS.filter((p) => p.id !== product.id);

  return (
    <div className="mx-auto max-w-6xl px-5 pt-4 pb-20">
      <p className="text-sm">
        <Link href="/cardapio" className="underline underline-offset-4 hover:text-faixa">
          Cardápio
        </Link>{" "}
        <span aria-hidden="true">/</span> {product.name}
      </p>

      <div className="mt-6 grid gap-8 md:grid-cols-[6fr_5fr] md:gap-14">
        <ProductPhoto product={product} sizes="(min-width: 768px) 600px, 100vw" ratio="aspect-[4/5]" bite="grande" priority />
        <div className="md:pt-6">
          <h1 className="font-display text-[clamp(2.8rem,9vw,5rem)] leading-[0.95] font-black tracking-[-0.02em]">
            {product.name}
          </h1>
          <div className="mt-5 max-w-[46ch] space-y-3 text-lg">
            {product.description.map((d) => (
              <p key={d}>{d}</p>
            ))}
          </div>
          <AddToCart product={product} />
          <p className="mt-8 border-t border-casca/25 pt-4 text-sm">
            Encomenda com {STORE.leadTimeHours}h de antecedência. Entrega em {STORE.city} ou retirada, você escolhe no checkout.
          </p>
        </div>
      </div>

      <section aria-labelledby="titulo-outros" className="mt-20">
        <h2 id="titulo-outros" className="font-display text-3xl font-extrabold">
          Leva junto
        </h2>
        <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3 md:grid-cols-3 md:gap-6">
          {others.map((p, i) => (
            <li key={p.id} style={{ "--lado": i % 2 ? -1 : 1 } as CSSProperties}>
              <Link href={`/cardapio/${p.slug}`} className="group block">
                <ProductPhoto product={p} sizes="(min-width: 768px) 360px, 33vw" ratio="aspect-square" className="cai-foto" />
                <span className="cai-texto mt-2 block font-display text-lg leading-tight font-extrabold group-hover:text-faixa md:text-xl">
                  {p.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
