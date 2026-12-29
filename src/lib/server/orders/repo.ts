import "server-only";
import { and, asc, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import { TERMS_VERSION } from "@/lib/config";
import { db } from "../db/client";
import { orderItems, orders, type OrderItemRow, type OrderRow } from "../db/schema";
import type { OrderDraft } from "./build";
import type { PaymentRepo } from "./sync";

// Todas as consultas usam o construtor do Drizzle (parâmetros), nunca SQL montado com texto do usuário.

export async function insertOrder(id: string, draft: OrderDraft, acceptedIp: string): Promise<void> {
  await db().transaction(async (tx) => {
    await tx.insert(orders).values({
      id,
      status: "pending",
      customerName: draft.customerName,
      customerPhone: draft.customerPhone,
      customerEmail: draft.customerEmail,
      deliveryMethod: draft.deliveryMethod,
      address: draft.address,
      notes: draft.notes,
      deliveryDate: draft.deliveryDate,
      paymentMethod: draft.paymentMethod,
      subtotalCents: draft.subtotalCents,
      deliveryFeeCents: draft.deliveryFeeCents,
      totalCents: draft.totalCents,
      termsVersion: TERMS_VERSION,
      termsAcceptedAt: new Date(),
      termsAcceptedIp: acceptedIp,
    });
    await tx.insert(orderItems).values(draft.items.map((i) => ({ orderId: id, ...i })));
  });
}

export async function getOrder(id: string): Promise<OrderRow | null> {
  const rows = await db().select().from(orders).where(eq(orders.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getOrderWithItems(id: string): Promise<{ order: OrderRow; items: OrderItemRow[] } | null> {
  const order = await getOrder(id);
  if (!order) return null;
  const items = await db().select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id));
  return { order, items };
}

/** Reserva uma tentativa de pagamento (conta tentativas e evita duas cobranças simultâneas). */
export async function startPaymentAttempt(id: string): Promise<number | null> {
  const rows = await db()
    .update(orders)
    .set({ paymentAttempts: sql`${orders.paymentAttempts} + 1`, updatedAt: new Date() })
    .where(and(eq(orders.id, id), eq(orders.status, "pending"), lt(orders.paymentAttempts, 6)))
    .returning({ attempts: orders.paymentAttempts });
  return rows[0]?.attempts ?? null;
}

export async function savePaymentCreated(
  id: string,
  p: {
    paymentId: string;
    status: string;
    statusDetail: string | null;
    pix?: { qrCode: string | null; qrBase64: string | null; ticketUrl: string | null; expiresAt: Date | null };
  },
): Promise<void> {
  await db()
    .update(orders)
    .set({
      mpPaymentId: p.paymentId,
      paymentStatus: p.status,
      paymentStatusDetail: p.statusDetail,
      paymentCheckedAt: new Date(),
      updatedAt: new Date(),
      ...(p.pix
        ? {
            pixQrCode: p.pix.qrCode,
            pixQrBase64: p.pix.qrBase64,
            pixTicketUrl: p.pix.ticketUrl,
            pixExpiresAt: p.pix.expiresAt,
          }
        : {}),
    })
    .where(and(eq(orders.id, id), eq(orders.status, "pending")));
}

export async function touchPaymentCheck(id: string): Promise<void> {
  await db().update(orders).set({ paymentCheckedAt: new Date() }).where(eq(orders.id, id));
}

export const paymentRepo: PaymentRepo = {
  async findForPayment(orderId) {
    const o = await getOrder(orderId);
    if (!o) return null;
    return {
      id: o.id,
      status: o.status,
      totalCents: o.totalCents,
      currency: o.currency,
      mpPaymentId: o.mpPaymentId,
      paymentMethod: o.paymentMethod,
    };
  },
  async markPaid(orderId, paymentId, paidAt, statusDetail) {
    const rows = await db()
      .update(orders)
      .set({
        status: "paid",
        paidAt,
        mpPaymentId: paymentId,
        paymentStatus: "approved",
        paymentStatusDetail: statusDetail,
        paymentCheckedAt: new Date(),
        updatedAt: new Date(),
        // QR do Pix não é mais necessário depois de pago (minimização).
        pixQrCode: null,
        pixQrBase64: null,
        pixTicketUrl: null,
      })
      .where(and(eq(orders.id, orderId), inArray(orders.status, ["pending", "expired"])))
      .returning({ id: orders.id });
    return rows.length === 1;
  },
  async markReversed(orderId, paymentId, status) {
    const rows = await db()
      .update(orders)
      .set({ status: "cancelled", paymentStatus: status, paymentCheckedAt: new Date(), updatedAt: new Date() })
      .where(and(eq(orders.id, orderId), eq(orders.status, "paid"), eq(orders.mpPaymentId, paymentId)))
      .returning({ id: orders.id });
    return rows.length === 1;
  },
  async recordPaymentStatus(orderId, paymentId, status, statusDetail, expire) {
    await db()
      .update(orders)
      .set({
        paymentStatus: status,
        paymentStatusDetail: statusDetail,
        paymentCheckedAt: new Date(),
        updatedAt: new Date(),
        ...(expire ? { status: "expired" as const, pixQrCode: null, pixQrBase64: null, pixTicketUrl: null } : {}),
      })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.status, "pending"),
          or(isNull(orders.mpPaymentId), eq(orders.mpPaymentId, paymentId)),
        ),
      );
  },
};

