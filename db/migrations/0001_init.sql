-- Pato Cookie: esquema inicial.
-- Rode UMA vez no banco (Neon: SQL Editor). Ver DEPLOY.md.
-- Guarda o mínimo necessário para entregar o pedido e cumprir a lei fiscal.

CREATE TABLE IF NOT EXISTS orders (
  id                  uuid PRIMARY KEY,
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'paid', 'expired', 'cancelled')),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),

  -- dados pessoais (anonimizados pela rotina de retenção)
  customer_name       text,
  customer_phone      text,
  customer_email      text,
  delivery_method     text NOT NULL CHECK (delivery_method IN ('entrega', 'retirada')),
  address             jsonb,
  notes               text,

  delivery_date       date NOT NULL,
  payment_method      text NOT NULL CHECK (payment_method IN ('pix', 'cartao')),
  subtotal_cents      integer NOT NULL CHECK (subtotal_cents > 0),
  delivery_fee_cents  integer NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
  total_cents         integer NOT NULL CHECK (total_cents > 0 AND total_cents <= 200000),
  currency            text NOT NULL DEFAULT 'BRL' CHECK (currency = 'BRL'),

  -- LGPD: prova do aceite
  terms_version       text NOT NULL,
  terms_accepted_at   timestamptz NOT NULL,
  terms_accepted_ip   text,

  -- pagamento (Mercado Pago)
  mp_payment_id       text UNIQUE,
  payment_status      text,
  payment_status_detail text,
  payment_attempts    integer NOT NULL DEFAULT 0,
  payment_checked_at  timestamptz,
  pix_qr_code         text,
  pix_qr_base64       text,
  pix_ticket_url      text,
  pix_expires_at      timestamptz,
  paid_at             timestamptz,

  -- aviso para a dona
  notified_at         timestamptz,
  notify_attempts     integer NOT NULL DEFAULT 0,
  notify_locked_until timestamptz,
  notify_last_error   text,
  alert_sent_at       timestamptz,

  anonymized_at       timestamptz
);

CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at);
CREATE INDEX IF NOT EXISTS orders_pending_notify_idx ON orders (status, notified_at) WHERE notified_at IS NULL;

CREATE TABLE IF NOT EXISTS order_items (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  order_id         uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       text NOT NULL,
  product_name     text NOT NULL,
  size             text NOT NULL,
  quantity         integer NOT NULL CHECK (quantity BETWEEN 1 AND 50),
  unit_price_cents integer NOT NULL CHECK (unit_price_cents > 0)
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items (order_id);
