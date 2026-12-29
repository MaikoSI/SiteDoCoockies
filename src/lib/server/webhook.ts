import "server-only";
import { log } from "./log";
import { getPayment, verifyWebhookSignature, type MpPayment } from "./mercadopago";
import { applyPayment, type PaymentRepo, type SyncOutcome } from "./orders/sync";

export type WebhookInput = {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  type: string | null;
  ip: string;
};

export type WebhookDeps = {
  secret: string;
  repo: PaymentRepo;
  fetchPayment: (id: string) => Promise<MpPayment>;
  onPaid: (orderId: string) => void;
  onReversed?: (orderId: string, status: string) => void;
  nowMs?: number;
};

export type WebhookResult = { status: 200 | 401 | 400; outcome?: SyncOutcome | "ignorado_tipo" };

/**
 * Processa um aviso do Mercado Pago:
 * 1. confere a assinatura (e recusa aviso antigo);
 * 2. ignora o corpo: busca o pagamento na API pelo ID;
 * 3. aplica com as checagens de valor/moeda/referência e a troca atômica para "paid".
 */
export async function handleMercadoPagoWebhook(input: WebhookInput, deps: WebhookDeps): Promise<WebhookResult> {
  const sig = verifyWebhookSignature({
    xSignature: input.xSignature,
    xRequestId: input.xRequestId,
    dataId: input.dataId,
    secret: deps.secret,
    nowMs: deps.nowMs,
  });
  if (!sig.ok) {
    log.security("webhook_assinatura_invalida", { motivo: sig.reason, ip: input.ip });
    return { status: 401 };
  }
  if (input.type !== "payment") return { status: 200, outcome: "ignorado_tipo" };
  if (!input.dataId || !/^\d{1,20}$/.test(input.dataId)) return { status: 400 };

  const payment = await deps.fetchPayment(input.dataId);
  const outcome = await applyPayment(deps.repo, payment);
  if (outcome === "pago_agora" && payment.external_reference) deps.onPaid(payment.external_reference);
  if (outcome === "estornado" && payment.external_reference) deps.onReversed?.(payment.external_reference, payment.status);
  return { status: 200, outcome };
}

export { getPayment };
