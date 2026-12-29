"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Faz cada cookie (foto e textos marcados com .cai-foto / .cai-texto) cair no lugar
 * quando aparece na tela. Não faz nada para quem pediu menos movimento no aparelho.
 */
export function CaiAoRolar() {
  const pathname = usePathname();

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const root = document.documentElement;
    const items = document.querySelectorAll<HTMLElement>(".cai-foto:not(.caiu), .cai-texto:not(.caiu)");
    if (items.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("caiu");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    root.classList.add("cai-pronto");
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
