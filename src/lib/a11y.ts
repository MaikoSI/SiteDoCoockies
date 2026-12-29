/**
 * Preferências de acessibilidade do visitante. Ficam só no navegador (localStorage),
 * não vão para o servidor e não identificam ninguém.
 */
export const A11Y_KEY = "pato-cookie:acessibilidade";

export type A11yPrefs = {
  /** Desliga todas as animações do site. */
  semAnimacao: boolean;
  /** Lupa: tamanho do texto/página em %. */
  texto: 100 | 125 | 150;
  /** Alto contraste: preto no branco, roxo mais escuro, links sublinhados. */
  contraste: boolean;
  /** Carrega o VLibras (tradutor oficial do governo para Libras). */
  libras: boolean;
};

export const A11Y_DEFAULT: A11yPrefs = { semAnimacao: false, texto: 100, contraste: false, libras: false };

export function readA11y(): A11yPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(A11Y_KEY) ?? "null") as Partial<A11yPrefs> | null;
    if (!raw || typeof raw !== "object") return A11Y_DEFAULT;
    return {
      semAnimacao: raw.semAnimacao === true,
      texto: raw.texto === 125 || raw.texto === 150 ? raw.texto : 100,
      contraste: raw.contraste === true,
      libras: raw.libras === true,
    };
  } catch {
    return A11Y_DEFAULT;
  }
}

export function applyA11y(p: A11yPrefs) {
  const h = document.documentElement;
  const set = (name: string, value: string | null) => (value ? h.setAttribute(name, value) : h.removeAttribute(name));
  set("data-movimento", p.semAnimacao ? "reduzido" : null);
  set("data-texto", p.texto === 100 ? null : String(p.texto));
  set("data-contraste", p.contraste ? "alto" : null);
}

export function saveA11y(p: A11yPrefs) {
  try {
    localStorage.setItem(A11Y_KEY, JSON.stringify(p));
  } catch {
    /* modo anônimo sem storage: vale só nesta visita */
  }
  applyA11y(p);
}

/** Animações desligadas pelo aparelho OU pelo botão do site. */
export function motionOff(): boolean {
  return (
    document.documentElement.getAttribute("data-movimento") === "reduzido" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Script mínimo que roda no <head> antes de desenhar a página (com o nonce da CSP),
 * para não "piscar" o site com as preferências erradas. Texto fixo, sem nada do usuário.
 */
export const A11Y_BOOT = `try{var p=JSON.parse(localStorage.getItem(${JSON.stringify(A11Y_KEY)})||"null")||{},h=document.documentElement;if(p.semAnimacao===true)h.setAttribute("data-movimento","reduzido");if(p.texto===125||p.texto===150)h.setAttribute("data-texto",String(p.texto));if(p.contraste===true)h.setAttribute("data-contraste","alto")}catch(e){}`;
