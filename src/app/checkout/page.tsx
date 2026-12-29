import type { Metadata } from "next";
import { headers } from "next/headers";
import { CheckoutForm } from "@/components/CheckoutForm";

export const metadata: Metadata = {
  title: "Fechar pedido",
  robots: { index: false, follow: false },
};

export default async function Checkout() {
  // Nonce da CSP (gerado pelo proxy a cada visita) para liberar só os scripts do Mercado Pago e do Turnstile.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <div className="mx-auto max-w-6xl px-5 pt-4 pb-20">
      <h1 className="font-display text-[clamp(2.4rem,7vw,4rem)] leading-[0.95] font-black tracking-[-0.02em]">
        Fechar pedido
      </h1>
      <p className="mt-3 max-w-[50ch]">Quatro passos rapidinhos. Os campos opcionais estão marcados.</p>
      <div className="mt-10">
        <CheckoutForm nonce={nonce} />
      </div>
    </div>
  );
}
