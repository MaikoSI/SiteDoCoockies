import { bigint, date, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

// Espelho de db/migrations/0001_init.sql (a migração em SQL é a fonte da verdade).

export type StoredAddress = {
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  reference: string;
};

export const orders = pgTable("orders", {
  id: uuid("id").primaryKey(),
  status: text("status", { enum: ["pending", "paid", "expired", "cancelled"] }).notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),

  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  customerEmail: text("customer_email"),
  deliveryMethod: text("delivery_method", { enum: ["entrega", "retirada"] }).notNull(),
  address: jsonb("address").$type<StoredAddress | null>(),
  notes: text("notes"),

  deliveryDate: date("delivery_date").notNull(),
  paymentMethod: text("payment_method", { enum: ["pix", "cartao"] }).notNull(),
  subtotalCents: integer("subtotal_cents").notNull(),
  deliveryFeeCents: integer("delivery_fee_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  currency: text("currency").notNull().default("BRL"),

  termsVersion: text("terms_version").notNull(),
  termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }).notNull(),
  termsAcceptedIp: text("terms_accepted_ip"),

  mpPaymentId: text("mp_payment_id").unique(),
  paymentStatus: text("payment_status"),
  paymentStatusDetail: text("payment_status_detail"),
  paymentAttempts: integer("payment_attempts").notNull().default(0),
  paymentCheckedAt: timestamp("payment_checked_at", { withTimezone: true }),
  pixQrCode: text("pix_qr_code"),
  pixQrBase64: text("pix_qr_base64"),
  pixTicketUrl: text("pix_ticket_url"),
  pixExpiresAt: timestamp("pix_expires_at", { withTimezone: true }),
  paidAt: timestamp("paid_at", { withTimezone: true }),

  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  notifyAttempts: integer("notify_attempts").notNull().default(0),
  notifyLockedUntil: timestamp("notify_locked_until", { withTimezone: true }),
  notifyLastError: text("notify_last_error"),
  alertSentAt: timestamp("alert_sent_at", { withTimezone: true }),

  anonymizedAt: timestamp("anonymized_at", { withTimezone: true }),
});

export const orderItems = pgTable("order_items", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id").notNull(),
  productName: text("product_name").notNull(),
  size: text("size").notNull(),
  quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
});

export type OrderRow = typeof orders.$inferSelect;
export type OrderItemRow = typeof orderItems.$inferSelect;
