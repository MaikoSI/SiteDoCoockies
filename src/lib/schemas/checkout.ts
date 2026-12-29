import { z } from "zod";
import { NOTES_MAX_CHARS, STORE } from "@/lib/config";
import { normalizeCity } from "@/lib/format";
import { addressSchema } from "./address";
import { cartSchema } from "./cart";

/** "AAAA-MM-DD" de hoje no fuso de São Paulo. */
export function todayInSaoPaulo(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Primeira data de entrega possível: amanhã (24h de antecedência). */
export function minDeliveryDate(now: Date = new Date()): string {
  const [y, m, d] = todayInSaoPaulo(now).split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return next.toISOString().slice(0, 10);
}

/** Até quantos dias à frente aceitamos encomenda. */
export const MAX_DAYS_AHEAD = 30;

export function maxDeliveryDate(now: Date = new Date()): string {
  const [y, m, d] = todayInSaoPaulo(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + MAX_DAYS_AHEAD)).toISOString().slice(0, 10);
}

const customerSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(2, { error: "Informe seu nome." })
    .max(80, { error: "Use no máximo 80 caracteres." }),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(
      z
        .string()
        .regex(/^[1-9]{2}9?\d{8}$/, { error: "WhatsApp com DDD, ex.: (17) 99999-9999." }),
    ),
  email: z
    .email({ error: "E-mail inválido, confere se digitou certinho." })
    .max(120, { error: "Use no máximo 120 caracteres." }),
});

const deliverySchema = z.discriminatedUnion("method", [
  z.strictObject({
    method: z.literal("entrega"),
    address: addressSchema.refine(
      (a) => normalizeCity(a.city) === normalizeCity(STORE.cityForCepCheck),
      { error: `Por enquanto a gente só entrega em ${STORE.city}.`, path: ["city"] },
    ),
  }),
  z.strictObject({ method: z.literal("retirada") }),
]);

export const checkoutSchema = z.strictObject({
  customer: customerSchema,
  delivery: deliverySchema,
  deliveryDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Escolha a data." })
    .refine((d) => d >= minDeliveryDate(), {
      error: "A gente precisa de 24h: escolha a partir de amanhã.",
    })
    .refine((d) => d <= maxDeliveryDate(), {
      error: `Dá pra encomendar com até ${MAX_DAYS_AHEAD} dias de antecedência.`,
    }),
  notes: z
    .string()
    .trim()
    .max(NOTES_MAX_CHARS, { error: `Use no máximo ${NOTES_MAX_CHARS} caracteres.` })
    .optional()
    .default(""),
  payment: z.enum(["pix", "cartao"], { error: "Escolha Pix ou cartão." }),
  consent: z.literal(true, {
    error: "Para continuar, aceite os Termos de Uso e a Política de Privacidade.",
  }),
  items: cartSchema,
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;
