# E-mails de pedido (loja e cliente) — design

Data: 2026-12-28 · Tamanho: projeto pequeno

## Por quê

O Vinicius quer avisos por e-mail quando uma compra é fechada e quando o pedido anda. Hoje:

- o cliente já recebe "pagamento confirmado", e a loja já recebe "novo pedido de atacado";
- a loja **não** fica sabendo de uma venda paga;
- o cliente **não** é avisado quando o pedido é enviado, entregue ou cancelado no painel;
- não existe campo de código de rastreio;
- a Resend provavelmente não está configurada em produção, e sem ela nenhum e-mail sai (o envio é pulado sem aviso).

## O que entra

| E-mail | Para | Quando |
|---|---|---|
| Nova venda paga | loja (`Settings.notificationEmail`; vazio → `contactEmail`; ver ajuste abaixo) | na mesma transição pendente → confirmado que já dispara o e-mail do cliente |
| Pedido enviado | cliente | no painel, status muda para `enviado`; traz o código de rastreio, se houver |
| Pedido entregue | cliente | status muda para `entregue`; agradecimento, link da loja e, se houver Place ID, link para avaliar no Google |
| Pedido cancelado | cliente | status muda para `cancelado` **no painel** |

## Decisões

- **Um e-mail por mudança real:** só dispara quando o status muda de fato. Usa a chave de idempotência da Resend `order-status/<id>/<status>`, e a nova venda usa `order-paid-store/<id>`.
- **"Avisar o cliente por e-mail":** caixa marcada por padrão ao mudar o status no painel. Desmarcada, não envia, para correções de status sem incomodar o cliente.
- **Rastreio:**
  - campo novo `Order.trackingCode` (opcional, até 40 caracteres, letras, números e hífen);
  - preenchido no painel junto com a mudança para "enviado";
  - o e-mail traz o código e o link `https://www.melhorrastreio.com.br/rastreio/<código>` (funciona para Correios e Jadlog, que vêm da Melhor Envio). O código vai codificado na URL; é um link no e-mail, não uma requisição do servidor.
- **Cancelamento automático** (pagamento recusado ou expirado): fora do escopo. Continua sem e-mail, porque não é "pedido cancelado pela loja", e avisar pagamento recusado é outro texto.
- **Falha de e-mail** nunca derruba a mudança de status (como os e-mails atuais).
- **Visual:** HTML simples no mesmo estilo do e-mail de confirmação, com texto puro junto. Todo dado do cliente vai escapado.

## Fora do escopo

E-mail de pagamento recusado, de carrinho abandonado e de Pix aguardando; WhatsApp.

## Operação (Resend)

- Passo a passo no `docs/operacao.md`: criar a conta, verificar o domínio `cabofriooutlet.com.br` (DNS), gerar a chave e preencher `RESEND_API_KEY` e `EMAIL_FROM` (ex.: `Cabo Frio Outlet <pedidos@cabofriooutlet.com.br>`).
- Registrar no `CLAUDE.md`.

## Verificação

- Testes dos montadores de e-mail (conteúdo e escape).
- Testes das regras de disparo:
  - só na mudança real;
  - respeita "avisar o cliente";
  - e-mail dos avisos vazio usa o `contactEmail` (nunca o `ADMIN_EMAIL`).
- Testes da rota de status com `trackingCode` (validação).
- Ponta a ponta com servidor real e banco descartável, com a Resend simulada por um servidor local que registra o que chegaria. Nenhum e-mail real é enviado.

## Ajuste depois da prévia (2026-12-28)

Pedido do Vinicius ao ver os e-mails:

- **E-mail próprio para os avisos da loja:** campo `Settings.notificationEmail` em Configurações ("E-mail que recebe os avisos da loja"). Fica fora da API pública (`GET /api/settings/private`). Vazio → `contactEmail`. O `ADMIN_EMAIL` deixa de ser usado como reserva, porque o e-mail da conta de admin não é o que deve receber os avisos.
- **Visual único** (`services/email-layout.ts`):
  - topo branco com o logo (o logo é preto e sumiria na faixa azul-marinho) e linha amarela;
  - telefone formatado com link do WhatsApp;
  - e-mail de atacado no mesmo padrão dos outros.
