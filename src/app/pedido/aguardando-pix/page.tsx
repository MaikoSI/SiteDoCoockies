import type { Metadata } from "next";
import { HomeLink, StatusPage } from "@/components/StatusPage";

export const metadata: Metadata = { title: "Aguardando Pix", robots: { index: false } };

export default function AguardandoPix() {
  return (
    <StatusPage stamp="AGUARDANDO PIX" stampTone="gota" title="Falta só o Pix." actions={<HomeLink />}>
      <p>Seu pedido está reservado. Assim que o Pix cair, ele é confirmado e entra na fila do forno.</p>
      {/* FASE 2: QR Code e código copia e cola vêm da API de pagamento. */}
      <div className="rounded-md border-2 border-dashed border-casca/50 bg-miolo p-5 text-base">
        <p className="font-semibold">QR Code e código copia e cola</p>
        <p className="mt-1">Aparecem aqui quando o pagamento estiver ligado (fase 2).</p>
      </div>
      <p className="text-base">
        O código vale por 30 minutos. Se passar disso, o pedido é cancelado sozinho e nada é cobrado.
        {/* TROCAR: confirmar validade do Pix com o gateway escolhido */}
      </p>
    </StatusPage>
  );
}
