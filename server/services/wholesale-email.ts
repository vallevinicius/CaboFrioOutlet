import { emailButton, emailLabel, emailLayout, escapeHtml, formatPhoneBR, whatsappUrl } from './email-layout.js';
import type { QuoteInput } from '../utils/wholesale.js';
import type { QuoteLine } from '../utils/wholesale-pricing.js';

export interface QuoteExtras {
  lines: QuoteLine[];
  estimatedTotal: number | null;
  discountPercent: number | null;
}

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function formatCnpj(d: string): string {
  return d.length === 14 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}` : d;
}

/** E-mail enviado à LOJA avisando de um novo pedido de orçamento. Tudo que veio do formulário é escapado. */
/** `categoryLabels`: key → nome da categoria (do banco); sem nome, mostra a key. */
export function buildWholesaleQuoteEmail(
  q: QuoteInput,
  opts: { storeName: string; baseUrl: string; categoryLabels?: Record<string, string> },
  extras?: QuoteExtras,
) {
  const lines = extras?.lines ?? [];
  const interests = q.interests.map((i) => opts.categoryLabels?.[i] ?? i).join(', ') || 'Não informado';
  const rows: [string, string][] = [
    ['Nome', q.name],
    ['Loja/empresa', q.company || '—'],
    ['CNPJ', q.cnpj ? formatCnpj(q.cnpj) : '—'],
    ['WhatsApp', formatPhoneBR(q.phone)],
    ['E-mail', q.email],
    ['Cidade', `${q.city}/${q.state}`],
    ['Interesse', interests],
    ['Quantidade estimada', q.estimatedPieces ? `${q.estimatedPieces} peças` : '—'],
  ];
  const subject = `Novo pedido de atacado: ${q.name} (${q.city}/${q.state})`;

  const adminUrl = `${opts.baseUrl.replace(/\/+$/, '')}/admin`;
  // O WhatsApp vira link: um toque e a conversa com o lojista abre.
  const cell = (k: string, v: string) =>
    k === 'WhatsApp' ? `<a href="${escapeHtml(whatsappUrl(q.phone))}" style="color:#0f172a">${escapeHtml(v)}</a>` : escapeHtml(v);
  const inner = `
        <p style="margin:0 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">Atacado</p>
        <h1 style="margin:0 0 12px;font-size:22px;color:#0f172a">Novo pedido de orçamento</h1>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows.map(([k, v]) => `<tr><td style="padding:6px 0;font-size:13px;color:#64748b;width:38%">${escapeHtml(k)}</td><td style="padding:6px 0;font-size:14px;color:#0f172a">${cell(k, v)}</td></tr>`).join('')}
        </table>
${lines.length > 0 ? `${emailLabel(`Peças escolhidas${extras?.discountPercent ? ` (desconto de ${extras.discountPercent}%)` : ''}`)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${lines.map((l) => `<tr><td style="padding:8px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#0f172a">${escapeHtml(l.name)}<br><span style="color:#64748b;font-size:12px">Tamanho ${escapeHtml(l.size)} · Qtd ${l.quantity}</span></td><td style="padding:8px 0;border-bottom:1px solid #e5e7eb;font-size:14px;color:#0f172a;text-align:right;white-space:nowrap">${brl(l.unitPrice * l.quantity)}</td></tr>`).join('')}<tr><td style="padding:10px 0 0;font-size:16px;font-weight:bold;color:#0f172a">Total estimado</td><td style="padding:10px 0 0;font-size:16px;font-weight:bold;color:#0f172a;text-align:right">${brl(extras?.estimatedTotal ?? 0)}</td></tr></table>` : ''}
${q.message ? `${emailLabel('Mensagem')}<p style="margin:0;font-size:14px;color:#0f172a;white-space:pre-line;line-height:1.5">${escapeHtml(q.message)}</p>` : ''}
        ${emailButton(adminUrl, 'Abrir no painel')}`;
  const html = emailLayout({ storeName: opts.storeName, baseUrl: opts.baseUrl, inner, footer: `Aviso automático de pedido de atacado em ${escapeHtml(opts.storeName)}.` });

  const text = [
    'Novo pedido de orçamento de atacado',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(lines.length > 0
      ? ['', `Peças escolhidas${extras?.discountPercent ? ` (desconto de ${extras.discountPercent}%)` : ''}:`, ...lines.map((l) => `- ${l.name} (${l.size}) x${l.quantity}: ${brl(l.unitPrice * l.quantity)}`), `Total estimado: ${brl(extras?.estimatedTotal ?? 0)}`]
      : []),
    ...(q.message ? ['', 'Mensagem:', q.message] : []),
    '',
    `Painel: ${adminUrl}`,
  ].join('\n');

  return { subject, html, text };
}
