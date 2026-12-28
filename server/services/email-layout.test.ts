import { describe, expect, it } from 'vitest';
import { emailButton, emailLayout, formatPhoneBR, logoUrl, whatsappUrl } from './email-layout.js';

describe('emailLayout', () => {
  const html = emailLayout({ storeName: 'Cabo Frio Outlet', baseUrl: 'https://cabofriooutlet.com.br/', inner: '<p>oi</p>', footer: 'Rodapé' });

  it('topo branco com o logo da loja (URL absoluta) e o nome como texto alternativo', () => {
    expect(html).toContain('<img src="https://cabofriooutlet.com.br/Logo%20Preto.png" width="80" height="60" alt="Cabo Frio Outlet"');
    expect(html).toContain('border-bottom:4px solid #FFC700');
    expect(html).not.toContain('background:#0f172a');
  });

  it('logo aponta para o site; conteúdo e rodapé entram no corpo', () => {
    expect(html).toContain('<a href="https://cabofriooutlet.com.br"');
    expect(html).toContain('<p>oi</p>');
    expect(html).toContain('Rodapé');
  });

  it('escapa o nome da loja', () => {
    expect(emailLayout({ storeName: '<b>X</b>', baseUrl: 'https://x.com', inner: '', footer: '' })).toContain('alt="&lt;b&gt;X&lt;/b&gt;"');
  });

  it('logoUrl tira a barra final', () => {
    expect(logoUrl('https://loja.com.br/')).toBe('https://loja.com.br/Logo%20Preto.png');
  });
});

describe('emailButton', () => {
  it('amarelo, em maiúsculas e com link escapado', () => {
    const b = emailButton('https://x.com/?a=1&b="2"', 'Abrir');
    expect(b).toContain('background:#FFC700');
    expect(b).toContain('text-transform:uppercase');
    expect(b).toContain('href="https://x.com/?a=1&amp;b=&quot;2&quot;"');
  });
});

describe('telefone', () => {
  it('formata celular e fixo com DDD (com ou sem 55 na frente)', () => {
    expect(formatPhoneBR('5522999991234')).toBe('(22) 99999-1234');
    expect(formatPhoneBR('22999991234')).toBe('(22) 99999-1234');
    expect(formatPhoneBR('552233334444')).toBe('(22) 3333-4444');
  });
  it('número fora do padrão aparece como veio, com +', () => {
    expect(formatPhoneBR('14155552671')).toBe('+14155552671');
  });
  it('link do WhatsApp sempre com o 55 do Brasil', () => {
    expect(whatsappUrl('5522999991234')).toBe('https://wa.me/5522999991234');
    expect(whatsappUrl('22999991234')).toBe('https://wa.me/5522999991234');
  });
});
