import "server-only";
import { orderCode } from "@/lib/config";
import { errMsg, log } from "../log";
import { claimAlert, claimNotification, getOrderWithItems, markNotified, releaseNotification, unclaimAlert } from "../orders/repo";
import { sendOwnerAlertEmail } from "./email";
import { buildPlainText, buildTemplateParams } from "./message";
import { sendOwnerTemplate, WhatsAppError } from "./whatsapp";

const DELAYS_MS = [0, 1500, 5000];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Avisa a dona de um pedido PAGO. Seguro de chamar várias vezes:
 * a trava no banco garante uma mensagem só por pedido.
 * Tenta o WhatsApp até 3 vezes (com espera crescente). Se não der, manda e-mail de alerta.
 */
export async function notifyOwner(orderId: string): Promise<"enviado" | "ja_enviado" | "alerta_email" | "falhou"> {
  let lastError = "";
  for (let i = 0; i < DELAYS_MS.length; i++) {
    if (DELAYS_MS[i]) await sleep(DELAYS_MS[i]);
    const claimed = await claimNotification(orderId);
    if (!claimed) return "ja_enviado"; // já avisado, ou outro processo está enviando agora
    const params = buildTemplateParams(claimed.order, claimed.items);
    try {
      await sendOwnerTemplate(params);
      await markNotified(orderId);
      log.info("dona_avisada", { orderId, tentativa: claimed.order.notifyAttempts });
      return "enviado";
    } catch (e) {
      lastError = errMsg(e);
      await releaseNotification(orderId, lastError);
      log.warn("whatsapp_falhou", { orderId, tentativa: i + 1, err: lastError });
      if (e instanceof WhatsAppError && !e.retryable) break;
    }
  }

  // WhatsApp falhou de vez: e-mail para a dona nunca perder a venda.
  if (await claimAlert(orderId)) {
    const r = await getOrderWithItems(orderId);
    const data = r ? buildPlainText(buildTemplateParams(r.order, r.items)) : `Pedido ${orderCode(orderId)}`;
    try {
      await sendOwnerAlertEmail(
        `[Pato Cookie] Pedido ${orderCode(orderId)} PAGO (WhatsApp falhou)`,
        `O aviso pelo WhatsApp não foi entregue (${lastError}).\n\n${data}\n\nO sistema vai continuar tentando o WhatsApp.`,
      );
      log.warn("alerta_email_enviado", { orderId });
      return "alerta_email";
    } catch (e) {
      await unclaimAlert(orderId);
      log.error("alerta_email_falhou", { orderId, err: errMsg(e) });
    }
  }
  return "falhou";
}

/**
 * Pagamento que já estava aprovado foi estornado/contestado: avisa a dona por e-mail
 * para NÃO entregar (ou cobrar de outro jeito). Chamado só uma vez (troca atômica paid -> cancelled).
 */
export async function alertReversal(orderId: string, status: string): Promise<void> {
  const r = await getOrderWithItems(orderId);
  const data = r ? buildPlainText(buildTemplateParams(r.order, r.items)) : `Pedido ${orderCode(orderId)}`;
  const motivo = status === "charged_back" ? "contestação no cartão (chargeback)" : status === "refunded" ? "estorno" : "cancelamento";
  try {
    await sendOwnerAlertEmail(
      `[Pato Cookie] ATENÇÃO: pedido ${orderCode(orderId)} teve ${motivo}`,
      `O pagamento deste pedido foi revertido (${motivo}) no Mercado Pago. O dinheiro NÃO está mais com a loja.\n` +
        `Se ainda não entregou, não entregue sem falar com o cliente.\n\n${data.replace("PAGO", "")}`,
    );
  } catch (e) {
    log.error("alerta_estorno_falhou", { orderId, err: errMsg(e) });
  }
}
