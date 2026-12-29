/**
 * Chaves PÚBLICAS (feitas para ficar no navegador). Nenhum segredo aqui.
 * - Public Key do Mercado Pago: só gera token de cartão, não movimenta dinheiro.
 * - Site Key do Turnstile: só desenha o desafio anti-robô.
 */
export const MP_PUBLIC_KEY = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY ?? "";

// Fora de produção, usa a chave de teste oficial da Cloudflare (sempre aprova).
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";
