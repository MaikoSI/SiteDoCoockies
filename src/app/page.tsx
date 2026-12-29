import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { MenuBoard } from "@/components/MenuBoard";
import { PriceTag } from "@/components/PriceTag";
import { ProductPhoto } from "@/components/ProductPhoto";
import { PRODUCTS, lowestPriceCents } from "@/data/products";
import { STORE } from "@/lib/config";

export default function Home() {
  const [chocolatudo, nutella, redVelvet, tradicional] = PRODUCTS;
  const cards = [
    { p: chocolatudo, cls: "col-span-2 md:col-span-3 md:row-span-2", ratio: "aspect-[4/5]", bite: "grande" as const, sizes: "(min-width: 768px) 560px, 100vw", big: true },
    { p: nutella, cls: "md:col-span-3", ratio: "aspect-square md:aspect-[16/10]", bite: false as const, sizes: "(min-width: 768px) 560px, 50vw" },
    { p: redVelvet, cls: "md:col-span-3", ratio: "aspect-square md:aspect-[16/10]", bite: "pequena" as const, sizes: "(min-width: 768px) 560px, 50vw" },
  ];

  return (
    <>
      {/* Abertura: o cardápio é o hero */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-6 pb-16 md:grid-cols-[7fr_5fr] md:items-start md:gap-12 md:pt-10">
        <div>
          <h1 className="anima-sobe font-display text-[clamp(2.6rem,9vw,5.6rem)] leading-[0.95] font-black tracking-[-0.02em]">
            Cookie grosso, casquinha que estala e o meio ainda mole.
          </h1>
          <p className="anima-sobe mt-5 max-w-[34ch] text-lg" style={{ "--i": 2 } as CSSProperties}>
            Assados no dia da entrega, aqui em {STORE.city}. Pede até a véspera que o pato separa o seu.
          </p>
          <div className="mt-8">
            <MenuBoard />
          </div>
        </div>
        <div className="relative">
          <div className="mordida relative aspect-square overflow-hidden rounded-sm bg-massa md:aspect-[4/5]">
            <Image
              src="/fotos/TROCAR_POR_FOTO_REAL-fornada.jpg"
              alt="Fornada de cookies com pedaços de chocolate sobre uma tábua"
              fill
              priority
              sizes="(min-width: 768px) 460px, 100vw"
              className="anima-aproxima object-cover"
            />
          </div>
          <div className="anima-rola absolute -bottom-8 -left-3 w-[44%] md:-left-10">
            <Logo alt="" sizes="200px" className="anima-pato w-full -rotate-6 drop-shadow-[0_6px_0_rgba(43,26,18,0.15)]" />
          </div>
        </div>
      </section>

      {/* Os quatro sabores */}
      <section aria-labelledby="titulo-sabores" className="mx-auto max-w-6xl px-5 py-16">
        <h2 id="titulo-sabores" className="font-display text-[clamp(2rem,6vw,3.25rem)] leading-none font-extrabold">
          Os quatro da casa
        </h2>
        <p className="mt-3 max-w-[46ch]">
          Massa de manteiga que descansa de um dia pro outro antes de ir pro forno. Cada um com uns 120 g.
          {/* TROCAR: confirmar peso e processo com a dona */}
        </p>
        <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-6 md:gap-x-8">
          {cards.map(({ p, cls, ratio, bite, sizes, big }, i) => (
            <article key={p.id} className={cls} style={{ "--lado": i % 2 ? -1 : 1 } as CSSProperties}>
              <Link href={`/cardapio/${p.slug}`} className="group block">
                <ProductPhoto product={p} sizes={sizes} ratio={ratio} bite={bite} className="cai-foto transition-transform duration-300 group-hover:-rotate-1" />
                <h3 className={`cai-texto mt-4 font-display font-extrabold leading-tight group-hover:text-faixa ${big ? "text-3xl md:text-4xl" : "text-xl md:text-2xl"}`}>
                  {p.name}
                </h3>
                <p className="cai-texto cai-2 mt-1 max-w-[36ch] text-[0.95rem] md:text-base">{p.short}</p>
                <PriceTag cents={lowestPriceCents(p)} className="cai-texto cai-3 mt-3" />
              </Link>
            </article>
          ))}
          <article className="col-span-2 md:col-span-4 md:col-start-2" style={{ "--lado": -1 } as CSSProperties}>
            <Link href={`/cardapio/${tradicional.slug}`} className="group grid items-end gap-4 sm:grid-cols-[3fr_2fr] sm:gap-8">
              <ProductPhoto product={tradicional} sizes="(min-width: 768px) 440px, 100vw" ratio="aspect-[4/3]" className="cai-foto transition-transform duration-300 group-hover:rotate-1" />
              <div>
                <h3 className="cai-texto font-display text-2xl font-extrabold leading-tight group-hover:text-faixa">{tradicional.name}</h3>
                <p className="cai-texto cai-2 mt-1">{tradicional.short} Se é sua primeira vez, começa por esse.</p>
                <PriceTag cents={lowestPriceCents(tradicional)} className="cai-texto cai-3 mt-3" />
              </div>
            </Link>
          </article>
        </div>
      </section>

      {/* Como pedir: sequência real, por isso numerada */}
      <section id="como-pedir" aria-labelledby="titulo-como" className="scroll-mt-4 bg-gota text-miolo">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-[4fr_6fr] md:gap-12">
          <h2 id="titulo-como" className="font-display text-[clamp(2rem,6vw,3.25rem)] leading-none font-extrabold">
            Como pedir
          </h2>
          <ol className="grid gap-7">
            {[
              ["Escolhe até a véspera", `A gente precisa de ${STORE.leadTimeHours}h pra deixar a massa descansar e assar no dia que você marcou.`],
              ["Paga no Pix ou no cartão", "Aqui pelo site mesmo, na hora de fechar o pedido."],
              ["Recebe em casa ou retira", `Entrega em todos os bairros de ${STORE.city}. Avisamos pelo WhatsApp quando sair do forno.`],
            ].map(([t, d], i) => (
              <li key={t} className="revela grid grid-cols-[3.5rem_1fr] gap-3">
                <span aria-hidden="true" className="revela-numero font-display text-5xl leading-none font-black text-massa">{i + 1}</span>
                <div>
                  <h3 className="font-display text-xl font-extrabold">{t}</h3>
                  <p className="mt-1">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Instagram */}
      <section aria-labelledby="titulo-insta" className="mx-auto max-w-6xl px-5 py-16">
        <h2 id="titulo-insta" className="max-w-[18ch] font-display text-[clamp(2rem,6vw,3.25rem)] leading-none font-extrabold">
          Fornada nova sai primeiro no Instagram
        </h2>
        <p className="mt-3">Foto do dia, sabor que acabou, sabor que voltou.</p>
        <a
          href={STORE.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="revela mt-4 inline-block font-display text-[clamp(2rem,8vw,4.5rem)] leading-none font-black text-faixa underline decoration-3 underline-offset-8 hover:text-faixa-escura"
        >
          @{STORE.instagramHandle}
          <span className="sr-only"> no Instagram (abre em nova aba)</span>
        </a>
      </section>
    </>
  );
}
