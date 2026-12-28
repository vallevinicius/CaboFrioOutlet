import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { LucideAngularModule, Plus, X, ArrowUp, ArrowDown } from 'lucide-angular';
import { SettingsService } from '../../../../services/settings.service';
import { ToastService } from '../../../../services/toast.service';
import { ApiError } from '../../../../services/api-error';
import { formatCep } from '../../../../utils/cep';
import { formatPhone } from '../../../../utils/phone';
import { moveItem } from '../../../../utils/text';
import { OpeningHoursRow } from '../../../../types/settings';
import { AuthService } from '../../../../services/auth.service';
import { MelhorEnvioCard } from '../../melhor-envio-card/melhor-envio-card';
import { ApiService } from '../../../../services/api.service';

@Component({
  selector: 'app-settings-tab',
  imports: [LucideAngularModule, MelhorEnvioCard],
  templateUrl: './settings-tab.html',
})
export class SettingsTab implements OnInit {
  private auth = inject(AuthService);
  /** Só "ver" na tela: os controles que gravam somem ou ficam desativados. */
  readonly canEdit = computed(() => this.auth.can('configuracoes', 'edit'));
  private settingsService = inject(SettingsService);
  private toastService = inject(ToastService);
  private api = inject(ApiService);

  readonly Plus = Plus;
  readonly X = X;
  readonly ArrowUp = ArrowUp;
  readonly ArrowDown = ArrowDown;

  storeName = signal('');
  threshold = signal('');
  shippingFee = signal('');
  originCep = signal('');
  melhorEnvioSandbox = signal(true);
  /** Sobe a cada salvamento para o cartão da Melhor Envio reler o estado (trocar o modo desconecta). */
  saveCount = signal(0);
  messages = signal<string[]>([]);
  messageInput = signal('');
  brands = signal<string[]>([]);
  brandInput = signal('');
  whatsapp = signal('');
  contactEmail = signal('');
  /** Quem recebe os avisos de venda e de atacado (não aparece no site). */
  notificationEmail = signal('');
  /** Só grava o campo se ele foi lido: falha na leitura não pode apagar o e-mail salvo. */
  private notificationLoaded = false;
  openingHours = signal<OpeningHoursRow[]>([]);
  googlePlaceId = signal('');
  wholesaleMinPieces = signal('10');
  wholesaleNotes = signal('');
  /** Texto digitado; convertido para número só ao salvar. */
  wholesaleTiers = signal<{ minPieces: string; discountPercent: string }[]>([]);
  gaMeasurementId = signal('');
  metaPixelId = signal('');
  tickerMessages = signal<string[]>([]);
  tickerInput = signal('');
  storyTitle = signal('');
  storyBody = signal('');
  saving = signal(false);

  ngOnInit(): void {
    const settings = this.settingsService.settings();
    this.storeName.set(settings.storeName);
    this.threshold.set(String(settings.freeShippingThreshold));
    this.shippingFee.set(String(settings.shippingFee));
    this.originCep.set(formatCep(settings.originCep));
    this.melhorEnvioSandbox.set(settings.melhorEnvioSandbox);
    this.messages.set(settings.announcementMessages);
    this.brands.set(settings.brands);
    // O número é salvo com DDI 55; no campo mostramos só DDD + número.
    this.whatsapp.set(formatPhone(settings.whatsapp.replace(/^55/, '')));
    this.contactEmail.set(settings.contactEmail);
    // Fica fora das configurações públicas: vem de uma rota só do painel.
    this.api
      .get<{ notificationEmail: string }>('/settings/private')
      .then((p) => {
        this.notificationEmail.set(p.notificationEmail);
        this.notificationLoaded = true;
      })
      .catch(() => {});
    this.openingHours.set(settings.openingHours.map((row) => ({ ...row })));
    this.googlePlaceId.set(settings.googlePlaceId);
    this.wholesaleMinPieces.set(String(settings.wholesaleMinPieces));
    this.wholesaleNotes.set(settings.wholesaleNotes);
    this.wholesaleTiers.set(settings.wholesaleTiers.map((t) => ({ minPieces: String(t.minPieces), discountPercent: String(t.discountPercent) })));
    this.gaMeasurementId.set(settings.gaMeasurementId);
    this.metaPixelId.set(settings.metaPixelId);
    this.tickerMessages.set([...settings.tickerMessages]);
    this.storyTitle.set(settings.storyTitle);
    this.storyBody.set(settings.storyBody);
  }

