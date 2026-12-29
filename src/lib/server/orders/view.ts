import { orderCode } from "@/lib/config";
import type { OrderView } from "@/lib/schemas/order-api";
import type { OrderRow } from "../db/schema";

/** O que o cliente pode ver do pedido: status, código, total e o Pix. Nenhum dado pessoal. */
export function toView(o: OrderRow, now = new Date()): OrderView {
  const base = { code: orderCode(o.id), totalCents: o.totalCents };
  if (o.status === "paid") return { status: "confirmado", ...base };
  if (o.status === "expired" || o.status === "cancelled") return { status: "expirado", ...base };

  if (o.paymentStatus && ["rejected", "cancelled"].includes(o.paymentStatus)) {
    return { status: "recusado", ...base, method: o.paymentMethod };
  }
  if (o.paymentMethod === "pix" && o.pixQrCode && o.pixQrBase64) {
    if (o.pixExpiresAt && o.pixExpiresAt < now) return { status: "expirado", ...base };
    return {
      status: "aguardando-pix",
      ...base,
      pix: { qrCode: o.pixQrCode, qrBase64: o.pixQrBase64, expiresAt: o.pixExpiresAt?.toISOString() ?? null },
    };
  }
  return { status: "processando", ...base, method: o.paymentMethod };
}
