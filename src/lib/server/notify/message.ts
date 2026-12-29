import { SIZE_LABELS, type SizeId } from "@/data/products";
import { orderCode } from "@/lib/config";
import { formatBRL } from "@/lib/format";
import { sanitizeTemplateParam as clean } from "../sanitize";
import type { StoredAddress } from "../db/schema";

export type NotifyOrder = {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  deliveryMethod: "entrega" | "retirada";
  address: StoredAddress | null;
  deliveryDate: string;
  notes: string | null;
  paymentMethod: "pix" | "cartao";
  totalCents: number;
  paidAt: Date | null;
};
export type NotifyItem = { productName: string; size: string; quantity: number; unitPriceCents: number };

/** Ordem e nomes EXATOS das variáveis do template "novo_pedido" (ver DEPLOY.md). */
export const TEMPLATE_PARAMS = ["pedido", "cliente", "telefone", "entrega", "itens", "total", "pagamento", "observacoes", "pago_em"] as const;
export type TemplateParams = Record<(typeof TEMPLATE_PARAMS)[number], string>;

const dataBR = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

export function formatPhoneBR(digits: string | null): string {
  const d = (digits ?? "").replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return d || "-";
}

export function formatDateTimeSP(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(d)
    .replace(",", "");
}

/** Monta as variáveis do template já limpas (sem quebra de linha, sem formatação, tamanho limitado). */
export function buildTemplateParams(order: NotifyOrder, items: NotifyItem[]): TemplateParams {
  const a = order.address;
  const entrega =
    order.deliveryMethod === "retirada" || !a
      ? `Retirada no local, dia ${dataBR(order.deliveryDate)}`
      : `Entrega dia ${dataBR(order.deliveryDate)}: ${a.street}, ${a.number}${a.complement ? `, ${a.complement}` : ""}, ${a.neighborhood}, ${a.city}/${a.state}, CEP ${a.cep}${a.reference ? `. Ref.: ${a.reference}` : ""}`;

  const itens = items
    .map((i) => `${i.quantity}x ${i.productName} (${SIZE_LABELS[i.size as SizeId] ?? i.size}) ${formatBRL(i.unitPriceCents * i.quantity)}`)
    .join("; ");

  return {
    pedido: clean(orderCode(order.id), 20),
    cliente: clean(order.customerName, 80),
    telefone: clean(formatPhoneBR(order.customerPhone), 20),
    entrega: clean(entrega, 400),
    itens: clean(itens, 600),
    total: clean(formatBRL(order.totalCents), 20),
    pagamento: order.paymentMethod === "pix" ? "Pix" : "Cartão",
    observacoes: clean(order.notes || "Sem observações", 300),
    pago_em: clean(formatDateTimeSP(order.paidAt ?? new Date()), 30),
  };
}

/** Versão em texto corrido (para o e-mail de alerta). */
export function buildPlainText(p: TemplateParams): string {
  return [
    `Pedido ${p.pedido} PAGO`,
    `Cliente: ${p.cliente} (${p.telefone})`,
    p.entrega,
    `Itens: ${p.itens}`,
    `Total: ${p.total} via ${p.pagamento}`,
    `Observações: ${p.observacoes}`,
    `Pago em: ${p.pago_em}`,
  ].join("\n");
}
