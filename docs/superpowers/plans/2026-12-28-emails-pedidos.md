# E-mails de pedido — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** E-mail de nova venda para a loja e de enviado, entregue e cancelado para o cliente, com código de rastreio.

**Architecture:** Montadores puros em `server/services/order-email.ts`, disparo em `server/services/order-notifications.ts` (nunca lança) e regra de disparo na rota `PATCH /api/orders/:id/status`. No painel, uma janela de confirmação para os status que avisam o cliente.

**Tech Stack:** Express 5, Prisma, Zod, Resend (via `sendEmail`); Angular 21; Vitest.

**Spec:** `docs/superpowers/specs/2026-12-28-emails-pedidos-design.md`

## Global Constraints

- Idempotência: `order-paid-store/<id>` e `order-status/<id>/<status>`.
- E-mail da loja: `Settings.contactEmail`; vazio → `process.env.ADMIN_EMAIL`.
- `trackingCode`: opcional, `^[A-Za-z0-9-]{1,40}$`; vazio limpa.
- Link de rastreio: `https://www.melhorrastreio.com.br/rastreio/<encodeURIComponent(código)>`.
- Avaliação no Google (entregue): `https://search.google.com/local/writereview?placeid=<Place ID>`, só se houver Place ID.

## Review Focus

- Mudar para o mesmo status de antes não envia e-mail.
- `notifyCustomer: false` não envia.
- Nome do cliente e código de rastreio com HTML vêm escapados.
- Falha da Resend não muda a resposta da rota (200).
- `contactEmail` vazio e `ADMIN_EMAIL` vazio: nada é enviado e nada quebra.

---

### Task 1: Banco e montadores de e-mail

- [ ] Migration `Order.trackingCode String? @db.VarChar(40)` (via `prisma migrate diff`; aplicar num banco descartável).
- [ ] Testes e implementação de `buildStoreNewSaleEmail` e `buildOrderStatusEmail(order, 'enviado' | 'entregue' | 'cancelado', opts)`.
- [ ] Commit.

### Task 2: Disparo e rota

- [ ] `notifyStoreNewSale(orderId)` chamado junto do `notifyOrderConfirmed`; `notifyOrderStatus(orderId, status)`.
- [ ] Rota de status com Zod `{ status, trackingCode?, notifyCustomer? }`: lê o status anterior e só notifica na mudança real.
- [ ] Testes; OpenAPI. Commit.

### Task 3: Painel

- [ ] Janela de confirmação para enviado, entregue e cancelado: código de rastreio (enviado) e "Avisar o cliente por e-mail" (marcada). O código aparece no detalhe do pedido.
- [ ] Commit.

### Task 4: Fechamento

- [ ] Ponta a ponta: servidor real com a Resend simulada por um servidor local que registra os envios.
- [ ] `docs/operacao.md` (passo a passo da Resend), `CLAUDE.md`, `.env.example`. As quatro verificações. Commit.
