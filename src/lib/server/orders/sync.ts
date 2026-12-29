import { amountToCents, type MpPayment } from "../mercadopago";
import { IS_LIVE } from "../env";
import { log } from "../log";

/** O que a lógica de pagamento precisa do banco (implementado em repo.ts; nos testes, um falso). */
export type PaymentRepo = {
  findForPayment(orderId: string): Promise<{
    id: string;
    status: "pending" | "paid" | "expired" | "cancelled";
    totalCents: number;
    currency: string;
    mpPaymentId: string | null;
    paymentMethod: "pix" | "cartao";
  } | null>;
  /** Troca atômica pending|expired -> paid. Devolve true só para quem fez a troca (idempotência). */
  markPaid(orderId: string, paymentId: string, paidAt: Date, statusDetail: string | null): Promise<boolean>;
  recordPaymentStatus(orderId: string, paymentId: string, status: string, statusDetail: string | null, expire: boolean): Promise<void>;
  /** Troca atômica paid -> cancelled quando o pagamento foi estornado/contestado. true só na primeira vez. */
  markReversed(orderId: string, paymentId: string, status: string): Promise<boolean>;
};

export type SyncOutcome =
  | "pago_agora" // virou paid nesta chamada: dispara o aviso para a dona
  | "ja_pago" // repetido: não faz nada
  | "pendente"
  | "recusado"
  | "ignorado" // sem pedido, referência inválida etc.
  | "divergente" // valor/moeda não bate: NÃO marca pago
  | "estornado"; // estava pago e o dinheiro voltou (estorno/contestação): avisar a dona para NÃO entregar

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Aplica um pagamento BUSCADO NA API do Mercado Pago (nunca o corpo do webhook).
 * Só marca pago se: status approved + pedido existe + valor exato + moeda BRL.
 */
export async function applyPayment(repo: PaymentRepo, payment: MpPayment, requireLive = IS_LIVE): Promise<SyncOutcome> {
  if (requireLive && payment.live_mode !== true) {
    // Pagamento de teste (sandbox) chegando na loja de verdade: nunca vale como pago.
    log.security("pagamento_de_teste_em_producao", { paymentId: payment.id });
    return "ignorado";
  }
  const ref = payment.external_reference ?? "";
  if (!UUID.test(ref)) {
    log.security("pagamento_sem_referencia", { paymentId: payment.id });
    return "ignorado";
  }
  const order = await repo.findForPayment(ref);
  if (!order) {
    log.security("pagamento_pedido_inexistente", { paymentId: payment.id });
    return "ignorado";
  }

  if (payment.currency_id !== "BRL" || amountToCents(payment.transaction_amount) !== order.totalCents) {
    log.security("valor_divergente", {
      orderId: order.id,
      paymentId: payment.id,
      esperadoCents: order.totalCents,
      recebidoCents: amountToCents(payment.transaction_amount),
      moeda: payment.currency_id,
    });
    return "divergente";
  }

  if (order.status === "paid") {
    if (order.mpPaymentId === payment.id && ["refunded", "charged_back", "cancelled"].includes(payment.status)) {
      const changed = await repo.markReversed(order.id, payment.id, payment.status);
      if (changed) log.security("pagamento_estornado", { orderId: order.id, paymentId: payment.id, status: payment.status });
      return changed ? "estornado" : "ja_pago";
    }
    if (order.mpPaymentId && order.mpPaymentId !== payment.id && payment.status === "approved") {
      // Segundo pagamento aprovado para o mesmo pedido: precisa de estorno manual.
      log.security("pagamento_duplicado", { orderId: order.id, paymentId: payment.id, pagoCom: order.mpPaymentId });
    }
    return "ja_pago";
  }

  if (payment.status === "approved") {
    const paidAt = payment.date_approved ? new Date(payment.date_approved) : new Date();
    const changed = await repo.markPaid(order.id, payment.id, isNaN(paidAt.getTime()) ? new Date() : paidAt, payment.status_detail ?? null);
    if (changed) log.info("pedido_pago", { orderId: order.id, paymentId: payment.id });
    return changed ? "pago_agora" : "ja_pago";
  }

  const rejected = ["rejected", "cancelled", "refunded", "charged_back"].includes(payment.status);
  // Pix cancelado/expirado encerra o pedido; cartão recusado deixa tentar de novo.
  const expire = rejected && order.paymentMethod === "pix" && payment.status === "cancelled";
  await repo.recordPaymentStatus(order.id, payment.id, payment.status, payment.status_detail ?? null, expire);
  return rejected ? "recusado" : "pendente";
}
