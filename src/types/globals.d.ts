// Tipos mínimos dos scripts externos que carregamos (Mercado Pago SDK v2 e Cloudflare Turnstile).

type MpCardFormData = {
  token: string;
  issuer_id?: string | number;
  payment_method_id: string;
  transaction_amount: number;
  installments: number;
  payer: { email: string; identification: { type: string; number: string } };
};

type MpBrickController = { unmount: () => void };

interface MercadoPagoInstance {
  bricks(): {
    create(
      brick: "cardPayment",
      containerId: string,
      settings: {
        initialization: { amount: number; payer?: { email?: string } };
        customization?: Record<string, unknown>;
        callbacks: {
          onReady?: () => void;
          onSubmit: (formData: MpCardFormData) => Promise<void>;
          onError?: (error: unknown) => void;
        };
      },
    ): Promise<MpBrickController>;
  };
}

interface Window {
  MercadoPago?: new (publicKey: string, options?: { locale?: string }) => MercadoPagoInstance;
  turnstile?: {
    render(
      el: HTMLElement,
      opts: {
        sitekey: string;
        callback: (token: string) => void;
        "expired-callback"?: () => void;
        "error-callback"?: () => void;
        language?: string;
        appearance?: "always" | "execute" | "interaction-only";
        theme?: "light" | "dark" | "auto";
      },
    ): string;
    reset(id?: string): void;
    remove(id?: string): void;
  };
}
