import type { NextConfig } from "next";

/**
 * Cabeçalhos de segurança para TODAS as respostas. A Content-Security-Policy das páginas
 * é montada com nonce em src/proxy.ts; aqui fica a das rotas de API (que não devolvem HTML).
 */
const securityHeaders = [
  // HTTPS obrigatório por 2 anos, inclusive subdomínios (o navegador nem tenta http).
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // payment=self: o Mercado Pago pode precisar da Payment Request API dentro do nosso domínio.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  // Sem cacheComponents/PPR: a CSP com nonce exige que as páginas sejam geradas a cada visita
  // (ver node_modules/next/dist/docs/app/guides/content-security-policy.md).
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/api/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
