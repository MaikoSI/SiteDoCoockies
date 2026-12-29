import type { Metadata } from "next";
import Link from "next/link";
import { HomeLink, StatusPage, btnPrimary } from "@/components/StatusPage";

export const metadata: Metadata = { title: "Pagamento não aprovado", robots: { index: false } };

export default function Recusado() {
  return (
    <StatusPage
      stamp="NÃO APROVADO"
      stampTone="erro"
      title="O pagamento não passou."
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
      <p>
        Isso costuma acontecer por limite, dado do cartão digitado errado ou bloqueio do banco. Dá pra tentar outro
        cartão ou pagar com Pix.
      </p>
    </StatusPage>
  );
}
