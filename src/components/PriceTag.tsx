import { formatBRLShort } from "@/lib/format";

/** Etiqueta de preço no formato da faixa roxa da logo. */
export function PriceTag({ cents, className = "" }: { cents: number; className?: string }) {
  return <span className={`faixa text-base ${className}`}>{formatBRLShort(cents)}</span>;
}
