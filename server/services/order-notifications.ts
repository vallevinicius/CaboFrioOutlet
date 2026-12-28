import { prisma } from '../db.js';
import { sendEmail } from './email.js';
import { storeNotificationEmail } from './store-email.js';
import { NotifiedStatus, buildOrderConfirmationEmail, buildOrderStatusEmail, buildStoreNewSaleEmail } from './order-email.js';

const siteUrl = () => (process.env.SITE_URL ?? '').trim().replace(/\/+$/, '') || 'http://localhost:3003';

/**
 * Pagamento confirmado: avisa o cliente e a loja. Deve ser chamado só na transição
 * pendente → confirmado (garante um único e-mail por pedido). Nunca lança.
 */
export async function notifyOrderConfirmed(orderId: string): Promise<void> {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return;
    const settings = await prisma.settings.findUnique({ where: { id: 1 }, select: { storeName: true, contactEmail: true, notificationEmail: true } });
    const storeName = settings?.storeName ?? 'Cabo Frio Outlet';
    const baseUrl = siteUrl();

    const email = buildOrderConfirmationEmail(order, { storeName, baseUrl });
    const result = await sendEmail({
      to: order.customerContact,
      ...email,
      idempotencyKey: `order-confirmation/${order.id}`,
    });
    if (!result.sent) console.warn(`E-mail do pedido ${order.id} não enviado: ${result.reason}`);

    // Aviso para a loja: e-mail dos avisos (Configurações); vazio, o de contato.
    const storeEmail = storeNotificationEmail(settings);
    if (!storeEmail) return;
    const sale = buildStoreNewSaleEmail(order, { storeName, baseUrl });
    const storeResult = await sendEmail({ to: storeEmail, ...sale, idempotencyKey: `order-paid-store/${order.id}` });
    if (!storeResult.sent) console.warn(`Aviso de venda do pedido ${order.id} não enviado: ${storeResult.reason}`);
  } catch (err) {
    console.error('Erro ao notificar pedido confirmado:', err instanceof Error ? err.message : err);
  }
}

/** Pedido enviado, entregue ou cancelado no painel: avisa o cliente. Nunca lança. */
export async function notifyOrderStatus(orderId: string, status: NotifiedStatus): Promise<void> {
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return;
    const settings = await prisma.settings.findUnique({
      where: { id: 1 },
      select: { storeName: true, contactEmail: true, googlePlaceId: true },
    });
    const email = buildOrderStatusEmail(order, status, {
      storeName: settings?.storeName ?? 'Cabo Frio Outlet',
      baseUrl: siteUrl(),
      trackingCode: order.trackingCode,
      googlePlaceId: settings?.googlePlaceId || undefined,
      contactEmail: settings?.contactEmail || undefined,
    });
    const result = await sendEmail({ to: order.customerContact, ...email, idempotencyKey: `order-status/${order.id}/${status}` });
    if (!result.sent) console.warn(`E-mail de "${status}" do pedido ${order.id} não enviado: ${result.reason}`);
  } catch (err) {
    console.error('Erro ao notificar mudança de status:', err instanceof Error ? err.message : err);
  }
}
