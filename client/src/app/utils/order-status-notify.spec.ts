import { describe, expect, it } from 'vitest';
import { isValidTrackingCode, needsStatusConfirm, trackingUrl } from './order-status-notify';

describe('needsStatusConfirm', () => {
  it('enviado, entregue e cancelado pedem confirmação (podem avisar o cliente)', () => {
    expect(needsStatusConfirm('confirmado', 'enviado')).toBe(true);
    expect(needsStatusConfirm('enviado', 'entregue')).toBe(true);
    expect(needsStatusConfirm('pendente', 'cancelado')).toBe(true);
  });
  it('pendente/confirmado ou o mesmo status mudam direto', () => {
    expect(needsStatusConfirm('pendente', 'confirmado')).toBe(false);
    expect(needsStatusConfirm('enviado', 'enviado')).toBe(false);
  });
});

describe('rastreio', () => {
  it('aceita letras, números e hífen até 40, e vazio', () => {
    expect(isValidTrackingCode('AA123456789BR')).toBe(true);
    expect(isValidTrackingCode(' me-123 ')).toBe(true);
    expect(isValidTrackingCode('')).toBe(true);
    expect(isValidTrackingCode('<script>')).toBe(false);
    expect(isValidTrackingCode('A'.repeat(41))).toBe(false);
  });
  it('link do Melhor Rastreio, igual ao do e-mail', () => {
    expect(trackingUrl('AA123456789BR')).toBe('https://www.melhorrastreio.com.br/rastreio/AA123456789BR');
  });
});
