/**
 * Chamadas do navegador para a nossa API. Preço nunca é enviado: o servidor calcula.
 * Respostas de erro já vêm com mensagem amigável e genérica.
 */
import type { CheckoutInput } from "@/lib/schemas/checkout";
import type { OrderView, PayRequest } from "@/lib/schemas/order-api";

type ApiError = { ok: false; error: string };

async function call<T>(url: string, init?: RequestInit): Promise<({ ok: true } & T) | ApiError> {
  try {
    const res = await fetch(url, {
      ...init,
      headers: init?.body ? { "Content-Type": "application/json" } : undefined,
      cache: "no-store",
      credentials: "same-origin",
    });
    const data = (await res.json().catch(() => null)) as ({ ok: true } & T) | ApiError | null;
    if (!data) return { ok: false, error: "Não deu pra falar com o servidor. Confere sua internet." };
    return data;
  } catch {
    return { ok: false, error: "Não deu pra falar com o servidor. Confere sua internet." };
  }
}

export type CreatedOrder = { orderId: string; code: string; totalCents: number };

export function createOrder(input: CheckoutInput & { turnstileToken: string }) {
  return call<CreatedOrder>("/api/orders", { method: "POST", body: JSON.stringify(input) });
}

export function payOrder(orderId: string, body: PayRequest) {
  return call<{ view: OrderView | null }>(`/api/orders/${encodeURIComponent(orderId)}/pay`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function getOrderStatus(orderId: string) {
  return call<{ view: OrderView }>(`/api/orders/${encodeURIComponent(orderId)}/status`);
}
