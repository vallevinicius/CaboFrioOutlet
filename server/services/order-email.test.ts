import { describe, expect, it } from 'vitest';
import { EmailOrder, buildOrderConfirmationEmail, buildOrderStatusEmail, buildStoreNewSaleEmail, orderCode, paymentLabel } from './order-email.js';

const order: EmailOrder = {
  id: 'cmu4stwin0000nknffustupxu',
  customerName: 'Maria da Silva',
  total: 219.8,
  shippingCost: 19.9,
  shippingService: 'PAC',
  shippingStreet: 'Rua A',
  shippingNumber: '10',
  shippingComplement: null,
  shippingNeighborhood: 'Centro',
  shippingCity: 'Cabo Frio',
  shippingState: 'RJ',
  shippingCep: '28905000',
  paymentMethod: 'credit_card',
  installments: 3,
  items: [{ productName: 'Camisa Oversized', size: 'M', quantity: 2, unitPrice: 99.95 }],
};
const opts = { storeName: 'Cabo Frio Outlet', baseUrl: 'https://loja.com.br' };

describe('buildOrderConfirmationEmail', () => {
  it('monta assunto, itens, totais, pagamento e link do pedido', () => {
    const { subject, html, text } = buildOrderConfirmationEmail(order, opts);
    expect(subject).toBe(`Pedido #${orderCode(order.id)} confirmado | Cabo Frio Outlet`);
    expect(html).toContain('Oi, Maria!');
    expect(html).toContain('Camisa Oversized');
    expect(html).toContain('Cartão de crédito em 3x');
    expect(html).toContain('https://loja.com.br/minha-conta');
    expect(html).toContain('Rua A, 10');
    expect(text).toContain('Camisa Oversized (tam. M) x2');
    expect(text).toContain('Acompanhe em: https://loja.com.br/minha-conta');
  });
  it('frete grátis aparece como "Grátis"', () => {
    const { html, text } = buildOrderConfirmationEmail({ ...order, shippingCost: 0 }, opts);
    expect(html).toContain('Grátis');
    expect(text).toContain('Frete: Grátis');
  });
  it('escapa HTML em nome do cliente, produto e loja (sem XSS no e-mail)', () => {
    const evil = buildOrderConfirmationEmail(
      {
        ...order,
        customerName: '<img src=x onerror=alert(1)>',
        items: [{ productName: '<script>alert(1)</script>', size: '"M"', quantity: 1, unitPrice: 10 }],
      },
      { ...opts, storeName: '<b>Loja</b>' },
    );
    expect(evil.html).not.toContain('<script>');
    expect(evil.html).not.toContain('<img src=x');
    expect(evil.html).not.toContain('<b>Loja</b>');
    expect(evil.html).toContain('&lt;script&gt;');
  });
  it('sem endereço, omite o bloco de entrega', () => {
    const { html } = buildOrderConfirmationEmail(
      { ...order, shippingStreet: null, shippingNumber: null, shippingNeighborhood: null, shippingCity: null, shippingState: null, shippingCep: null },
      opts,
    );
    expect(html).not.toContain('>Entrega<');
  });
});

describe('helpers', () => {
  it('paymentLabel cobre Pix, débito, crédito à vista e desconhecido', () => {
    expect(paymentLabel('bank_transfer', null)).toBe('Pix');
    expect(paymentLabel('debit_card', null)).toBe('Cartão de débito');
    expect(paymentLabel('credit_card', 1)).toBe('Cartão de crédito');
    expect(paymentLabel(null, null)).toBe('Pagamento aprovado');
  });
  it('orderCode usa os 8 últimos caracteres em maiúsculas', () => {
    expect(orderCode('abcdefghijkl')).toBe('EFGHIJKL');
  });
});

