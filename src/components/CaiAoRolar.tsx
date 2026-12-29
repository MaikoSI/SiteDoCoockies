"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { motionOff } from "@/lib/a11y";

/** Duração da queda: rolando devagar = câmera lenta (time-lapse); rolando rápido = cai rápido. */
const LENTO_S = 2.6;
const RAPIDO_S = 0.55;
/** Velocidade de rolagem (px por ms) a partir da qual a queda é a mais rápida. */
const VEL_MAX = 2.4;

/**
 * Faz cada cookie (foto e textos marcados com .cai-foto / .cai-texto) cair no lugar quando aparece na tela,
 * no ritmo da rolagem. Não faz nada com animações desligadas (aparelho ou botão Acessibilidade).
 */
export function CaiAoRolar() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const items = () => document.querySelectorAll<HTMLElement>(".cai-foto:not(.caiu), .cai-texto:not(.caiu)");
    const showAll = () => {
      root.classList.remove("cai-pronto");
      items().forEach((el) => el.classList.add("caiu"));
    };
    if (motionOff() || !("IntersectionObserver" in window)) {
      showAll();
      return;
    }

    // Mede a velocidade da rolagem (média suavizada).
    let vel = 0;
    let lastY = window.scrollY;
    let lastT = performance.now();
    const onScroll = () => {
      const now = performance.now();
      const dt = Math.max(16, now - lastT);
      const inst = Math.abs(window.scrollY - lastY) / dt;
      vel = vel * 0.6 + inst * 0.4;
      lastY = window.scrollY;
      lastT = now;
    };
    const decay = setInterval(() => {
      if (performance.now() - lastT > 200) vel *= 0.5;
    }, 100);

    const io = new IntersectionObserver(
      (entries) => {
        const k = Math.min(1, vel / VEL_MAX);
        const dur = (LENTO_S - (LENTO_S - RAPIDO_S) * k).toFixed(2);
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          el.style.setProperty("--dur", `${dur}s`);
          el.classList.add("caiu");
          io.unobserve(el);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    root.classList.add("cai-pronto");
    items().forEach((el) => io.observe(el));
    window.addEventListener("scroll", onScroll, { passive: true });

    // Se a pessoa desligar as animações no botão, mostra tudo na hora.
    const onPrefs = () => {
      if (motionOff()) {
        io.disconnect();
        showAll();
      }
    };
    window.addEventListener("pato:acessibilidade", onPrefs);

    return () => {
      io.disconnect();
      clearInterval(decay);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pato:acessibilidade", onPrefs);
    };
  }, [pathname]);

  return null;
}
