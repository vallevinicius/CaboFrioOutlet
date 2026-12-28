import { PrismaClient } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockDeep, mockReset } from 'vitest-mock-extended';

const prismaMock = vi.hoisted(() => ({ current: null as unknown }));
vi.mock('../db', async () => {
  const { mockDeep } = await import('vitest-mock-extended');
  prismaMock.current = mockDeep();
  return { prisma: prismaMock.current };
});
const sendEmail = vi.hoisted(() => vi.fn());
vi.mock('./email', () => ({ sendEmail }));

import { notifyOrderConfirmed, notifyOrderStatus } from './order-notifications.js';

const prisma = () => prismaMock.current as ReturnType<typeof mockDeep<PrismaClient>>;
const order = {
  id: 'cmu4stwin0000nknffustupxu',
  customerName: 'Maria da Silva',
  customerContact: 'maria@exemplo.com',
  customerPhone: '5522999990000',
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
  trackingCode: 'AA123456789BR',
  items: [{ productName: 'Camisa', size: 'M', quantity: 1, unitPrice: 199.9 }],
};
const settings = { storeName: 'Cabo Frio Outlet', contactEmail: 'loja@cabofriooutlet.com.br', notificationEmail: '', googlePlaceId: 'ChIJ1' };

beforeEach(() => {
  mockReset(prisma());
  sendEmail.mockReset();
  sendEmail.mockResolvedValue({ sent: true });
  prisma().order.findUnique.mockResolvedValue(order as never);
  prisma().settings.findUnique.mockResolvedValue(settings as never);
  vi.stubEnv('SITE_URL', 'https://cabofriooutlet.com.br');
  vi.stubEnv('ADMIN_EMAIL', 'admin@cabofriooutlet.com.br');
});
afterEach(() => vi.unstubAllEnvs());

const sentTo = () => sendEmail.mock.calls.map((c) => [c[0].to, c[0].subject, c[0].idempotencyKey]);

describe('notifyOrderConfirmed', () => {
  it('avisa o cliente e a loja, cada um com sua chave de idempotência', async () => {
    await notifyOrderConfirmed(order.id);
    expect(sentTo()).toEqual([
      ['maria@exemplo.com', expect.stringContaining('confirmado'), `order-confirmation/${order.id}`],
      ['loja@cabofriooutlet.com.br', expect.stringContaining('Nova venda'), `order-paid-store/${order.id}`],
    ]);
    expect(sendEmail.mock.calls[1][0].html).toContain('https://cabofriooutlet.com.br/admin');
  });

  it('com o e-mail dos avisos preenchido, a venda vai para ele (não para o de contato)', async () => {
    prisma().settings.findUnique.mockResolvedValue({ ...settings, notificationEmail: 'avisos@cabofriooutlet.com.br' } as never);
    await notifyOrderConfirmed(order.id);
    expect(sendEmail.mock.calls[1][0].to).toBe('avisos@cabofriooutlet.com.br');
  });

  it('sem e-mail dos avisos nem de contato, só o cliente recebe — nunca o ADMIN_EMAIL', async () => {
    prisma().settings.findUnique.mockResolvedValue({ ...settings, contactEmail: '' } as never);
    await notifyOrderConfirmed(order.id);
    expect(sentTo().map((s) => s[0])).toEqual(['maria@exemplo.com']);
  });

  it('erro no envio nunca lança', async () => {
    sendEmail.mockRejectedValue(new Error('Resend fora do ar'));
    await expect(notifyOrderConfirmed(order.id)).resolves.toBeUndefined();
  });
});

describe('notifyOrderStatus', () => {
  it('enviado: e-mail para o cliente com o rastreio e chave por status', async () => {
    await notifyOrderStatus(order.id, 'enviado');
    expect(sentTo()).toEqual([['maria@exemplo.com', expect.stringContaining('enviado'), `order-status/${order.id}/enviado`]]);
    expect(sendEmail.mock.calls[0][0].html).toContain('melhorrastreio.com.br/rastreio/AA123456789BR');
  });

  it('entregue: com o Place ID das Configurações, convida a avaliar no Google', async () => {
    await notifyOrderStatus(order.id, 'entregue');
    expect(sendEmail.mock.calls[0][0].html).toContain('writereview?placeid=ChIJ1');
  });

  it('cancelado: leva o e-mail de contato da loja', async () => {
    await notifyOrderStatus(order.id, 'cancelado');
    expect(sendEmail.mock.calls[0][0].html).toContain('loja@cabofriooutlet.com.br');
  });

  it('pedido inexistente ou erro: não envia e não lança', async () => {
    prisma().order.findUnique.mockResolvedValue(null);
    await notifyOrderStatus('nao', 'enviado');
    expect(sendEmail).not.toHaveBeenCalled();
    prisma().order.findUnique.mockRejectedValue(new Error('banco caiu'));
    await expect(notifyOrderStatus('x', 'enviado')).resolves.toBeUndefined();
  });
});
