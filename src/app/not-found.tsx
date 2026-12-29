import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-5 pt-8 pb-24 md:grid-cols-[1fr_320px]">
      <div>
        <p className="font-display text-[clamp(5rem,20vw,11rem)] leading-none font-black text-massa" aria-hidden="true">
          404
        </p>
        <h1 className="mt-2 font-display text-[clamp(2rem,6vw,3.25rem)] leading-none font-extrabold">
          Essa página o pato comeu.
        </h1>
        <p className="mt-4 max-w-[40ch] text-lg">O endereço pode ter mudado ou ter sido digitado errado. Os cookies continuam no mesmo lugar.</p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Link href="/cardapio" className="rounded-full bg-faixa px-6 py-3 font-semibold text-miolo hover:bg-faixa-escura">
            Ver o cardápio
          </Link>
          <Link href="/" className="rounded-full border-2 border-casca px-6 py-3 font-semibold hover:bg-casca hover:text-miolo">
            Voltar pro início
          </Link>
        </div>
      </div>
      <Logo alt="" sizes="320px" className="w-56 rotate-6 md:w-full" />
    </div>
  );
}