describe('buildStoreNewSaleEmail (para a loja)', () => {
  const store = { storeName: 'Cabo Frio Outlet', baseUrl: 'https://loja.com.br' };
  const sale = { ...order, customerContact: 'maria@exemplo.com', customerPhone: '5522999990000' };

  it('assunto com código e total; corpo com cliente, contato, itens, entrega e link do painel', () => {
    const { subject, html, text } = buildStoreNewSaleEmail(sale, store);
    expect(subject).toBe(`Nova venda: pedido #${orderCode(order.id)} · R$ 219,80`);
    for (const piece of ['Maria da Silva', 'maria@exemplo.com', '(22) 99999-0000', 'https://wa.me/5522999990000', 'Camisa Oversized', 'Tamanho M · Qtd 2', 'Cartão de crédito em 3x', 'Rua A, 10', 'https://loja.com.br/admin']) {
      expect(html).toContain(piece);
    }
    expect(text).toContain('Maria da Silva');
    expect(text).toContain('(22) 99999-0000');
    expect(text).toContain('https://loja.com.br/admin');
  });

  it('escapa dados do cliente', () => {
    const { html } = buildStoreNewSaleEmail({ ...sale, customerName: '<img src=x onerror=alert(1)>' }, store);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x');
  });
});

describe('buildOrderStatusEmail (para o cliente)', () => {
  const base = { storeName: 'Cabo Frio Outlet', baseUrl: 'https://loja.com.br' };
  const code = orderCode(order.id);

  it('enviado com rastreio: código e link do Melhor Rastreio', () => {
    const { subject, html, text } = buildOrderStatusEmail(order, 'enviado', { ...base, trackingCode: 'AA123456789BR' });
    expect(subject).toBe(`Pedido #${code} enviado | Cabo Frio Outlet`);
    expect(html).toContain('Oi, Maria!');
    expect(html).toContain('AA123456789BR');
    expect(html).toContain('https://www.melhorrastreio.com.br/rastreio/AA123456789BR');
    expect(text).toContain('https://www.melhorrastreio.com.br/rastreio/AA123456789BR');
  });

  it('enviado sem rastreio: sem bloco de rastreio, com link do pedido', () => {
    const { html } = buildOrderStatusEmail(order, 'enviado', base);
    expect(html).not.toContain('melhorrastreio');
    expect(html).toContain('https://loja.com.br/minha-conta');
  });

  it('código de rastreio com caracteres estranhos vai codificado no link e escapado no texto', () => {
    const { html } = buildOrderStatusEmail(order, 'enviado', { ...base, trackingCode: '"><b>x' });
    expect(html).not.toContain('"><b>x');
    expect(html).toContain('rastreio/%22%3E%3Cb%3Ex');
  });

  it('entregue: agradece e, com Place ID, convida a avaliar no Google', () => {
    const { subject, html } = buildOrderStatusEmail(order, 'entregue', { ...base, googlePlaceId: 'ChIJ123' });
    expect(subject).toBe(`Pedido #${code} entregue | Cabo Frio Outlet`);
    expect(html).toContain('https://search.google.com/local/writereview?placeid=ChIJ123');
    expect(buildOrderStatusEmail(order, 'entregue', base).html).not.toContain('writereview');
  });

  it('cancelado: avisa e indica o contato da loja', () => {
    const { subject, html } = buildOrderStatusEmail(order, 'cancelado', { ...base, contactEmail: 'contato@loja.com.br' });
    expect(subject).toBe(`Pedido #${code} cancelado | Cabo Frio Outlet`);
    expect(html).toContain('cancelado');
    expect(html).toContain('contato@loja.com.br');
  });
});

describe('visual comum (logo da loja no topo)', () => {
  const logo = '<img src="https://loja.com.br/Logo%20Preto.png"';
  it('todos os e-mails de pedido usam a moldura com o logo', () => {
    const base = { storeName: 'Cabo Frio Outlet', baseUrl: 'https://loja.com.br' };
    const sale = { ...order, customerContact: 'm@e.com', customerPhone: '5522999990000' };
    const htmls = [
      buildOrderConfirmationEmail(order, base).html,
      buildStoreNewSaleEmail(sale, base).html,
      ...(['enviado', 'entregue', 'cancelado'] as const).map((s) => buildOrderStatusEmail(order, s, base).html),
    ];
    for (const html of htmls) {
      expect(html).toContain(logo);
      expect(html).toContain('border-bottom:4px solid #FFC700');
    }
  });
});
