import { z } from "zod";
import { checkoutSchema } from "./checkout";

/**
 * Corpo de POST /api/orders. Estrito: qualquer campo a mais (ex.: "price") faz o pedido ser recusado.
 * Preço NUNCA vem do cliente.
 */
export const orderRequestSchema = z.strictObject({
  ...checkoutSchema.shape,
  turnstileToken: z.string().min(1, { error: "Confirme que você não é um robô." }).max(2048),
});
export type OrderRequest = z.input<typeof orderRequestSchema>;

/** Corpo de POST /api/orders/{id}/pay. Para cartão, só o token gerado pelo Mercado Pago. */
export const payRequestSchema = z.discriminatedUnion("method", [
  z.strictObject({ method: z.literal("pix") }),
  z.strictObject({
    method: z.literal("cartao"),
    token: z.string().regex(/^[A-Za-z0-9-]{16,100}$/),
    paymentMethodId: z.string().regex(/^[a-z_]{2,30}$/),
    issuerId: z.string().regex(/^\d{1,12}$/).optional(),
    installments: z.literal(1),
    payer: z.strictObject({
      email: z.email().max(120),
      identification: z.strictObject({
        type: z.enum(["CPF", "CNPJ"]),
        number: z.string().regex(/^\d{11,14}$/),
      }),
    }),
  }),
]);
export type PayRequest = z.infer<typeof payRequestSchema>;

export const orderIdSchema = z.uuid();

/** O que a API devolve sobre um pedido (sem nenhum dado pessoal). */
export type OrderView =
  | { status: "confirmado"; code: string; totalCents: number }
  | {
      status: "aguardando-pix";
      code: string;
      totalCents: number;
      pix: { qrCode: string; qrBase64: string; expiresAt: string | null };
    }
  | { status: "recusado"; code: string; totalCents: number; method: "pix" | "cartao" }
  | { status: "processando"; code: string; totalCents: number; method: "pix" | "cartao" }
  | { status: "expirado"; code: string; totalCents: number };