// ---------------- aviso para a dona ----------------

/**
 * Reserva o envio do aviso por 2 minutos (trava). Só um processo envia por vez,
 * e só se ainda não foi avisado: é isso que impede mensagem duplicada.
 */
export async function claimNotification(orderId: string): Promise<{ order: OrderRow; items: OrderItemRow[] } | null> {
  const rows = await db()
    .update(orders)
    .set({
      notifyAttempts: sql`${orders.notifyAttempts} + 1`,
      notifyLockedUntil: sql`now() + interval '2 minutes'`,
    })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.status, "paid"),
        isNull(orders.notifiedAt),
        or(isNull(orders.notifyLockedUntil), lt(orders.notifyLockedUntil, sql`now()`)),
      ),
    )
    .returning({ id: orders.id });
  if (rows.length === 0) return null;
  return getOrderWithItems(orderId);
}

export async function markNotified(orderId: string): Promise<void> {
  await db()
    .update(orders)
    .set({ notifiedAt: new Date(), notifyLockedUntil: null, notifyLastError: null })
    .where(eq(orders.id, orderId));
}

export async function releaseNotification(orderId: string, error: string): Promise<void> {
  await db()
    .update(orders)
    .set({ notifyLockedUntil: null, notifyLastError: error.slice(0, 300) })
    .where(eq(orders.id, orderId));
}

/** Marca que o e-mail de alerta foi enviado (atômico: só um envia). */
export async function claimAlert(orderId: string): Promise<boolean> {
  const rows = await db()
    .update(orders)
    .set({ alertSentAt: new Date() })
    .where(and(eq(orders.id, orderId), isNull(orders.alertSentAt), isNull(orders.notifiedAt)))
    .returning({ id: orders.id });
  return rows.length === 1;
}

export async function unclaimAlert(orderId: string): Promise<void> {
  await db().update(orders).set({ alertSentAt: null }).where(eq(orders.id, orderId));
}

// ---------------- rotinas agendadas ----------------

export async function findUnnotifiedPaid(limit = 20): Promise<string[]> {
  const rows = await db()
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, "paid"), isNull(orders.notifiedAt)))
    .orderBy(asc(orders.paidAt))
    .limit(limit);
  return rows.map((r) => r.id);
}

/** Pedidos pendentes com pagamento criado, para reconferir no Mercado Pago (caso o webhook se perca). */
export async function findPendingWithPayment(olderThanMinutes: number, limit = 50): Promise<{ id: string; mpPaymentId: string }[]> {
  const rows = await db()
    .select({ id: orders.id, mpPaymentId: orders.mpPaymentId })
    .from(orders)
    .where(
      and(
        eq(orders.status, "pending"),
        isNotNull(orders.mpPaymentId),
        lt(orders.updatedAt, sql`now() - make_interval(mins => ${olderThanMinutes})`),
      ),
    )
    .limit(limit);
  return rows.filter((r): r is { id: string; mpPaymentId: string } => r.mpPaymentId !== null);
}

/** Pedidos pendentes muito antigos (abandonados) viram "expired". */
export async function expireAbandoned(olderThanHours: number): Promise<number> {
  const rows = await db()
    .update(orders)
    .set({ status: "expired", pixQrCode: null, pixQrBase64: null, pixTicketUrl: null, updatedAt: new Date() })
    .where(and(eq(orders.status, "pending"), lt(orders.createdAt, sql`now() - make_interval(hours => ${olderThanHours})`)))
    .returning({ id: orders.id });
  return rows.length;
}

/**
 * LGPD: apaga os dados pessoais de pedidos antigos. Fica só o que a lei fiscal pede
 * (valores, itens, datas, forma de pagamento, ID do pagamento).
 */
export async function anonymizeOlderThan(days: number): Promise<number> {
  const rows = await db()
    .update(orders)
    .set({
      customerName: null,
      customerPhone: null,
      customerEmail: null,
      address: null,
      notes: null,
      termsAcceptedIp: null,
      pixQrCode: null,
      pixQrBase64: null,
      pixTicketUrl: null,
      notifyLastError: null,
      anonymizedAt: new Date(),
    })
    .where(and(isNull(orders.anonymizedAt), lt(orders.createdAt, sql`now() - make_interval(days => ${days})`)))
    .returning({ id: orders.id });
  return rows.length;
}
