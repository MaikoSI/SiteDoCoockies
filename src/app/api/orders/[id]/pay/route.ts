import { createHash } from "node:crypto";
import { after, type NextRequest } from "next/server";
import { orderCode, PIX_EXPIRES_MINUTES } from "@/lib/config";
import { orderIdSchema, payRequestSchema } from "@/lib/schemas/order-api";
import { env } from "@/lib/server/env";
import { BodyError, bodyErrorResponse, clientIp, fail, GENERIC_ERROR, json, methodNotAllowed, readJson, sameOrigin } from "@/lib/server/http";
import { errMsg, log, maskIp } from "@/lib/server/log";
import { createCardPayment, createPixPayment, MpError } from "@/lib/server/mercadopago";
import { notifyOwner } from "@/lib/server/notify";
import { getOrder, paymentRepo, savePaymentCreated, startPaymentAttempt } from "@/lib/server/orders/repo";
import { applyPayment } from "@/lib/server/orders/sync";
import { toView } from "@/lib/server/orders/view";
import { allow } from "@/lib/server/ratelimit";

/** Cria a cobrança no Mercado Pago com o valor DO BANCO (calculado no servidor). */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/orders/[id]/pay">) {
  try {
    env();
  } catch (e) {
    log.error("config_invalida", { err: errMsg(e) });
    return fail(503, GENERIC_ERROR);
  }
  if (!sameOrigin(req)) return fail(403, "Origem não permitida.");
  const ip = clientIp(req);

  try {
    if (!(await allow("pay", ip))) {
      log.security("rate_limit", { rota: "pay", ip: maskIp(ip) });
      return fail(429, "Muitas tentativas seguidas. Espera uns minutinhos.");
    }
    const idParsed = orderIdSchema.safeParse((await ctx.params).id);
    if (!idParsed.success) return fail(404, "Pedido não encontrado.");
    const id = idParsed.data;

    let body: unknown;
    try {
      body = await readJson(req, 8 * 1024);
    } catch (e) {
      if (e instanceof BodyError) return bodyErrorResponse(e);
      throw e;
    }
    const parsed = payRequestSchema.safeParse(body);
    if (!parsed.success) return fail(400, "Dados de pagamento inválidos.");
    const pay = parsed.data;

    const order = await getOrder(id);
    if (!order) return fail(404, "Pedido não encontrado.");
    if (order.status !== "pending") return json({ ok: true, view: toView(order) });
    if (order.paymentMethod !== pay.method) return fail(409, "A forma de pagamento não bate com o pedido.");

    // Pix já gerado e ainda válido: devolve o mesmo, sem criar outra cobrança.
    if (pay.method === "pix" && order.pixQrCode && order.pixExpiresAt && order.pixExpiresAt > new Date()) {
      return json({ ok: true, view: toView(order) });
    }

    const attempt = await startPaymentAttempt(id);
    if (attempt === null) return fail(429, "Limite de tentativas para este pedido. Faz um pedido novo.");

    const description = `Pato Cookie ${orderCode(id)}`;
    if (pay.method === "pix") {
      const expiresAt = new Date(Date.now() + PIX_EXPIRES_MINUTES * 60_000);
      const p = await createPixPayment({
        orderId: id,
        totalCents: order.totalCents,
        description,
        // Mesma chave dentro da janela de validade do Pix: dois cliques simultâneos geram UM Pix só
        // (o Mercado Pago devolve a mesma cobrança para a mesma chave).
        idempotencyKey: `${id}:pix:${Math.floor(Date.now() / (PIX_EXPIRES_MINUTES * 60_000))}`,
        payerEmail: order.customerEmail ?? "",
        expiresAt,
      });
      const td = p.point_of_interaction?.transaction_data;
      await savePaymentCreated(id, {
        paymentId: p.id,
        status: p.status,
        statusDetail: p.status_detail ?? null,
        pix: { qrCode: td?.qr_code ?? null, qrBase64: td?.qr_code_base64 ?? null, ticketUrl: td?.ticket_url ?? null, expiresAt },
      });
    } else {
      // Chave de idempotência ligada ao token: reenviar o mesmo token nunca cobra duas vezes.
      const tokenHash = createHash("sha256").update(pay.token).digest("hex").slice(0, 24);
      const p = await createCardPayment({
        orderId: id,
        totalCents: order.totalCents,
        description,
        idempotencyKey: `${id}:card:${tokenHash}`,
        token: pay.token,
        paymentMethodId: pay.paymentMethodId,
        issuerId: pay.issuerId,
        payer: pay.payer,
      });
      await savePaymentCreated(id, { paymentId: p.id, status: p.status, statusDetail: p.status_detail ?? null });
      // Resposta veio direto da API do Mercado Pago (servidor a servidor): aplica com as mesmas checagens.
      const outcome = await applyPayment(paymentRepo, p);
      if (outcome === "pago_agora") after(() => notifyOwner(id));
    }

    const fresh = await getOrder(id);
    return json({ ok: true, view: fresh ? toView(fresh) : null });
  } catch (e) {
    // 400/402/422: dado do cartão/pagador recusado. 401/403 = problema NOSSO (token): cai no erro genérico.
    if (e instanceof MpError && [400, 402, 422].includes(e.status)) {
      log.warn("mp_recusou_requisicao", { status: e.status });
      return fail(400, "Não deu pra processar esse pagamento. Confere os dados do cartão ou tenta Pix.");
    }
    log.error("pagar_falhou", { err: errMsg(e) });
    return fail(502, GENERIC_ERROR);
  }
}

export const GET = () => methodNotAllowed("POST");
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
export const OPTIONS = GET;
