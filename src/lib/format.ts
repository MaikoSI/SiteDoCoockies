const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 1500 -> "R$ 15,00" */
export function formatBRL(cents: number): string {
  return brl.format(cents / 100).replace(/\u00a0/g, " ");
}

/** 1500 -> "R$ 15" (sem centavos quando redondo, para cardápio) */
export function formatBRLShort(cents: number): string {
  return cents % 100 === 0 ? `R$ ${cents / 100}` : formatBRL(cents);
}

export function onlyDigits(v: string): string {
  return v.replace(/\D/g, "");
}

export function maskCep(v: string): string {
  const d = onlyDigits(v).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function maskPhone(v: string): string {
  const d = onlyDigits(v).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Compara nomes de cidade ignorando acento, caixa e apóstrofo. */
export function normalizeCity(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’'`]/g, "")
    .toLowerCase()
    .trim();
}
