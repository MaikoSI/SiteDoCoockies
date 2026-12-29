# O que fazer se...

Guarde esta página. Em qualquer caso: **respira, anota a hora, não apaga nada** (logs ajudam a entender).

---

## ...um token/senha vazou (apareceu no GitHub, num print, mandaram para alguém)

Trate como vazado **mesmo que "ninguém tenha visto"**.

1. **Troque a chave primeiro, investigue depois.**
   - Mercado Pago: Suas integrações > Credenciais > **Renovar** o Access Token. Webhook: gerar nova assinatura secreta.
   - WhatsApp: Configurações do negócio > Usuários do sistema > **revogar** o token e gerar outro.
   - Banco (Neon): trocar a senha do `patocookie_app` (`ALTER ROLE patocookie_app PASSWORD '...'`).
   - Upstash / Resend / Turnstile / `CRON_SECRET`: gerar novos no painel de cada um.
2. Atualize o valor na Vercel (Settings > Environment Variables) e faça **Redeploy**.
3. Se o vazamento foi no git: apagar o arquivo num commit novo **não basta** (fica no histórico). A chave já foi
   trocada no passo 1, que é o que importa. Depois, se quiser, limpe o histórico com `git filter-repo`.
4. Olhe o painel do Mercado Pago (movimentações estranhas, estornos) e os logs da Vercel procurando `seguranca.`.
5. Se dados de clientes podem ter sido acessados: LGPD manda avisar a ANPD e os titulares quando houver risco
   relevante. Fale com o advogado.

## ...o WhatsApp parou de avisar os pedidos

O site tenta 3 vezes e, se falhar, **manda e-mail para a dona** com o pedido. Então primeiro: confira o e-mail.

Depois, nos logs da Vercel (Project > Logs), procure `whatsapp_falhou` e veja o código:
- **Token expirado/revogado** (`Meta 401` / código 190): gere novo token do Usuário do sistema e atualize `WHATSAPP_TOKEN`.
- **Template pausado ou rejeitado**: WhatsApp Manager > Modelos. Se a Meta pausou por qualidade, ajuste o texto e reenvie.
- **Número com problema** (desconectado, sem registro): WhatsApp Manager > Números de telefone.
- **Limite/instabilidade** (`130429` ou `5xx`): normalmente passa sozinho; o cron diário reenvia o que ficou pendente.
- **Pagamento da Meta** (cartão recusado na conta da Meta): conferir a forma de pagamento do WhatsApp Business.

Enquanto isso, os pedidos pagos continuam no banco, com `notified_at` vazio; o cron diário tenta de novo.

## ...o cliente diz que pagou mas o pedido não aparece / não chegou aviso

1. Peça o **número do pedido** (PC-XXXXXXXX) e, se tiver, o comprovante.
2. No Mercado Pago (Atividade), procure o pagamento. Status **Aprovado**?
   - **Não aprovado / pendente**: o dinheiro não entrou ainda. Pix expira em 30 min; se expirou, peça para fazer outro pedido.
   - **Aprovado**: abra a página `https://SEU-DOMINIO/pedido/<id>` (o link que o cliente tem). Ao abrir, o site
     reconsulta o Mercado Pago e confirma sozinho. O cron diário também faz isso.
3. Se ainda assim não confirmar, nos logs da Vercel procure:
   - `seguranca.valor_divergente`: o valor pago não bate com o pedido. **Não entregue** sem conferir; pode ser fraude ou erro. Combine com o cliente (estorno pelo painel do MP).
   - `seguranca.webhook_assinatura_invalida` em massa: a assinatura secreta do webhook está diferente da `MP_WEBHOOK_SECRET`. Gere nova no MP e atualize na Vercel.
4. Em último caso, atenda pelo comprovante do painel do Mercado Pago (a fonte da verdade é o MP, não a tela do cliente).

## ...chegou e-mail "ATENÇÃO: pedido ... teve estorno/contestação"

O cliente (ou o banco dele) pegou o dinheiro de volta depois de pagar. O pedido foi cancelado automaticamente.
**Não entregue** sem falar com o cliente. Se já entregou, responda a contestação pelo painel do Mercado Pago
(Atividade > pagamento > contestação) com o comprovante de entrega (foto, conversa no WhatsApp).

## ...o site caiu

1. vercel.com > Project > Deployments: o último deploy deu erro? Clique em um deploy anterior que funcionava > **Promote to Production** (volta na hora).
2. Logs com `config_invalida`: falta variável de ambiente (o log mostra **o nome**, nunca o valor).
3. Banco fora (Neon) ou Upstash fora: verifique o status deles; o site volta quando eles voltam.

## ...alguém está enchendo o site de pedidos falsos

O limite por IP e o Turnstile seguram a maior parte. Pedidos não pagos expiram sozinhos em 2 dias e não geram WhatsApp.
Se continuar: ative o "Attack Challenge Mode"/firewall da Vercel e reduza os números em `src/lib/server/ratelimit.ts`.
