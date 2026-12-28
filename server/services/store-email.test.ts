import { describe, expect, it } from 'vitest';
import { storeNotificationEmail } from './store-email.js';

describe('storeNotificationEmail (para onde vão os avisos da loja)', () => {
  it('usa o e-mail dos avisos quando preenchido', () => {
    expect(storeNotificationEmail({ notificationEmail: 'avisos@loja.com.br', contactEmail: 'contato@loja.com.br' })).toBe('avisos@loja.com.br');
  });
  it('vazio, cai no e-mail de contato da loja', () => {
    expect(storeNotificationEmail({ notificationEmail: '  ', contactEmail: 'contato@loja.com.br' })).toBe('contato@loja.com.br');
  });
  it('os dois vazios (ou sem configurações): ninguém recebe — nunca o e-mail da conta de admin', () => {
    expect(storeNotificationEmail({ notificationEmail: '', contactEmail: '' })).toBeNull();
    expect(storeNotificationEmail(null)).toBeNull();
  });
});
