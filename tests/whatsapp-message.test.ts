import { describe, expect, it } from "vitest";
import { buildTemplateParams, TEMPLATE_PARAMS } from "@/lib/server/notify/message";
import { sanitizeTemplateParam } from "@/lib/server/sanitize";

describe("limpeza do texto para o WhatsApp", () => {
  it("remove quebra de linha, tab, espaço repetido e marcação", () => {
    expect(sanitizeTemplateParam("Oi\n\ntudo\tbem?   *negrito* {{1}}")).toBe("Oi tudo bem? negrito 1");
  });
  it("remove caracteres invisíveis/de direção de texto", () => {
    expect(sanitizeTemplateParam("a\u202Eb\u200Bc")).toBe("a b c");
  });
  it("corta no tamanho máximo e nunca devolve vazio", () => {
    expect(sanitizeTemplateParam("x".repeat(500), 50)).toHaveLength(50);
    expect(sanitizeTemplateParam("   ")).toBe("-");
    expect(sanitizeTemplateParam(null)).toBe("-");
  });
});

describe("mensagem para a dona", () => {
  const order = {
    id: "6f1c2a9e-1b2c-4d3e-8f90-123456789abc",
    customerName: "Maria\nTentando quebrar",
    customerPhone: "17999998888",
    deliveryMethod: "entrega" as const,
    address: {
      cep: "15724-012",
      street: "Rua 5",
      number: "123",
      complement: "",
      neighborhood: "Centro",
      city: "Palmeira D'Oeste",
      state: "SP",
      reference: "portão verde",
    },
    deliveryDate: "2026-12-30",
    notes: "É presente!\nCapricha",
    paymentMethod: "pix" as const,
    totalCents: 4500,
    paidAt: new Date("2026-12-29T18:05:00Z"),
  };
  const items = [{ productName: "Nutella", size: "tradicional", quantity: 3, unitPriceCents: 1500 }];

  it("tem todas as variáveis do template, sem quebras de linha", () => {
    const p = buildTemplateParams(order, items);
    for (const k of TEMPLATE_PARAMS) {
      expect(p[k]).toBeTruthy();
      expect(p[k]).not.toMatch(/[\n\t]/);
    }
    expect(p.pedido).toBe("PC-6F1C2A9E");
    expect(p.telefone).toBe("(17) 99999-8888");
    expect(p.itens).toBe("3x Nutella (Tradicional) R$ 45,00");
    expect(p.total).toBe("R$ 45,00");
    expect(p.pagamento).toBe("Pix");
    expect(p.entrega).toContain("Rua 5, 123, Centro, Palmeira D'Oeste/SP");
    expect(p.pago_em).toBe("29/12/2026 15:05");
  });

  it("retirada aparece como 'Retirada no local'", () => {
    const p = buildTemplateParams({ ...order, deliveryMethod: "retirada", address: null }, items);
    expect(p.entrega).toBe("Retirada no local, dia 30/12/2026");
  });
});
