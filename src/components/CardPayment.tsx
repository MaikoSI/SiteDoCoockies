"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { MP_PUBLIC_KEY } from "@/lib/public-keys";

type Props = {
  nonce?: string;
  amountCents: number;
  email: string;
  /** Recebe só o token e o necessário. O número do cartão nunca passa pelo nosso código. */
  onSubmit: (data: MpCardFormData) => Promise<void>;
};

/**
 * Card Payment Brick do Mercado Pago. Os campos do cartão são iframes do próprio Mercado Pago:
 * o que chega para nós é um token de uso único.
 */
export function CardPayment({ nonce, amountCents, email, onSubmit }: Props) {
  const [sdkReady, setSdkReady] = useState(() => typeof window !== "undefined" && !!window.MercadoPago);
  const [state, setState] = useState<"carregando" | "pronto" | "erro">("carregando");
  const submitRef = useRef(onSubmit);
  useEffect(() => {
    submitRef.current = onSubmit;
  });

  useEffect(() => {
    if (!sdkReady || !window.MercadoPago) return;
    if (!MP_PUBLIC_KEY) {
      queueMicrotask(() => setState("erro"));
      return;
    }
    let controller: MpBrickController | null = null;
    let cancelled = false;
    const mp = new window.MercadoPago(MP_PUBLIC_KEY, { locale: "pt-BR" });
    mp.bricks()
      .create("cardPayment", "mp-card-brick", {
        initialization: { amount: amountCents / 100, payer: { email } },
        customization: {
          paymentMethods: { maxInstallments: 1, minInstallments: 1 },
          visual: {
            style: {
              theme: "default",
              customVariables: { baseColor: "#5b3f6e", borderRadiusMedium: "6px", formBackgroundColor: "#fff8ec" },
            },
          },
        },
        callbacks: {
          onReady: () => setState("pronto"),
          onSubmit: (formData) => submitRef.current(formData),
          onError: () => setState("erro"),
        },
      })
      .then((c) => {
        if (cancelled) c.unmount();
        else controller = c;
      })
      .catch(() => setState("erro"));
    return () => {
      cancelled = true;
      controller?.unmount();
    };
  }, [sdkReady, amountCents, email]);

  return (
    <div>
      <Script src="https://sdk.mercadopago.com/js/v2" strategy="afterInteractive" nonce={nonce} onReady={() => setSdkReady(true)} />
      {state === "carregando" && <p className="py-6">Carregando o pagamento seguro do Mercado Pago…</p>}
      {state === "erro" && (
        <p className="rounded-md border-2 border-erro bg-miolo p-4 font-medium text-erro">
          Não deu pra carregar o pagamento com cartão agora. Recarrega a página ou escolhe Pix.
        </p>
      )}
      <div id="mp-card-brick" />
    </div>
  );
}
