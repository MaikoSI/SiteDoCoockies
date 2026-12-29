import Link from "next/link";
import { CartButton } from "./CartButton";
import { Logo } from "./Logo";

export function Header() {
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3">
      <Link href="/" aria-label="Pato Cookie, página inicial" className="shrink-0">
        <Logo alt="" priority className="anima-pato h-14 w-auto sm:h-16" sizes="(min-width: 640px) 84px, 74px" />
      </Link>
      <nav aria-label="Principal" className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-x-7">
        <Link href="/cardapio" className="font-medium underline-offset-4 hover:underline">
          Cardápio
        </Link>
        <Link href="/#como-pedir" className="hidden font-medium underline-offset-4 hover:underline sm:inline">
          Como pedir
        </Link>
        <CartButton />
      </nav>
    </header>
  );
}
