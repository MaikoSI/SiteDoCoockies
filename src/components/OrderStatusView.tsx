"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getOrderStatus } from "@/lib/api";
import { STORE } from "@/lib/config";
import { formatBRL } from "@/lib/format";
import type { OrderView } from "@/lib/schemas/order-api";
import { HomeLink, StatusPage, btnPrimary } from "./StatusPage";

/** Consulta o status NO SERVIDOR (nunca confia na URL) e atualiza sozinho enquanto estiver pendente. */
export function OrderStatusView({ orderId }: { orderId: string }) {
  const [view, setView] = useState<OrderView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tries = 0;
    async function tick() {
      const r = await getOrderStatus(orderId);
      if (stop) return;
      if (r.ok) {
        setView(r.view);
        setError(null);
      } else setError(r.error);
      tries++;
      const pending = !r.ok || r.view.status === "aguardando-pix" || r.view.status === "processando";
      // Pix: confere a cada 4 s nos primeiros minutos, depois mais devagar. Para depois de ~40 min.
      if (pending && tries < 300) timer = setTimeout(tick, tries < 45 ? 4000 : 15000);
    }
    void tick();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [orderId]);

  if (!view) {
    return (
      <div className="mx-auto max-w-3xl px-5 pt-10 pb-24">
        <p className="font-display text-3xl font-extrabold" role="status">
          {error ?? (
            <>
              Buscando seu pedido
              <span aria-hidden="true" className="pontinhos">
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </>
          )}
        </p>
        {error && <HomeLink />}
      </div>
    );
  }

  switch (view.status) {
    case "confirmado":
      return (
        <StatusPage stamp="PAGO" stampTone="faixa" title="Pedido confirmado. O pato já anotou." code={view.code} actions={<HomeLink />}>
          <p>Pagamento de {formatBRL(view.totalCents)} aprovado. Seu pedido entrou na fila do forno.</p>
          <p>No dia, avisamos pelo WhatsApp quando os cookies saírem pra entrega (ou estiverem prontos pra retirada).</p>
          <p className="text-base">Precisa mudar algo? Fala com a gente no Instagram @{STORE.instagramHandle}.</p>
        </StatusPage>
      );
    case "aguardando-pix":
      return (
        <StatusPage stamp="AGUARDANDO PIX" stampTone="gota" title="Falta só o Pix." code={view.code} actions={<HomeLink />}>
          <p>
            Paga {formatBRL(view.totalCents)} pelo app do seu banco. Assim que cair, esta tela muda sozinha e o pedido é
            confirmado.
          </p>
          <PixBox qrBase64={view.pix.qrBase64} qrCode={view.pix.qrCode} expiresAt={view.pix.expiresAt} />
        </StatusPage>
      );
    case "recusado":
      return (
        <StatusPage
          stamp="NÃO APROVADO"
          stampTone="erro"
          title="O pagamento não passou."
          code={view.code}
          actions={
            <>
              <Link href="/checkout" className={btnPrimary}>
                Tentar de novo
              </Link>
              <HomeLink />
            </>
          }
        >
          <p>Nada foi cobrado. Seus cookies continuam na sacola.</p>
          <p>Costuma ser limite, dado do cartão digitado errado ou bloqueio do banco. Dá pra tentar outro cartão ou pagar com Pix.</p>
        </StatusPage>
      );
    case "processando":
      return (
        <StatusPage stamp="EM ANÁLISE" stampTone="gota" title="Estamos confirmando o pagamento." code={view.code} actions={<HomeLink />}>
          <p role="status">
            Isso leva alguns instantes. Esta tela atualiza sozinha
            <span aria-hidden="true" className="pontinhos">
              <span>.</span>
              <span>.</span>
              <span>.</span>
            </span>
          </p>
        </StatusPage>
      );
    case "expirado":
      return (
        <StatusPage
          stamp="EXPIRADO"
          stampTone="erro"
          title="Esse pedido expirou."
          code={view.code}
          actions={
            <>
              <Link href="/cardapio" className={btnPrimary}>
                Fazer um pedido novo
              </Link>
              <HomeLink />
            </>
          }
        >
          <p>O prazo do pagamento passou e nada foi cobrado.</p>
        </StatusPage>
      );
  }
}

function PixBox({ qrBase64, qrCode, expiresAt }: { qrBase64: string; qrCode: string; expiresAt: string | null }) {
  const [copied, setCopied] = useState(false);
  const validBase64 = /^[A-Za-z0-9+/=]+$/.test(qrBase64);
  const until = expiresAt
    ? new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(new Date(expiresAt))
    : null;

  return (
    <div className="grid gap-6 rounded-md border-2 border-casca bg-miolo p-5 sm:grid-cols-[200px_1fr] sm:items-center">
      {validBase64 && (
        // eslint-disable-next-line @next/next/no-img-element -- imagem gerada pelo Mercado Pago (data URL), next/image não se aplica
        <img
          src={`data:image/png;base64,${qrBase64}`}
          alt="QR Code do Pix para pagar o pedido"
          width={200}
          height={200}
          className="anima-respira mx-auto rounded-sm bg-white p-2"
        />
      )}
      <div className="min-w-0">
        <p className="font-semibold">Pix copia e cola</p>
        <p className="mt-1 max-h-20 overflow-auto rounded border border-casca/30 bg-manteiga p-2 font-mono text-xs break-all">{qrCode}</p>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(qrCode);
              setCopied(true);
              setTimeout(() => setCopied(false), 3000);
            } catch {
              setCopied(false);
            }
          }}
          className="mt-3 rounded-full bg-faixa px-5 py-2.5 font-semibold text-miolo hover:bg-faixa-escura"
        >
          {copied ? "Copiado" : "Copiar código"}
        </button>
        <p className="mt-2 text-sm" role="status" aria-live="polite">
          {copied ? "Código copiado. Cola no app do banco, na opção Pix copia e cola." : until ? `Vale até ${until}.` : ""}
        </p>
      </div>
    </div>
  );
}
