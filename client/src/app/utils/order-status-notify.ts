import { OrderStatus } from '../types/order';

/** Mesmos status que mandam e-mail no servidor (server/routes/orders.ts). */
const NOTIFIED: OrderStatus[] = ['enviado', 'entregue', 'cancelado'];

/** A mudança pode avisar o cliente: o painel confirma antes (rastreio e "avisar por e-mail"). */
export function needsStatusConfirm(from: OrderStatus, to: OrderStatus): boolean {
  return from !== to && NOTIFIED.includes(to);
}

/** Mesma regra do servidor: letras, números e hífen, até 40. Vazio limpa o código. */
export function isValidTrackingCode(code: string): boolean {
  return /^[A-Za-z0-9-]{0,40}$/.test(code.trim());
}

/** Mesmo link do e-mail (server/services/order-email.ts). */
export function trackingUrl(code: string): string {
  return `https://www.melhorrastreio.com.br/rastreio/${encodeURIComponent(code)}`;
}
