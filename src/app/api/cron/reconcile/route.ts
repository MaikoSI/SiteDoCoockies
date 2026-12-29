import type { NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/server/cron";
import { json, methodNotAllowed } from "@/lib/server/http";
import { errMsg, log } from "@/lib/server/log";
import { getPayment } from "@/lib/server/mercadopago";
import { notifyOwner } from "@/lib/server/notify";
import { expireAbandoned, findPendingWithPayment, findUnnotifiedPaid, paymentRepo } from "@/lib/server/orders/repo";
import { applyPayment } from "@/lib/server/orders/sync";

export const maxDuration = 60;

/**
 * Rede de segurança agendada:
 * - reconfere no Mercado Pago pedidos pendentes (caso algum webhook tenha se perdido);
 * - reenvia avisos de pedidos pagos que ainda não chegaram para a dona;
 * - encerra pedidos abandonados há mais de 2 dias.
 */
export async function GET(req: NextRequest) {
  if (!isCronAuthorized(req)) return new Response(null, { status: 401 });
  const summary = { reconferidos: 0, pagos: 0, avisos: 0, expirados: 0 };
  try {
    for (const p of await findPendingWithPayment(5)) {
      try {
        const outcome = await applyPayment(paymentRepo, await getPayment(p.mpPaymentId));
        summary.reconferidos++;
        if (outcome === "pago_agora") summary.pagos++;
      } catch (e) {
        log.warn("cron_reconsulta_falhou", { orderId: p.id, err: errMsg(e) });
      }
    }
    for (const id of await findUnnotifiedPaid()) {
      const r = await notifyOwner(id);
      if (r === "enviado") summary.avisos++;
    }
    summary.expirados = await expireAbandoned(48);
    log.info("cron_reconcile", summary);
    return json({ ok: true, ...summary });
  } catch (e) {
    log.error("cron_reconcile_falhou", { err: errMsg(e) });
    return json({ ok: false }, 500);
  }
}

export const POST = () => methodNotAllowed("GET");
