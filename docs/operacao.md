# Operação

## E-mails da loja (Resend)

O site manda estes e-mails:

| E-mail | Para | Quando |
|---|---|---|
| Pagamento confirmado | cliente | o Mercado Pago confirma o pagamento |
| Nova venda paga | loja | junto com o de cima |
| Pedido enviado (com rastreio) | cliente | o pedido vai para "enviado" no painel |
| Pedido entregue | cliente | o pedido vai para "entregue" no painel |
| Pedido cancelado | cliente | o pedido vai para "cancelado" no painel |
| Novo pedido de atacado | loja | alguém envia o formulário de `/atacado` |

Os avisos para a loja (venda paga e atacado) vão para **Admin → Configurações → "E-mail que recebe os avisos da loja"**. Esse e-mail não aparece no site. Se o campo estiver vazio, os avisos vão para o e-mail de contato. Nunca vão para o e-mail da conta de admin.

Sem a Resend configurada, **nenhum** desses e-mails sai. O servidor só registra no log "Resend não configurado" e segue normalmente.

### Configurar (uma vez)

1. **Criar a conta:** crie uma conta grátis em https://resend.com (o plano grátis cobre 3.000 e-mails por mês).
2. **Adicionar o domínio:** em **Domains → Add Domain**, informe `cabofriooutlet.com.br`.
3. **Configurar o DNS:** a Resend mostra alguns registros DNS (MX, TXT/SPF e DKIM). Cadastre-os no painel onde o domínio está registrado (Registro.br, Cloudflare ou outro). Aguarde até o domínio aparecer como **Verified**; costuma levar de minutos a algumas horas.
4. **Gerar a chave:** em **API Keys → Create API Key**, crie uma chave com permissão **Sending access**. Copie a chave (começa com `re_`); ela só aparece uma vez.
5. **Preencher a `.env` do servidor:**
   ```
   RESEND_API_KEY=re_sua_chave
   EMAIL_FROM=Cabo Frio Outlet <pedidos@cabofriooutlet.com.br>
   ```
   O endereço do `EMAIL_FROM` precisa ser do domínio verificado. Não precisa existir uma caixa de e-mail com esse nome.
6. **Reiniciar o servidor:** `pm2 restart all`.
7. **Testar:** faça uma compra de teste. Ou mude um pedido de teste para "enviado" no painel com "Avisar o cliente" marcado, e confira a caixa de entrada (e o spam) do cliente.

### Não chegou?

- **Log do servidor** (`pm2 logs`): procure "não enviado". O motivo aparece na mesma linha (chave errada, domínio não verificado, destinatário inválido).
- **Painel da Resend**, em **Emails**: mostra cada envio e se foi entregue, recusado ou caiu no spam.
- **Domínio:** o e-mail do `EMAIL_FROM` tem que ser de um domínio com status **Verified**.
- **E-mail repetido:** o sistema não manda o mesmo aviso duas vezes para o mesmo pedido e status (proteção contra clique duplo e webhook repetido).
