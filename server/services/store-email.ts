/**
 * Para onde vão os avisos da loja (venda paga, pedido de atacado): o e-mail de
 * Admin → Configurações → "E-mail que recebe os avisos da loja"; vazio, o e-mail de contato.
 * Nunca o e-mail da conta de admin: quem cuida dos pedidos pode ser outra pessoa.
 */
export function storeNotificationEmail(settings: { notificationEmail?: string | null; contactEmail?: string | null } | null): string | null {
  return settings?.notificationEmail?.trim() || settings?.contactEmail?.trim() || null;
}
