import { describe, expect, it, vi } from "vitest";
import { verifyWebhookSignature, type MpPayment } from "@/lib/server/mercadopago";
import { applyPayment, type PaymentRepo } from "@/lib/server/orders/sync";
import { handleMercadoPagoWebhook } from "@/lib/server/webhook";
import { SECRET, sign } from "./helpers";

const ORDER_ID = "6f1c2a9e-1b2c-4d3e-8f90-123456789abc";
const NOW = 1_800_000_000_000;
const TS = NOW / 1000;

function fakeRepo(totalCents = 4500) {
  const order = {
    id: ORDER_ID,
    status: "pending" as "pending" | "paid" | "expired" | "cancelled",
    totalCents,
    currency: "BRL",
    mpPaymentId: "123" as string | null,
    paymentMethod: "pix" as const,
  };
  const repo: PaymentRepo & { order: typeof order; paidCalls: number } = {
    order,
    paidCalls: 0,
    async findForPayment(id) {
      return id === order.id ? { ...order } : null;
    },
    async markPaid(id, paymentId) {
      // simula o UPDATE ... WHERE status IN ('pending','expired')
      if (order.status !== "pending" && order.status !== "expired") return false;
      order.status = "paid";
      order.mpPaymentId = paymentId;
      repo.paidCalls++;
      return true;
    },
    async recordPaymentStatus() {},
    async markReversed(id, paymentId) {
      if (order.status !== "paid" || order.mpPaymentId !== paymentId) return false;
      order.status = "cancelled";
      return true;
    },
  };
  return repo;
}

function payment(p: Partial<MpPayment> = {}): MpPayment {
  return {
    id: "123",
    status: "approved",
    status_detail: "accredited",
    transaction_amount: 45,
    currency_id: "BRL",
    external_reference: ORDER_ID,
    date_approved: "2026-12-29T15:00:00.000-03:00",
    ...p,
  } as MpPayment;
}

function input(over: Partial<Parameters<typeof handleMercadoPagoWebhook>[0]> = {}) {
  return {
    xSignature: sign("123", "req-1", TS),
    xRequestId: "req-1",
    dataId: "123",
    type: "payment",
    ip: "1.2.*.*",
    ...over,
  };
}

function deps(repo: PaymentRepo, pay: MpPayment) {
  const onPaid = vi.fn();
  const fetchPayment = vi.fn(async () => pay);
  const onReversed = vi.fn();
  return { d: { secret: SECRET, repo, fetchPayment, onPaid, onReversed, nowMs: NOW }, onPaid, onReversed, fetchPayment };
}

describe("assinatura do webhook", () => {
  it("aceita assinatura válida", () => {
    const r = verifyWebhookSignature({ xSignature: sign("123", "req-1", TS), xRequestId: "req-1", dataId: "123", secret: SECRET, nowMs: NOW });
    expect(r.ok).toBe(true);
  });
  it("recusa assinatura com segredo errado", () => {
    const r = verifyWebhookSignature({ xSignature: sign("123", "req-1", TS, "outro"), xRequestId: "req-1", dataId: "123", secret: SECRET, nowMs: NOW });
    expect(r).toEqual({ ok: false, reason: "assinatura" });
  });
  it("recusa se trocarem o ID do pagamento", () => {
    const r = verifyWebhookSignature({ xSignature: sign("123", "req-1", TS), xRequestId: "req-1", dataId: "999", secret: SECRET, nowMs: NOW });
    expect(r.ok).toBe(false);
  });
  it("recusa aviso antigo (replay)", () => {
    const old = TS - 10 * 60;
    const r = verifyWebhookSignature({ xSignature: sign("123", "req-1", old), xRequestId: "req-1", dataId: "123", secret: SECRET, nowMs: NOW });
    expect(r).toEqual({ ok: false, reason: "expirada" });
  });
  it("recusa cabeçalho ausente ou malformado", () => {
    expect(verifyWebhookSignature({ xSignature: null, xRequestId: "x", dataId: "1", secret: SECRET }).ok).toBe(false);
    expect(verifyWebhookSignature({ xSignature: "lixo", xRequestId: "x", dataId: "1", secret: SECRET }).ok).toBe(false);
  });
  it("usa data.id alfanumérico em minúsculas, como manda a doc", () => {
    const r = verifyWebhookSignature({ xSignature: sign("ABC123", "r", TS), xRequestId: "r", dataId: "ABC123", secret: SECRET, nowMs: NOW });
    expect(r.ok).toBe(true);
  });
});

