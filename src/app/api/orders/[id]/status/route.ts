import { after, type NextRequest } from "next/server";
import { orderIdSchema } from "@/lib/schemas/order-api";
import { env } from "@/lib/server/env";
import { clientIp, fail, GENERIC_ERROR, json, methodNotAllowed } from "@/lib/server/http";
import { errMsg, log, maskIp } from "@/lib/server/log";
import { getPayment } from "@/lib/server/mercadopago";
import { notifyOwner } from "@/lib/server/notify";
import { getOrder, paymentRepo, touchPaymentCheck } from "@/lib/server/orders/repo";
import { applyPayment } from "@/lib/server/orders/sync";
import { toView } from "@/lib/server/orders/view";
import { allow } from "@/lib/server/ratelimit";

const RECHECK_AFTER_MS = 10_000;

/**
 * Status do pedido para a tela do cliente. Nunca confia em parâmetro de URL:
 * lê do banco e, se ainda estiver pendente, reconfere direto no Mercado Pago.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/orders/[id]/status">) {
  try {
    env();
  } catch (e) {
    log.error("config_invalida", { err: errMsg(e) });
    return fail(503, GENERIC_ERROR);
  }
  const ip = clientIp(req);
  try {
    if (!(await allow("status", ip))) {
      log.security("rate_limit", { rota: "status", ip: maskIp(ip) });
      return fail(429, "Calma, já já atualiza.");
    }
    const idParsed = orderIdSchema.safeParse((await ctx.params).id);
    if (!idParsed.success) return fail(404, "Pedido não encontrado.");
    let order = await getOrder(idParsed.data);
    if (!order) return fail(404, "Pedido não encontrado.");

    const stale = !order.paymentCheckedAt || Date.now() - order.paymentCheckedAt.getTime() > RECHECK_AFTER_MS;
    if (order.status === "pending" && order.mpPaymentId && stale) {
      await touchPaymentCheck(order.id);
      try {
        const outcome = await applyPayment(paymentRepo, await getPayment(order.mpPaymentId));
        if (outcome === "pago_agora") {
          const id = order.id;
          after(() => notifyOwner(id));
        }
        order = (await getOrder(order.id)) ?? order;
      } catch (e) {
        log.warn("reconsulta_mp_falhou", { err: errMsg(e) });
      }
    }
    return json({ ok: true, view: toView(order) });
  } catch (e) {
    log.error("status_falhou", { err: errMsg(e) });
    return fail(500, GENERIC_ERROR);
  }
}

export const POST = () => methodNotAllowed("GET");
export const PUT = POST;
export const PATCH = POST;
export const DELETE = POST;
export const OPTIONS = POST;
