import { createHmac } from "node:crypto";
import { minDeliveryDate } from "@/lib/schemas/checkout";

export const SECRET = "segredo_de_teste";

export function sign(dataId: string, requestId: string, ts: number, secret = SECRET) {
  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const v1 = createHmac("sha256", secret).update(manifest).digest("hex");
  return `ts=${ts},v1=${v1}`;
}

export function validOrderBody(overrides: Record<string, unknown> = {}) {
  return {
    customer: { name: "Maria Teste", phone: "(17) 99999-8888", email: "maria@exemplo.com" },
    delivery: { method: "retirada" },
    deliveryDate: minDeliveryDate(),
    notes: "",
    payment: "pix",
    consent: true,
    items: [{ productId: "cookie-nutella", size: "tradicional", quantity: 3 }],
    turnstileToken: "token-teste",
    ...overrides,
  };
}
