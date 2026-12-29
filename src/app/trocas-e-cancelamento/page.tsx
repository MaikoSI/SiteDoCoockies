import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { STORE } from "@/lib/config";

export const metadata: Metadata = {
  title: "Trocas e Cancelamento",
  alternates: { canonical: "/trocas-e-cancelamento" },
};

export default function Trocas() {
  return (
    <LegalPage title="Trocas e Cancelamento" updated="TROCAR (data da publicação)">
      <p>
        Como os cookies são alimentos feitos sob encomenda e assados no dia, as regras abaixo levam em conta que o
        produto é perecível. TROCAR: confirmar com advogado a aplicação do direito de arrependimento (art. 49 do CDC)
        para alimentos perecíveis feitos sob encomenda.
      </p>

      <h2>Cancelar antes da produção</h2>
      <p>
        Você pode cancelar sem custo até {STORE.leadTimeHours} horas antes da data escolhida. O valor é devolvido pelo
        mesmo meio de pagamento em até TROCAR dias úteis.
      </p>

      <h2>Cancelar depois disso</h2>
      <p>
        Com menos de {STORE.leadTimeHours} horas, a massa já está pronta. TROCAR: definir regra (ex.: reembolso parcial
        ou remarcação da data).
      </p>

      <h2>Problema com o pedido</h2>
      <ul>
        <li>Veio sabor errado, faltando item ou chegou amassado? Fala com a gente no mesmo dia, com foto.</li>
        <li>A gente refaz e entrega de novo, ou devolve o valor do item, você escolhe.</li>
      </ul>

      <h2>Se o cancelamento for nosso</h2>
      <p>
        Se por algum motivo a gente não conseguir entregar, você recebe o valor integral de volta ou pode remarcar a
        data, como preferir.
      </p>

      <h2>Contato</h2>
      <p>TROCAR: WhatsApp e e-mail para cancelamentos e reclamações.</p>
    </LegalPage>
  );
}
