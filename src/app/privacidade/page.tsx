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
        {STORE.name}, {STORE.city}/{STORE.state}. CNPJ/CPF: TROCAR. Contato para assuntos de privacidade (encarregado):{" "}
        <a href={`mailto:${STORE.privacyEmail}`}>{STORE.privacyEmail}</a> (TROCAR pelo e-mail real).
      </p>

      <h2>Quais dados coletamos</h2>
      <ul>
        <li>Nome, WhatsApp e e-mail: para identificar o pedido e falar com você sobre ele.</li>
        <li>Endereço de entrega (quando você escolhe entrega): para levar os cookies até você.</li>
        <li>Data escolhida e recados do pedido.</li>
        <li>
          Dados de pagamento: o Pix e o cartão são processados pelo Mercado Pago. Os dados do cartão são digitados no
          ambiente do Mercado Pago; a {STORE.name} não recebe nem guarda o número do cartão nem o código de segurança.
          Guardamos só o número da transação, a forma de pagamento e se foi aprovado.
        </li>
        <li>
          Registro do aceite: data e hora em que você aceitou os Termos e esta Política, a versão do texto aceito e o
          endereço IP de onde o pedido foi feito. Serve para provar o consentimento.
        </li>
        <li>
          Dados técnicos de segurança: o endereço IP é usado por alguns minutos para limitar tentativas repetidas e
          bloquear robôs (Cloudflare Turnstile). Nos registros de erro do site, telefone, e-mail e IP aparecem
          mascarados.
        </li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Preparar, cobrar e entregar seu pedido (execução de contrato, art. 7º, V da LGPD).</li>
        <li>Cumprir obrigações fiscais e legais, como emissão de nota (art. 7º, II).</li>
        <li>Proteger o site e você contra fraude e robôs (legítimo interesse, art. 7º, IX).</li>
        <li>Avisar a {STORE.name} pelo WhatsApp que seu pedido foi pago, com os dados necessários para preparar e entregar.</li>
        <li>Não enviamos propaganda sem você pedir e não vendemos seus dados.</li>
      </ul>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>Mercado Pago: para processar o Pix ou o cartão (recebe seu e-mail, o valor e, no cartão, CPF e dados do cartão digitados no ambiente deles).</li>
        <li>
          Meta (WhatsApp Business): quando o pagamento é aprovado, a mensagem com o pedido (nome, telefone, endereço,
          itens e recado) é enviada pelo WhatsApp oficial para o celular da {STORE.name}.
        </li>
        <li>Vercel (hospedagem do site) e Neon (banco de dados onde o pedido fica guardado).</li>
        <li>Upstash (contador de tentativas por IP, apagado em minutos) e Cloudflare (verificação anti-robô).</li>
        <li>Resend: só se o WhatsApp falhar, um e-mail de aviso com os dados do pedido é enviado para a {STORE.name}.</li>
        <li>Alguns desses serviços ficam fora do Brasil; a transferência segue o art. 33 da LGPD (TROCAR: revisar com advogado).</li>
        <li>
          VLibras (tradutor de Libras do Governo Federal): só se você ligar a opção Libras no botão Acessibilidade. O
          texto do site em que você clicar é enviado aos servidores do VLibras para ser traduzido. Antes de você ligar,
          nada do VLibras é carregado.
        </li>
        <li>ViaCEP: quando você digita o CEP, ele é enviado a esse serviço público só para preencher o endereço.</li>
        <li>Autoridades, quando exigido por lei.</li>
      </ul>

      <h2>Cookies e armazenamento no navegador</h2>
      <p>
        O site não usa cookies de propaganda nem de análise. Guardamos no seu navegador (localStorage) apenas o conteúdo
        da sacola (sabor, tamanho e quantidade), para ela não sumir se você fechar a página. Isso é estritamente
        necessário para a compra funcionar e você pode apagar limpando os dados do site no navegador. Se você usar o
        botão Acessibilidade, as escolhas (animações, tamanho do texto, contraste, Libras) também ficam guardadas só no
        seu navegador.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Nome, telefone, e-mail, endereço, recado e IP do pedido são anonimizados automaticamente 180 dias (6 meses)
        depois do pedido. Ficam só os dados sem identificação (itens, valores e datas), para a contabilidade da loja.
        Pedidos não pagos expiram em 2 dias. (TROCAR: confirmar o prazo com contador/advogado.)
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
        O site usa conexão criptografada (HTTPS obrigatório), o banco de dados só aceita conexão criptografada, não há
        painel de login no site e o acesso aos dados do pedido fica restrito a quem precisa deles para preparar e
        entregar. Nenhum sistema é 100% seguro; se acontecer um incidente que traga risco a você, avisaremos e
        comunicaremos a ANPD, como manda a lei.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>Se mudarmos algo importante, atualizamos a data no topo desta página.</p>
    </LegalPage>
  );
}
