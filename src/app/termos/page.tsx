import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { MAX_ITEMS_PER_ORDER, STORE } from "@/lib/config";

export const metadata: Metadata = { title: "Termos de Uso", alternates: { canonical: "/termos" } };

export default function Termos() {
  return (
    <LegalPage title="Termos de Uso" updated="TROCAR (data da publicação)">
      <p>
        Ao fazer um pedido no site da {STORE.name} você concorda com estes termos. Eles valem junto com a{" "}
        <Link href="/privacidade" className="underline">Política de Privacidade</Link> e a política de{" "}
        <Link href="/trocas-e-cancelamento" className="underline">Trocas e Cancelamento</Link>.
      </p>

      <h2>Quem vende</h2>
      <p>{STORE.name}, {STORE.city}/{STORE.state}. CNPJ/CPF: TROCAR. Endereço: TROCAR. Contato: TROCAR.</p>

      <h2>Encomendas</h2>
      <ul>
        <li>Os cookies são feitos sob encomenda, com no mínimo {STORE.leadTimeHours} horas de antecedência.</li>
        <li>Cada pedido pode ter até {MAX_ITEMS_PER_ORDER} unidades. Para quantidades maiores, fale com a gente.</li>
        <li>O pedido só é confirmado depois que o pagamento é aprovado.</li>
      </ul>

      <h2>Preços e pagamento</h2>
      <ul>
        <li>Os preços valem no momento da compra e são confirmados pelo sistema na hora do pagamento.</li>
        <li>Aceitamos Pix e cartão de crédito à vista (1x), processados pelo Mercado Pago. O Pix gerado vale 30 minutos.</li>
      </ul>

      <h2>Entrega e retirada</h2>
      <ul>
        <li>Entregamos em {STORE.city}/{STORE.state}. TROCAR: área atendida e taxa de entrega.</li>
        <li>É preciso ter alguém para receber no endereço e na data escolhidos. TROCAR: o que acontece se ninguém atender.</li>
        <li>Na retirada, o endereço e o horário são combinados pelo WhatsApp.</li>
      </ul>

      <h2>Ingredientes e alergias</h2>
      <p>
        Nossos cookies contêm glúten, leite, ovos e podem conter traços de castanhas, amendoim e soja. TROCAR: confirmar
        lista de alergênicos de cada sabor (RDC Anvisa nº 727/2022). Em caso de alergia, fale com a gente antes de pedir.
      </p>

      <h2>Conservação</h2>
      <p>TROCAR: validade e forma de conservação recomendadas (ex.: consumir em até X dias, em pote fechado).</p>

      <h2>Uso do site</h2>
      <p>
        Fotos, textos e a marca {STORE.name} pertencem à {STORE.name}. Não é permitido usar sem autorização.
      </p>

      <h2>Foro</h2>
      <p>Fica eleito o foro do domicílio do consumidor, conforme o Código de Defesa do Consumidor.</p>
    </LegalPage>
  );
}