describe("webhook do Mercado Pago", () => {
  it("assinatura válida + aprovado + valor certo: marca pago e avisa UMA vez", async () => {
    const repo = fakeRepo();
    const { d, onPaid } = deps(repo, payment());
    const r = await handleMercadoPagoWebhook(input(), d);
    expect(r).toEqual({ status: 200, outcome: "pago_agora" });
    expect(repo.order.status).toBe("paid");
    expect(onPaid).toHaveBeenCalledTimes(1);
  });

  it("aviso repetido não gera segunda mensagem", async () => {
    const repo = fakeRepo();
    const { d, onPaid } = deps(repo, payment());
    await handleMercadoPagoWebhook(input(), d);
    const again = await handleMercadoPagoWebhook(input({ xSignature: sign("123", "req-2", TS), xRequestId: "req-2" }), d);
    expect(again.outcome).toBe("ja_pago");
    expect(onPaid).toHaveBeenCalledTimes(1);
    expect(repo.paidCalls).toBe(1);
  });

  it("assinatura inválida: 401 e nem consulta o Mercado Pago", async () => {
    const repo = fakeRepo();
    const { d, fetchPayment, onPaid } = deps(repo, payment());
    const r = await handleMercadoPagoWebhook(input({ xSignature: sign("123", "req-1", TS, "errado") }), d);
    expect(r.status).toBe(401);
    expect(fetchPayment).not.toHaveBeenCalled();
    expect(onPaid).not.toHaveBeenCalled();
    expect(repo.order.status).toBe("pending");
  });

  it("valor divergente: NÃO marca pago", async () => {
    const repo = fakeRepo(4500);
    const { d, onPaid } = deps(repo, payment({ transaction_amount: 0.01 }));
    const r = await handleMercadoPagoWebhook(input(), d);
    expect(r.outcome).toBe("divergente");
    expect(repo.order.status).toBe("pending");
    expect(onPaid).not.toHaveBeenCalled();
  });

  it("moeda diferente de BRL: NÃO marca pago", async () => {
    const repo = fakeRepo();
    const { d } = deps(repo, payment({ currency_id: "USD" }));
    expect((await handleMercadoPagoWebhook(input(), d)).outcome).toBe("divergente");
    expect(repo.order.status).toBe("pending");
  });

  it("pagamento recusado: não marca pago nem avisa", async () => {
    const repo = fakeRepo();
    const { d, onPaid } = deps(repo, payment({ status: "rejected", status_detail: "cc_rejected_other_reason" }));
    const r = await handleMercadoPagoWebhook(input(), d);
    expect(r.outcome).toBe("recusado");
    expect(repo.order.status).toBe("pending");
    expect(onPaid).not.toHaveBeenCalled();
  });

  it("pagamento de outro pedido (referência desconhecida) é ignorado", async () => {
    const repo = fakeRepo();
    const { d, onPaid } = deps(repo, payment({ external_reference: "00000000-0000-4000-8000-000000000000" }));
    expect((await handleMercadoPagoWebhook(input(), d)).outcome).toBe("ignorado");
    expect(onPaid).not.toHaveBeenCalled();
  });

  it("confia na API, não no corpo: o status vem de fetchPayment", async () => {
    const repo = fakeRepo();
    const { d, fetchPayment } = deps(repo, payment({ status: "pending" }));
    const r = await handleMercadoPagoWebhook(input(), d);
    expect(fetchPayment).toHaveBeenCalledWith("123");
    expect(r.outcome).toBe("pendente");
  });

  it("tipos de aviso que não são pagamento são ignorados", async () => {
    const repo = fakeRepo();
    const { d, fetchPayment } = deps(repo, payment());
    expect((await handleMercadoPagoWebhook(input({ type: "merchant_order" }), d)).outcome).toBe("ignorado_tipo");
    expect(fetchPayment).not.toHaveBeenCalled();
  });

  it("estorno depois de pago: cancela o pedido e alerta a dona UMA vez", async () => {
    const repo = fakeRepo();
    const ok = deps(repo, payment());
    await handleMercadoPagoWebhook(input(), ok.d);
    const back = deps(repo, payment({ status: "refunded" }));
    const r1 = await handleMercadoPagoWebhook(input({ xSignature: sign("123", "req-3", TS), xRequestId: "req-3" }), back.d);
    const r2 = await handleMercadoPagoWebhook(input({ xSignature: sign("123", "req-4", TS), xRequestId: "req-4" }), back.d);
    expect(r1.outcome).toBe("estornado");
    expect(r2.outcome).not.toBe("estornado");
    expect(repo.order.status).toBe("cancelled");
    expect(back.onReversed).toHaveBeenCalledTimes(1);
  });
});

describe("produção de verdade", () => {
  it("recusa pagamento de teste (live_mode=false) na loja real", async () => {
    const repo = fakeRepo();
    expect(await applyPayment(repo, payment({ live_mode: false }), true)).toBe("ignorado");
    expect(repo.order.status).toBe("pending");
    expect(await applyPayment(repo, payment({ live_mode: true }), true)).toBe("pago_agora");
  });
});
