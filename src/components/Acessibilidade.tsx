"use client";

import { useEffect, useId, useRef, useState } from "react";
import { A11Y_DEFAULT, readA11y, saveA11y, type A11yPrefs } from "@/lib/a11y";

const VLIBRAS_SRC = "https://vlibras.gov.br/app/vlibras-plugin.js";

declare global {
  interface Window {
    VLibras?: { Widget: new (opts: { rootPath: string; avatar?: string; position?: "R" | "L" }) => unknown };
    VLibrasWidget?: { initBtn?: HTMLElement };
  }
}

/** Carrega o VLibras só quando a pessoa liga (nada do governo carrega antes disso). */
function loadVLibras(openNow: boolean) {
  const open = () => {
    if (!openNow) return;
    let tries = 0;
    const t = setInterval(() => {
      const btn = window.VLibrasWidget?.initBtn;
      if (btn || ++tries > 40) {
        clearInterval(t);
        btn?.click();
      }
    }, 250);
  };
  if (window.VLibras) return open();
  if (document.querySelector(`script[src="${VLIBRAS_SRC}"]`)) return;
  const s = document.createElement("script");
  s.src = VLIBRAS_SRC;
  s.async = true;
  s.onload = () => {
    if (!window.VLibrasWidget && window.VLibras) {
      new window.VLibras.Widget({ rootPath: "https://vlibras.gov.br/app", avatar: "icaro", position: "R" });
    }
    open();
  };
  document.body.appendChild(s);
}

export function Acessibilidade() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(A11Y_DEFAULT);
  const [ready, setReady] = useState(false);
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const p = readA11y();
    queueMicrotask(() => {
      setPrefs(p);
      setReady(true);
    });
    if (p.libras) loadVLibras(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("h2")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !toggle.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  function update(next: Partial<A11yPrefs>) {
    const p = { ...prefs, ...next };
    setPrefs(p);
    saveA11y(p);
    window.dispatchEvent(new Event("pato:acessibilidade"));
    if (next.libras === true) loadVLibras(true);
    // Desligar o VLibras: o jeito seguro de tirar o widget do governo da página é recarregar.
    if (next.libras === false) window.location.reload();
  }

  const option = "flex w-full items-center justify-between gap-3 rounded-md border-2 border-casca px-3 py-2.5 text-left font-semibold";
  const on = "bg-casca text-miolo";

  return (
    <div className="fixed bottom-4 left-4 z-40 print:hidden">
      {open && (
        <div
          ref={panel}
          id={panelId}
          role="region"
          aria-labelledby={`${panelId}-titulo`}
          className="mb-3 w-[min(20rem,calc(100vw-2rem))] rounded-md border-2 border-casca bg-miolo p-4 text-casca shadow-[0_6px_0_rgba(43,26,18,0.18)]"
        >
          <h2 id={`${panelId}-titulo`} tabIndex={-1} className="font-display text-2xl font-extrabold outline-none">
            Acessibilidade
          </h2>
          <p className="mt-1 text-sm">Fica salvo neste aparelho.</p>

          <div className="mt-4 grid gap-2.5">
            <button type="button" aria-pressed={prefs.semAnimacao} onClick={() => update({ semAnimacao: !prefs.semAnimacao })} className={`${option} ${prefs.semAnimacao ? on : ""}`}>
              Parar animações
              <Chave ligada={prefs.semAnimacao} />
            </button>

            <fieldset className="rounded-md border-2 border-casca px-3 pt-1 pb-3">
              <legend className="px-1 font-semibold">Lupa: tamanho do texto</legend>
              <div className="mt-1 flex gap-2">
                {([100, 125, 150] as const).map((v, i) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={prefs.texto === v}
                    onClick={() => update({ texto: v })}
                    className={`flex-1 rounded-md border-2 border-casca py-1.5 font-display font-extrabold ${prefs.texto === v ? on : ""}`}
                    style={{ fontSize: `${1 + i * 0.22}rem` }}
                  >
                    <span aria-hidden="true">A{"+".repeat(i)}</span>
                    <span className="sr-only">{v === 100 ? "Texto normal" : `Texto ${v}%`}</span>
                  </button>
                ))}
              </div>
            </fieldset>

            <button type="button" aria-pressed={prefs.contraste} onClick={() => update({ contraste: !prefs.contraste })} className={`${option} ${prefs.contraste ? on : ""}`}>
              Alto contraste
              <Chave ligada={prefs.contraste} />
            </button>

            <button type="button" aria-pressed={prefs.libras} onClick={() => update({ libras: !prefs.libras })} className={`${option} ${prefs.libras ? on : ""}`}>
              <span>
                Libras
                <span className="block text-xs font-normal">Tradutor oficial do governo (VLibras). Clique num texto para traduzir.</span>
              </span>
              <Chave ligada={prefs.libras} />
            </button>
          </div>
        </div>
      )}
      <button
        ref={toggle}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
        disabled={!ready}
        className="inline-flex items-center gap-2 rounded-full border-2 border-miolo bg-casca px-3.5 py-2.5 font-semibold text-miolo shadow-[0_4px_0_rgba(43,26,18,0.2)] hover:bg-faixa"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="4.5" r="2" fill="currentColor" stroke="none" />
          <path d="M4 8.5c2.6.9 5.3 1.3 8 1.3s5.4-.4 8-1.3M12 9.8v4.4m0 0-3 6.3m3-6.3 3 6.3" />
        </svg>
        <span>Acessibilidade</span>
      </button>
    </div>
  );
}

function Chave({ ligada }: { ligada: boolean }) {
  return (
    <span aria-hidden="true" className={`relative inline-block h-6 w-11 shrink-0 rounded-full border-2 ${ligada ? "border-miolo bg-faixa" : "border-casca bg-manteiga"}`}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full transition-[left] ${ligada ? "left-[1.35rem] bg-miolo" : "left-0.5 bg-casca"}`} />
    </span>
  );
}
