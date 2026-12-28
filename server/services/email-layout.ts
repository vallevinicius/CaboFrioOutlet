/** Moldura e peças comuns de todos os e-mails da loja (cliente e loja). */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const cleanBase = (baseUrl: string) => baseUrl.trim().replace(/\/+$/, '');

/** Logo em PNG e URL absoluta: e-mail não carrega caminho relativo, e o Outlook não mostra WebP. */
export function logoUrl(baseUrl: string): string {
  return `${cleanBase(baseUrl)}/Logo%20Preto.png`;
}

export function emailLabel(text: string): string {
  return `<p style="margin:20px 0 4px;font-size:12px;color:#64748b;text-transform:uppercase;letter-spacing:1px">${text}</p>`;
}

export function emailButton(href: string, text: string): string {
  return `<p style="margin:24px 0 0"><a href="${escapeHtml(href)}" style="display:inline-block;background:#FFC700;color:#000000;text-decoration:none;font-weight:bold;font-size:13px;padding:12px 20px;border-radius:2px;text-transform:uppercase">${text}</a></p>`;
}

/**
 * Topo branco com o logo (o logo é preto) e a linha amarela da marca, como o cabeçalho do site.
 * O nome da loja vai no alt: aparece no lugar do logo quando o app de e-mail bloqueia imagens.
 */
export function emailLayout(opts: { storeName: string; baseUrl: string; inner: string; footer: string }): string {
  const site = cleanBase(opts.baseUrl);
  const name = escapeHtml(opts.storeName);
  return `<!doctype html>
<html lang="pt-BR"><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:4px">
      <tr><td style="background:#ffffff;padding:16px 24px;border-bottom:4px solid #FFC700;border-radius:4px 4px 0 0">
        <a href="${escapeHtml(site)}" style="text-decoration:none"><img src="${escapeHtml(logoUrl(site))}" width="80" height="60" alt="${name}" style="display:block;border:0;font-size:16px;font-weight:bold;color:#0f172a"></a>
      </td></tr>
      <tr><td style="padding:24px">${opts.inner}</td></tr>
      <tr><td style="padding:16px 24px;border-top:1px solid #e5e7eb;font-size:12px;color:#94a3b8">${opts.footer}</td></tr>
    </table>
  </td></tr></table>
</body></html>`;
}

/** DDD + número: fixo tem 10 dígitos; celular tem 11 e sempre o 9 logo depois do DDD. */
const isBrLocal = (d: string) => d.length === 10 || (d.length === 11 && d[2] === '9');

/** Só os dígitos, com o 55 do Brasil na frente quando o número é brasileiro sem o código do país. */
function withCountry(digits: string): string {
  const d = digits.replace(/\D/g, '');
  return isBrLocal(d) ? `55${d}` : d;
}

/** "(22) 99999-1234"; número fora do padrão brasileiro aparece como veio, com "+". */
export function formatPhoneBR(digits: string): string {
  const d = withCountry(digits);
  const local = d.startsWith('55') && isBrLocal(d.slice(2)) ? d.slice(2) : '';
  if (local.length === 11) return `(${local.slice(0, 2)}) ${local.slice(2, 7)}-${local.slice(7)}`;
  if (local.length === 10) return `(${local.slice(0, 2)}) ${local.slice(2, 6)}-${local.slice(6)}`;
  return `+${d}`;
}

export function whatsappUrl(digits: string): string {
  return `https://wa.me/${withCountry(digits)}`;
}
