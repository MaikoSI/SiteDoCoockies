import { z } from "zod";

const trimmed = (max: number, required: string) =>
  z
    .string()
    .trim()
    .min(1, { error: required })
    .max(max, { error: `Use no máximo ${max} caracteres.` });

const optionalTrimmed = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Use no máximo ${max} caracteres.` })
    .optional()
    .default("");

export const addressSchema = z.strictObject({
  cep: z
    .string()
    .trim()
    .regex(/^\d{5}-?\d{3}$/, { error: "CEP precisa ter 8 números, ex.: 15724-012." }),
  street: trimmed(120, "Informe a rua."),
  number: trimmed(10, "Informe o número (ou S/N)."),
  complement: optionalTrimmed(60),
  neighborhood: trimmed(80, "Informe o bairro."),
  city: trimmed(80, "Informe a cidade."),
  state: z
    .string()
    .trim()
    .regex(/^[A-Za-z]{2}$/, { error: "UF com 2 letras, ex.: SP." })
    .transform((v) => v.toUpperCase()),
  reference: optionalTrimmed(120),
});

export type Address = z.infer<typeof addressSchema>;
