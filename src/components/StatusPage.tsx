import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  stamp: string;
  stampTone: "faixa" | "gota" | "erro";
  title: string;
  code?: string;
  children: ReactNode;
  actions: ReactNode;
};

const tones = {
  faixa: "border-faixa text-faixa",
  gota: "border-gota text-gota",
  erro: "border-erro text-erro",
};

/** Estrutura das telas de status do pedido, com o "carimbo" que bate na tela. */
export function StatusPage({ stamp, stampTone, title, code, children, actions }: Props) {
  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 pb-24">
      <p
        aria-hidden="true"
        className={`anima-carimbo inline-block -rotate-3 rounded-sm border-[3px] px-4 py-1.5 font-display text-xl font-black tracking-wide ${tones[stampTone]}`}
      >
        {stamp}
      </p>
      <h1 className="mt-6 font-display text-[clamp(2.4rem,7vw,4rem)] leading-[0.98] font-black tracking-[-0.02em]">{title}</h1>
      {code && (
        <p className="mt-6 text-lg">
          Número do pedido: <strong className="font-display text-2xl font-extrabold">{code}</strong>
        </p>
      )}
      <div className="mt-6 max-w-[56ch] space-y-4 text-lg">{children}</div>
      <div className="mt-10 flex flex-wrap gap-4">{actions}</div>
    </div>
  );
}

export const btnPrimary = "rounded-full bg-faixa px-6 py-3 font-semibold text-miolo hover:bg-faixa-escura";
export const btnSecondary = "rounded-full border-2 border-casca px-6 py-3 font-semibold hover:bg-casca hover:text-miolo";

export function HomeLink({ children = "Voltar pro início" }: { children?: ReactNode }) {
  return (
    <Link href="/" className={btnSecondary}>
      {children}
    </Link>
  );
}