  addTier(): void {
    this.wholesaleTiers.update((prev) => [...prev, { minPieces: '', discountPercent: '' }]);
  }

  removeTier(index: number): void {
    this.wholesaleTiers.update((prev) => prev.filter((_, i) => i !== index));
  }

  updateTier(index: number, field: 'minPieces' | 'discountPercent', value: string): void {
    this.wholesaleTiers.update((prev) => prev.map((t, i) => (i === index ? { ...t, [field]: value } : t)));
  }

  addTickerMessage(): void {
    const value = this.tickerInput().trim();
    if (value && !this.tickerMessages().includes(value)) {
      this.tickerMessages.update((prev) => [...prev, value]);
    }
    this.tickerInput.set('');
  }

  removeTickerMessage(index: number): void {
    this.tickerMessages.update((prev) => prev.filter((_, i) => i !== index));
  }

  moveTickerMessage(index: number, direction: -1 | 1): void {
    this.tickerMessages.update((prev) => moveItem(prev, index, direction));
  }

  onTickerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addTickerMessage();
    }
  }

  onWhatsappInput(value: string): void {
    this.whatsapp.set(formatPhone(value));
  }

  addHoursRow(): void {
    this.openingHours.update((prev) => [...prev, { label: '', hours: '' }]);
  }

  removeHoursRow(index: number): void {
    this.openingHours.update((prev) => prev.filter((_, i) => i !== index));
  }

  updateHoursRow(index: number, field: keyof OpeningHoursRow, value: string): void {
    this.openingHours.update((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  }

  onOriginCepInput(value: string): void {
    this.originCep.set(formatCep(value));
  }

  addMessage(): void {
    const value = this.messageInput().trim();
    if (!value) return;
    this.messages.update((prev) => [...prev, value]);
    this.messageInput.set('');
  }

  removeMessage(index: number): void {
    this.messages.update((prev) => prev.filter((_, i) => i !== index));
  }

  onMessageInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addMessage();
    }
  }

  addBrand(): void {
    const value = this.brandInput().trim();
    if (!value || this.brands().includes(value)) {
      this.brandInput.set('');
      return;
    }
    this.brands.update((prev) => [...prev, value]);
    this.brandInput.set('');
  }

  removeBrand(index: number): void {
    this.brands.update((prev) => prev.filter((_, i) => i !== index));
  }

  onBrandInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.addBrand();
    }
  }

  async handleSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const current = this.settingsService.settings();
    const thresholdNum = parseFloat(this.threshold().replace(',', '.'));
    const shippingFeeNum = parseFloat(this.shippingFee().replace(',', '.'));

    this.saving.set(true);
    try {
      await this.settingsService.updateSettings({
        storeName: this.storeName().trim() || current.storeName,
        freeShippingThreshold: thresholdNum > 0 ? thresholdNum : current.freeShippingThreshold,
        shippingFee: shippingFeeNum >= 0 ? shippingFeeNum : current.shippingFee,
        originCep: this.originCep().replace(/\D/g, ''),
        melhorEnvioSandbox: this.melhorEnvioSandbox(),
        announcementMessages: this.messages(),
        brands: this.brands(),
        whatsapp: this.whatsapp().replace(/\D/g, ''),
        contactEmail: this.contactEmail().trim(),
        ...(this.notificationLoaded ? { notificationEmail: this.notificationEmail().trim() } : {}),
        openingHours: this.openingHours(),
        googlePlaceId: this.googlePlaceId().trim(),
        wholesaleMinPieces: Math.max(1, parseInt(this.wholesaleMinPieces(), 10) || current.wholesaleMinPieces),
        wholesaleNotes: this.wholesaleNotes().trim(),
        wholesaleTiers: this.wholesaleTiers()
          .filter((t) => t.minPieces.trim() !== '' || t.discountPercent.trim() !== '')
          .map((t) => ({ minPieces: Number(t.minPieces), discountPercent: Number(t.discountPercent.replace(',', '.')) })),
        gaMeasurementId: this.gaMeasurementId().trim(),
        metaPixelId: this.metaPixelId().trim(),
        tickerMessages: this.tickerMessages(),
        storyTitle: this.storyTitle().trim(),
        storyBody: this.storyBody().trim(),
      });
      this.saveCount.update((n) => n + 1);
      this.toastService.showToast('Configurações salvas!', 'As alterações já estão valendo na loja.');
    } catch (err) {
      this.toastService.showToast(
        'Erro ao salvar configurações',
        err instanceof ApiError ? err.message : undefined
      );
    } finally {
      this.saving.set(false);
    }
  }
}
