import { getProductById, getSize } from "@/data/products";
import { MAX_ORDER_TOTAL_CENTS, STORE } from "@/lib/config";
import type { CheckoutData } from "@/lib/schemas/checkout";
import type { StoredAddress } from "../db/schema";

export type DraftItem = {
  productId: string;
  productName: string;
  size: string;
  quantity: number;
  unitPriceCents: number;
};

export type OrderDraft = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  deliveryMethod: "entrega" | "retirada";
  address: StoredAddress | null;
  notes: string;
  deliveryDate: string;
  paymentMethod: "pix" | "cartao";
  items: DraftItem[];
  subtotalCents: number;
  deliveryFeeCents: number;
  totalCents: number;
};

export type BuildResult = { ok: true; draft: OrderDraft } | { ok: false; reason: "produto_invalido" | "teto_excedido" | "vazio" };

/**
 * Monta o pedido a partir de dados JÁ validados pelo Zod.
 * Preço vem SÓ do catálogo do servidor. Qualquer preço que o navegador tenha mandado
 * já foi recusado pelo schema estrito; aqui nem existe campo pra isso.
 */
export function buildOrder(data: CheckoutData): BuildResult {
  const items: DraftItem[] = [];
  for (const i of data.items) {
    const product = getProductById(i.productId);
    const size = product && getSize(product, i.size);
    if (!product || !size) return { ok: false, reason: "produto_invalido" };
    const existing = items.find((x) => x.productId === product.id && x.size === size.id);
    if (existing) existing.quantity += i.quantity;
    else items.push({ productId: product.id, productName: product.name, size: size.id, quantity: i.quantity, unitPriceCents: size.priceCents });
  }
  if (items.length === 0) return { ok: false, reason: "vazio" };

  const subtotalCents = items.reduce((s, i) => s + i.unitPriceCents * i.quantity, 0);
  // Taxa "a combinar" (null) não é cobrada no site.
  const deliveryFeeCents = data.delivery.method === "entrega" ? (STORE.deliveryFeeCents ?? 0) : 0;
  const totalCents = subtotalCents + deliveryFeeCents;

  if (!Number.isSafeInteger(totalCents) || totalCents <= 0 || totalCents > MAX_ORDER_TOTAL_CENTS) {
    return { ok: false, reason: "teto_excedido" };
  }

  const address =
    data.delivery.method === "entrega"
      ? {
          cep: data.delivery.address.cep,
          street: data.delivery.address.street,
          number: data.delivery.address.number,
          complement: data.delivery.address.complement,
          neighborhood: data.delivery.address.neighborhood,
          city: data.delivery.address.city,
          state: data.delivery.address.state,
          reference: data.delivery.address.reference,
        }
      : null;

  return {
    ok: true,
    draft: {
      customerName: data.customer.name,
      customerPhone: data.customer.phone,
      customerEmail: data.customer.email,
      deliveryMethod: data.delivery.method,
      address,
      notes: data.notes,
      deliveryDate: data.deliveryDate,
      paymentMethod: data.payment,
      items,
      subtotalCents,
      deliveryFeeCents,
      totalCents,
    },
  };
}
