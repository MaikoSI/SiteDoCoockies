import type { Metadata } from "next";
import { HomeLink, StatusPage } from "@/components/StatusPage";
import { STORE } from "@/lib/config";

export const metadata: Metadata = { title: "Pedido confirmado", robots: { index: false } };

export default function Confirmado() {
  return (
    <StatusPage stamp="PAGO" stampTone="faixa" title="Pedido confirmado. O pato já anotou." actions={<HomeLink />}>
      <p>O pagamento foi aprovado e seu pedido entrou na fila do forno.</p>
      <p>
        Mandamos o resumo no seu e-mail e, no dia, avisamos pelo WhatsApp quando os cookies saírem pra entrega
        (ou quando estiverem prontos pra retirada).
      </p>
      <p className="text-base">Precisa mudar alguma coisa? Fala com a gente pelo Instagram @{STORE.instagramHandle}.</p>
    </StatusPage>
  );
}
