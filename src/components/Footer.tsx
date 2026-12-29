import Link from "next/link";
import { STORE } from "@/lib/config";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-casca text-manteiga">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-12 pb-8 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo variant="escuro" alt="Pato Cookie" className="h-24 w-auto" sizes="128px" />
          <p className="mt-4 max-w-xs">
            Cookies assados no dia, em {STORE.city}/{STORE.state}. Encomenda com {STORE.leadTimeHours}h de antecedência.
          </p>
        </div>
        <nav aria-label="Loja">
          <ul className="space-y-2">
            <li><Link href="/cardapio" className="hover:underline">Cardápio</Link></li>
            <li><Link href="/#como-pedir" className="hover:underline">Como pedir</Link></li>
            <li>
              <a href={STORE.instagramUrl} className="hover:underline" rel="noopener noreferrer" target="_blank">
                Instagram <span className="sr-only">(abre em nova aba)</span>
              </a>
            </li>
          </ul>
        </nav>
        <nav aria-label="Informações legais">
          <ul className="space-y-2">
            <li><Link href="/privacidade" className="hover:underline">Política de Privacidade</Link></li>
            <li><Link href="/termos" className="hover:underline">Termos de Uso</Link></li>
            <li><Link href="/trocas-e-cancelamento" className="hover:underline">Trocas e Cancelamento</Link></li>
          </ul>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl border-t border-manteiga/20 px-5 py-5 text-sm">
        Pato Cookie, {STORE.city}/{STORE.state}. {/* TROCAR: CNPJ ou CPF/MEI do responsável, exigido pelo Código de Defesa do Consumidor para venda online */}
        CNPJ: TROCAR
      </p>
    </footer>
  );
}
