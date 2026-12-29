import type { ReactNode } from "react";

/** Página de texto legal. O aviso de revisão fica no topo até um advogado revisar. */
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-3xl px-5 pt-4 pb-24">
      <p role="note" className="rounded-md border-2 border-erro bg-miolo p-4 font-semibold text-erro">
        REVISAR COM ADVOGADO ANTES DE PUBLICAR. Este é um texto-base e não substitui orientação jurídica.
      </p>
      <h1 className="mt-8 font-display text-[clamp(2.2rem,6vw,3.5rem)] leading-none font-black">{title}</h1>
      <p className="mt-3 text-sm">Última atualização: {updated}</p>
      <div className="mt-8 max-w-[68ch] space-y-4 leading-relaxed [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-extrabold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
        {children}
      </div>
    </article>
  );
}
