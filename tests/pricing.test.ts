import { describe, expect, it } from "vitest";
import { orderRequestSchema } from "@/lib/schemas/order-api";
import { buildOrder } from "@/lib/server/orders/build";
import { validOrderBody } from "./helpers";

describe("preço calculado no servidor", () => {
  it("usa o preço do catálogo (R$ 15 x 3 = R$ 45)", () => {
    const parsed = orderRequestSchema.parse(validOrderBody());
    const r = buildOrder(parsed);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.draft.subtotalCents).toBe(4500);
      expect(r.draft.totalCents).toBe(4500);
      expect(r.draft.items[0].unitPriceCents).toBe(1500);
    }
  });

  it("recusa o pedido se o navegador mandar preço no item", () => {
    const body = validOrderBody({
      items: [{ productId: "cookie-nutella", size: "tradicional", quantity: 3, priceCents: 1 }],
    });
    expect(orderRequestSchema.safeParse(body).success).toBe(false);
  });

  it("recusa campo de total/preço extra na raiz", () => {
    expect(orderRequestSchema.safeParse(validOrderBody({ totalCents: 100 })).success).toBe(false);
    expect(orderRequestSchema.safeParse(validOrderBody({ price: 0 })).success).toBe(false);
  });

  it("recusa produto que não existe", () => {
    const parsed = orderRequestSchema.parse(
      validOrderBody({ items: [{ productId: "cookie-inventado", size: "tradicional", quantity: 1 }] }),
    );
    expect(buildOrder(parsed)).toEqual({ ok: false, reason: "produto_invalido" });
  });

  it("recusa quantidade acima do limite e quantidade fracionada/negativa", () => {
    for (const quantity of [51, 0, -1, 1.5]) {
      const body = validOrderBody({ items: [{ productId: "cookie-nutella", size: "tradicional", quantity }] });
      expect(orderRequestSchema.safeParse(body).success).toBe(false);
    }
  });

  it("recusa mais de 50 cookies somados no pedido", () => {
    const body = validOrderBody({
      items: [
        { productId: "cookie-nutella", size: "tradicional", quantity: 30 },
        { productId: "cookie-chocolatudo", size: "tradicional", quantity: 30 },
      ],
    });
    expect(orderRequestSchema.safeParse(body).success).toBe(false);
  });

  it("junta itens repetidos em vez de duplicar", () => {
    const parsed = orderRequestSchema.parse(
      validOrderBody({
        items: [
          { productId: "cookie-nutella", size: "tradicional", quantity: 2 },
          { productId: "cookie-nutella", size: "tradicional", quantity: 3 },
        ],
      }),
    );
    const r = buildOrder(parsed);
    expect(r.ok && r.draft.items).toHaveLength(1);
    expect(r.ok && r.draft.totalCents).toBe(7500);
  });
});

describe("LGPD", () => {
  it("recusa pedido sem aceite dos termos", () => {
    expect(orderRequestSchema.safeParse(validOrderBody({ consent: false })).success).toBe(false);
    const { consent: _c, ...semAceite } = validOrderBody();
    void _c;
    expect(orderRequestSchema.safeParse(semAceite).success).toBe(false);
  });

  it("recusa campos de texto acima do tamanho máximo", () => {
    expect(orderRequestSchema.safeParse(validOrderBody({ notes: "a".repeat(281) })).success).toBe(false);
    const longName = validOrderBody({ customer: { name: "a".repeat(81), phone: "17999998888", email: "a@b.co" } });
    expect(orderRequestSchema.safeParse(longName).success).toBe(false);
  });

  it("recusa entrega fora de Palmeira D'Oeste", () => {
    const body = validOrderBody({
      delivery: {
        method: "entrega",
        address: { cep: "01310-100", street: "Av. Paulista", number: "1000", neighborhood: "Bela Vista", city: "São Paulo", state: "SP" },
      },
    });
    expect(orderRequestSchema.safeParse(body).success).toBe(false);
  });
});
