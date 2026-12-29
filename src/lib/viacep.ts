import { z } from "zod";
import { onlyDigits } from "@/lib/format";

const viaCepResponse = z.union([
  z.object({ erro: z.union([z.literal(true), z.literal("true")]) }),
  z.object({
    cep: z.string().max(10),
    logradouro: z.string().max(200).default(""),
    bairro: z.string().max(120).default(""),
    localidade: z.string().max(120),
    uf: z.string().max(2),
  }),
]);

export type CepResult =
  | { ok: true; street: string; neighborhood: string; city: string; state: string }
  | { ok: false; reason: "invalido" | "nao-encontrado" | "falha" };

/** Busca endereço no ViaCEP (serviço público, sem chave). Resposta validada com Zod. */
export async function lookupCep(cep: string, signal?: AbortSignal): Promise<CepResult> {
  const digits = onlyDigits(cep);
  if (digits.length !== 8) return { ok: false, reason: "invalido" };
  try {
    const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal });
    if (!res.ok) return { ok: false, reason: res.status === 400 ? "invalido" : "falha" };
    const parsed = viaCepResponse.safeParse(await res.json());
    if (!parsed.success) return { ok: false, reason: "falha" };
    if ("erro" in parsed.data) return { ok: false, reason: "nao-encontrado" };
    const d = parsed.data;
    return { ok: true, street: d.logradouro, neighborhood: d.bairro, city: d.localidade, state: d.uf };
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return { ok: false, reason: "falha" };
  }
}
