export interface EmailOrderItem {
  productName: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export interface EmailOrder {
  id: string;
  customerName: string;
  total: number;
  shippingCost: number;
  shippingService: string | null;
  shippingStreet: string | null;
  shippingNumber: string | null;
  shippingComplement: string | null;
  shippingNeighborhood: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingCep: string | null;
  paymentMethod: string | null;
  installments: number | null;
  items: EmailOrderItem[];
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Código curto exibido ao cliente (os 8 últimos caracteres do ID). */
export function orderCode(id: string): string {
  return id.slice(-8).toUpperCase();
}

export function paymentLabel(method: string | null, installments: number | null): string {
  switch (method) {
    case 'credit_card':
      return installments && installments > 1 ? `Cartão de crédito em ${installments}x` : 'Cartão de crédito';
    case 'debit_card':
      return 'Cartão de débito';
    case 'bank_transfer':
      return 'Pix';
    default:
      return 'Pagamento aprovado';
  }
}

function addressLine(o: EmailOrder): string {
  const parts = [
    [o.shippingStreet, o.shippingNumber].filter(Boolean).join(', '),
    o.shippingComplement,
    o.shippingNeighborhood,
    [o.shippingCity, o.shippingState].filter(Boolean).join(' - '),
    o.shippingCep ? `CEP ${o.shippingCep}` : null,
  ];
  return parts.filter(Boolean).join(' · ');
}

export function buildOrderConfirmationEmail(
  order: EmailOrder,
  opts: { storeName: string; baseUrl: string },
): { subject: string; html: string; text: string } {
  const code = orderCode(order.id);
  const subtotal = order.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const firstName = order.customerName.trim().split(/\s+/)[0] || 'cliente';
  const address = addressLine(order);
  const payment = paymentLabel(order.paymentMethod, order.installments);
  const subject = `Pedido #${code} confirmado | ${opts.storeName}`;
  const accountUrl = `${opts.baseUrl}/minha-conta`;

  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#0f172a">${escapeHtml(i.productName)}<br><span style="color:#64748b;font-size:12px">Tamanho ${escapeHtml(i.size)} · Qtd ${i.quantity}</span></td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#0f172a;text-align:right;white-space:nowrap">${brl(i.unitPrice * i.quantity)}</td>
      </tr>`,
    )
    .join('');

  const html = `<!doctype html>
<html lang="pt-BR"><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:4px">
      <tr><td style="background:#0f172a;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:bold">${escapeHtml(opts.storeName)}</td></tr>
      <tr><td style="padding:24px">
        <p style="margin:0 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Pedido #${code}</p>
        <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a">Pagamento confirmado!</h1>
        <p style="margin:0 0 20px;font-size:14px;color:#334155;line-height:1.5">Oi, ${escapeHtml(firstName)}! Recebemos o seu pagamento e já estamos separando as suas peças.</p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px">
          <tr><td style="padding:3px 0;font-size:14px;color:#64748b">Subtotal</td><td style="padding:3px 0;font-size:14px;color:#0f172a;text-align:right">${brl(subtotal)}</td></tr>
          <tr><td style="padding:3px 0;font-size:14px;color:#64748b">Frete${order.shippingService ? ` (${escapeHtml(order.shippingService)})` : ''}</td><td style="padding:3px 0;font-size:14px;color:#0f172a;text-align:right">${order.shippingCost > 0 ? brl(order.shippingCost) : 'Grátis'}</td></tr>
          <tr><td style="padding:8px 0 0;font-size:16px;font-weight:bold;color:#0f172a">Total</td><td style="padding:8px 0 0;font-size:16px;font-weight:bold;color:#0f172a;text-align:right">${brl(order.total)}</td></tr>
        </table>
        <p style="margin:20px 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Pagamento</p>
        <p style="margin:0;font-size:14px;color:#0f172a">${escapeHtml(payment)}</p>
        ${address ? `<p style="margin:16px 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Entrega</p><p style="margin:0;font-size:14px;color:#0f172a;line-height:1.5">${escapeHtml(address)}</p>` : ''}
        <p style="margin:24px 0 0"><a href="${escapeHtml(accountUrl)}" style="display:inline-block;background:#FFC700;color:#000000;text-decoration:none;font-weight:bold;font-size:13px;padding:12px 20px;border-radius:2px;text-transform:uppercase">Acompanhar pedido</a></p>
      </td></tr>
      <tr><td style="padding:16px 24px;border-top:1px solid #e5e7eb;font-size:12px;color:#94a3b8">Você recebeu este e-mail porque fez uma compra em ${escapeHtml(opts.storeName)}.</td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  const text = [
    `Pedido #${code} confirmado — ${opts.storeName}`,
    '',
    `Oi, ${firstName}! Recebemos o seu pagamento e já estamos separando as suas peças.`,
    '',
    ...order.items.map((i) => `- ${i.productName} (tam. ${i.size}) x${i.quantity}: ${brl(i.unitPrice * i.quantity)}`),
    '',
    `Subtotal: ${brl(subtotal)}`,
    `Frete: ${order.shippingCost > 0 ? brl(order.shippingCost) : 'Grátis'}`,
    `Total: ${brl(order.total)}`,
    `Pagamento: ${payment}`,
    ...(address ? [`Entrega: ${address}`] : []),
    '',
    `Acompanhe em: ${accountUrl}`,
  ].join('\n');

  return { subject, html, text };
}

// ───────────────────────── E-mails novos: venda para a loja e mudança de status ─────────────────────────

/** Valor em reais com espaço comum (o toLocaleString usa espaço não separável, ruim em assunto de e-mail). */
const brlPlain = (v: number) => brl(v).replace(/ /g, ' ');

const label = (text: string) =>
  `<p style="margin:20px 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">${text}</p>`;
const button = (href: string, text: string) =>
  `<p style="margin:24px 0 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#FFC700;color:#000000;text-decoration:none;font-weight:bold;font-size:13px;padding:12px 20px;border-radius:2px;text-transform:uppercase">${text}</a></p>`;

/** Mesma moldura do e-mail de confirmação. */
function layout(storeName: string, inner: string, footer: string): string {
  return `<!doctype html>
<html lang="pt-BR"><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:4px">
      <tr><td style="background:#0f172a;padding:20px 24px;color:#ffffff;font-size:18px;font-weight:bold">${escapeHtml(storeName)}</td></tr>
      <tr><td style="padding:24px">${inner}</td></tr>
      <tr><td style="padding:16px 24px;border-top:1px solid #e5e7eb;font-size:12px;color:#94a3b8">${footer}</td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

function itemRows(items: EmailOrderItem[]): string {
  return items
    .map(
      (i) => `<tr>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#0f172a">${escapeHtml(i.productName)}<br><span style="color:#64748b;font-size:12px">Tamanho ${escapeHtml(i.size)} · Qtd ${i.quantity}</span></td>
        <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#0f172a;text-align:right;white-space:nowrap">${brl(i.unitPrice * i.quantity)}</td>
      </tr>`,
    )
    .join('');
}

export interface StoreSaleOrder extends EmailOrder {
  customerContact: string;
  customerPhone: string | null;
}

/** Aviso para a LOJA de que um pedido foi pago. */
export function buildStoreNewSaleEmail(
  order: StoreSaleOrder,
  opts: { storeName: string; adminUrl: string },
): { subject: string; html: string; text: string } {
  const code = orderCode(order.id);
  const address = addressLine(order);
  const payment = paymentLabel(order.paymentMethod, order.installments);
  const phone = order.customerPhone ? `+${order.customerPhone}` : '';
  const subject = `Nova venda: pedido #${code} · ${brlPlain(order.total)}`;

  const inner = `
        <p style="margin:0 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Pedido #${code}</p>
        <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a">Nova venda paga: ${brl(order.total)}</h1>
        ${label('Cliente')}
        <p style="margin:0;font-size:14px;color:#0f172a;line-height:1.5">${escapeHtml(order.customerName)}<br>${escapeHtml(order.customerContact)}${phone ? `<br>${escapeHtml(phone)}` : ''}</p>
        ${label('Peças')}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${itemRows(order.items)}</table>
        <p style="margin:12px 0 0;font-size:14px;color:#334155">Frete${order.shippingService ? ` (${escapeHtml(order.shippingService)})` : ''}: ${order.shippingCost > 0 ? brl(order.shippingCost) : 'Grátis'} · <strong>Total ${brl(order.total)}</strong></p>
        ${label('Pagamento')}
        <p style="margin:0;font-size:14px;color:#0f172a">${escapeHtml(payment)}</p>
        ${address ? `${label('Entrega')}<p style="margin:0;font-size:14px;color:#0f172a;line-height:1.5">${escapeHtml(address)}</p>` : ''}
        ${button(opts.adminUrl, 'Ver no painel')}`;
  const html = layout(opts.storeName, inner, `Aviso automático de venda paga em ${escapeHtml(opts.storeName)}.`);

  const text = [
    `Nova venda paga — pedido #${code} (${brlPlain(order.total)})`,
    '',
    `Cliente: ${order.customerName} · ${order.customerContact}${phone ? ` · ${phone}` : ''}`,
    ...order.items.map((i) => `- ${i.productName} (tam. ${i.size}) x${i.quantity}: ${brlPlain(i.unitPrice * i.quantity)}`),
    `Frete: ${order.shippingCost > 0 ? brlPlain(order.shippingCost) : 'Grátis'}`,
    `Pagamento: ${payment}`,
    ...(address ? [`Entrega: ${address}`] : []),
    '',
    `Painel: ${opts.adminUrl}`,
  ].join('\n');

  return { subject, html, text };
}

export type NotifiedStatus = 'enviado' | 'entregue' | 'cancelado';

export function trackingUrl(code: string): string {
  return `https://www.melhorrastreio.com.br/rastreio/${encodeURIComponent(code)}`;
}

/** Aviso para o CLIENTE de que o pedido foi enviado, entregue ou cancelado. */
export function buildOrderStatusEmail(
  order: EmailOrder,
  status: NotifiedStatus,
  opts: { storeName: string; baseUrl: string; trackingCode?: string | null; googlePlaceId?: string; contactEmail?: string },
): { subject: string; html: string; text: string } {
  const code = orderCode(order.id);
  const firstName = order.customerName.trim().split(/\s+/)[0] || 'cliente';
  const accountUrl = `${opts.baseUrl}/minha-conta`;
  const tracking = opts.trackingCode?.trim() || '';

  const copy: Record<NotifiedStatus, { title: string; subject: string; lead: string }> = {
    enviado: {
      title: 'Seu pedido está a caminho!',
      subject: `Pedido #${code} enviado | ${opts.storeName}`,
      lead: `Oi, ${firstName}! O seu pedido saiu daqui e já está com a transportadora.`,
    },
    entregue: {
      title: 'Pedido entregue',
      subject: `Pedido #${code} entregue | ${opts.storeName}`,
      lead: `Oi, ${firstName}! O seu pedido foi entregue. Obrigado por comprar com a gente, esperamos que curta as peças.`,
    },
    cancelado: {
      title: 'Pedido cancelado',
      subject: `Pedido #${code} cancelado | ${opts.storeName}`,
      lead: `Oi, ${firstName}. O seu pedido foi cancelado.`,
    },
  };
  const c = copy[status];

  const blocks: string[] = [];
  const textLines: string[] = [];
  if (status === 'enviado' && tracking) {
    const url = trackingUrl(tracking);
    blocks.push(`${label('Código de rastreio')}<p style="margin:0;font-size:16px;font-weight:bold;color:#0f172a;letter-spacing:1px">${escapeHtml(tracking)}</p>${button(url, 'Rastrear pedido')}`);
    textLines.push(`Código de rastreio: ${tracking}`, `Rastrear: ${url}`);
  }
  if (status === 'entregue' && opts.googlePlaceId) {
    const url = `https://search.google.com/local/writereview?placeid=${encodeURIComponent(opts.googlePlaceId)}`;
    blocks.push(`<p style="margin:20px 0 0;font-size:14px;color:#334155;line-height:1.5">Se puder, conte como foi a sua experiência. A sua avaliação ajuda muito a loja.</p>${button(url, 'Avaliar no Google')}`);
    textLines.push(`Avalie a loja no Google: ${url}`);
  }
  if (status === 'cancelado') {
    const contact = opts.contactEmail ? ` pelo e-mail ${escapeHtml(opts.contactEmail)}` : '';
    blocks.push(`<p style="margin:16px 0 0;font-size:14px;color:#334155;line-height:1.5">Se você não pediu o cancelamento ou tem alguma dúvida, fale com a gente${contact}.</p>`);
    textLines.push(`Dúvidas? Fale com a gente${opts.contactEmail ? `: ${opts.contactEmail}` : '.'}`);
  }

  const inner = `
        <p style="margin:0 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Pedido #${code}</p>
        <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a">${c.title}</h1>
        <p style="margin:0;font-size:14px;color:#334155;line-height:1.5">${escapeHtml(c.lead)}</p>
        ${blocks.join('')}
        ${
          // Um botão amarelo só: com rastreio ou avaliação, o link do pedido fica discreto.
          blocks.some((b) => b.includes('display:inline-block'))
            ? `<p style="margin:16px 0 0;font-size:13px"><a href="${escapeHtml(accountUrl)}" style="color:#334155">Ver meus pedidos</a></p>`
            : button(accountUrl, 'Ver meus pedidos')
        }`;
  const html = layout(opts.storeName, inner, `Você recebeu este e-mail porque fez uma compra em ${escapeHtml(opts.storeName)}.`);

  const text = [`${c.title} — pedido #${code}`, '', c.lead, '', ...textLines, ...(textLines.length ? [''] : []), `Seus pedidos: ${accountUrl}`].join('\n');
  return { subject: c.subject, html, text };
}
