/**
 * Camada de API do front.
 *
 * FASE 1: createOrder() é um MOCK que roda no navegador.
 * FASE 2: trocar o corpo por `fetch("/api/orders", { method: "POST", body })`.
 * O servidor deve: revalidar com checkoutSchema, recalcular preços pelo catálogo,
 * criar a cobrança (Pix/cartão) no gateway e devolver o mesmo formato de OrderResult.
 */
import { checkoutSchema, type CheckoutInput } from "@/lib/schemas/checkout";
import { priceItems } from "@/lib/pricing";

export type OrderStatus = "confirmado" | "aguardando-pix" | "recusado";

export type OrderResult =
  | { ok: true; orderId: string; status: OrderStatus; totalCents: number }
  | { ok: false; error: string };

function mockOrderId(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 100000;
  return `PC-${String(n).padStart(5, "0")}`;
}

export async function createOrder(input: CheckoutInput): Promise<OrderResult> {
  // Mesmo schema que o servidor vai usar.
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Alguns dados do pedido estão inválidos. Confere o formulário." };
  }

  // Preço sempre recalculado a partir do catálogo, nunca do que veio do cliente.
  const { lines, subtotalCents } = priceItems(parsed.data.items);
  if (lines.length === 0) return { ok: false, error: "Sua sacola está vazia." };

  // MOCK: simula latência de rede.
  await new Promise((r) => setTimeout(r, 900));

  // MOCK: Pix fica aguardando pagamento; cartão é aprovado.
  // Para ver a tela de recusa, use um e-mail que comece com "recusado@".
  let status: OrderStatus = parsed.data.payment === "pix" ? "aguardando-pix" : "confirmado";
  if (parsed.data.customer.email.toLowerCase().startsWith("recusado@")) status = "recusado";

  return { ok: true, orderId: mockOrderId(), status, totalCents: subtotalCents };
}
