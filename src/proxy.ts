import { NextResponse, type NextRequest } from "next/server";

/**
 * Content-Security-Policy com nonce: o navegador só executa scripts que tenham o nonce
 * desta visita (gerado aqui, imprevisível) ou que esses scripts carregarem ('strict-dynamic').
 * Um script injetado por um atacante não tem o nonce, então não roda.
 *
 * Domínios liberados: só o próprio site, Mercado Pago (pagamento), Cloudflare Turnstile (anti-robô)
 * e ViaCEP (busca de CEP).
 */
const MP = "https://*.mercadopago.com https://*.mercadopago.com.br https://*.mercadolibre.com https://*.mercadolivre.com https://*.mlstatic.com";
const TURNSTILE = "https://challenges.cloudflare.com";

export function buildCsp(nonce: string, isDev: boolean): string {
  return [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://sdk.mercadopago.com ${TURNSTILE}${isDev ? " 'unsafe-eval'" : ""}`,
    // Estilo inline é necessário para next/image e para os campos do Mercado Pago (risco bem menor que script).
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: ${MP}`,
    `font-src 'self' data: ${MP}`,
    `connect-src 'self' https://viacep.com.br ${MP} ${TURNSTILE}`,
    `frame-src ${MP} ${TURNSTILE}`,
    `worker-src 'self' blob:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|icon.png|apple-icon.png|opengraph-image|fotos|marca|robots.txt|sitemap.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
