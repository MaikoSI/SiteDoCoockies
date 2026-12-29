import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { STORE } from "@/lib/config";

export const metadata: Metadata = { title: "Política de Privacidade", alternates: { canonical: "/privacidade" } };

export default function Privacidade() {
  return (
    <LegalPage title="Política de Privacidade" updated="TROCAR (data da publicação)">
      <p>
        Esta política explica quais dados pessoais a {STORE.name} coleta quando você faz um pedido, por que coleta e o
        que você pode pedir sobre eles, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, LGPD).
      </p>

      <h2>Quem é responsável pelos seus dados</h2>
      <p>
        {STORE.name}, {STORE.city}/{STORE.state}. CNPJ/CPF: TROCAR. Contato para assuntos de privacidade: TROCAR
        (e-mail).
      </p>

      <h2>Quais dados coletamos</h2>
      <ul>
        <li>Nome, WhatsApp e e-mail: para identificar o pedido e falar com você sobre ele.</li>
        <li>Endereço de entrega (quando você escolhe entrega): para levar os cookies até você.</li>
        <li>Data escolhida e recados do pedido.</li>
        <li>
          Dados de pagamento: o Pix e o cartão são processados pela empresa de pagamento (TROCAR: nome do gateway). A{" "}
          {STORE.name} não recebe nem guarda o número do seu cartão.
        </li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Preparar, cobrar e entregar seu pedido (execução de contrato, art. 7º, V da LGPD).</li>
        <li>Cumprir obrigações fiscais e legais, como emissão de nota (art. 7º, II).</li>
        <li>Não enviamos propaganda sem você pedir e não vendemos seus dados.</li>
      </ul>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>Empresa de pagamento, para processar o Pix ou o cartão.</li>
        <li>Empresa de hospedagem do site (Vercel), que armazena os dados técnicos necessários para o site funcionar.</li>
        <li>ViaCEP: quando você digita o CEP, ele é enviado a esse serviço público só para preencher o endereço.</li>
        <li>Autoridades, quando exigido por lei.</li>
      </ul>

      <h2>Cookies e armazenamento no navegador</h2>
      <p>
        O site não usa cookies de propaganda nem de análise. Guardamos no seu navegador (localStorage) apenas o conteúdo
        da sacola (sabor, tamanho e quantidade), para ela não sumir se você fechar a página. Isso é estritamente
        necessário para a compra funcionar e você pode apagar limpando os dados do site no navegador.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Dados do pedido: pelo prazo exigido pela legislação fiscal e de defesa do consumidor (TROCAR: confirmar prazo
        com contador/advogado). Depois disso, são apagados ou anonimizados.
      </p>

      <h2>Seus direitos</h2>
      <p>Você pode, a qualquer momento, pedir pelo contato acima (art. 18 da LGPD):</p>
      <ul>
        <li>confirmação de que tratamos seus dados e acesso a eles;</li>
        <li>correção de dados incompletos ou errados;</li>
        <li>eliminação dos dados que não precisamos guardar por lei;</li>
        <li>informação sobre com quem compartilhamos.</li>
      </ul>
      <p>
        Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).
      </p>

      <h2>Segurança</h2>
      <p>
        O site usa conexão criptografada (HTTPS) e limitamos o acesso aos dados do pedido a quem precisa deles para
        preparar e entregar.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>Se mudarmos algo importante, atualizamos a data no topo desta página.</p>
    </LegalPage>
  );
}
