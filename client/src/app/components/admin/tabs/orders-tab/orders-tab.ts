import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AppImageDirective } from '../../../../directives/app-image.directive';
import { LucideAngularModule, ChevronDown, ChevronUp, Receipt, Clock, CircleCheckBig } from 'lucide-angular';
import { Order, OrderStatus } from '../../../../types/order';
import { ApiService } from '../../../../services/api.service';
import { ToastService } from '../../../../services/toast.service';
import { ApiError } from '../../../../services/api-error';
import { StatCard } from '../../stat-card/stat-card';
import { OrderDetails } from '../../order-details/order-details';
import { STATUS_LABELS, STATUS_STYLES, formatOrderPrice, formatOrderDate } from '../../../../utils/order-format';
import { AuthService } from '../../../../services/auth.service';
import { describePaymentFailure } from '../../../../utils/payment-failure';
import { isValidTrackingCode, needsStatusConfirm } from '../../../../utils/order-status-notify';

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = (
  Object.entries(STATUS_LABELS) as [OrderStatus, string][]
).map(([value, label]) => ({ value, label }));

@Component({
  selector: 'app-orders-tab',
  imports: [AppImageDirective, LucideAngularModule, StatCard, OrderDetails],
  templateUrl: './orders-tab.html',
})
export class OrdersTab implements OnInit {
  readonly describePaymentFailure = describePaymentFailure;
  private auth = inject(AuthService);
  /** Só "ver" na tela: os controles que gravam somem ou ficam desativados. */
  readonly canEdit = computed(() => this.auth.can('pedidos', 'edit'));
  private api = inject(ApiService);
  private toastService = inject(ToastService);

  readonly ChevronDown = ChevronDown;
  readonly ChevronUp = ChevronUp;
  readonly Receipt = Receipt;
  readonly Clock = Clock;
  readonly CircleCheckBig = CircleCheckBig;
  readonly statusOptions = STATUS_OPTIONS;
  readonly statusStyles = STATUS_STYLES;
  readonly formatPrice = formatOrderPrice;
  readonly formatDate = formatOrderDate;

  orders = signal<Order[]>([]);
  loading = signal(true);
  expandedId = signal<string | null>(null);

  /** Mudança para enviado, entregue ou cancelado aguardando confirmação (pode avisar o cliente). */
  pending = signal<{ order: Order; status: OrderStatus; select: HTMLSelectElement } | null>(null);
  trackingInput = signal('');
  notifyCustomer = signal(true);
  pendingError = signal('');
  readonly statusLabels = STATUS_LABELS;

  readonly stats = computed(() => {
    const orders = this.orders();
    return {
      total: orders.length,
      pendentes: orders.filter((o) => o.status === 'pendente').length,
      faturamento: Math.round(
        orders.filter((o) => o.status !== 'cancelado').reduce((sum, o) => sum + o.total, 0)
      ),
    };
  });

  ngOnInit(): void {
    this.api
      .get<Order[]>('/orders')
      .then((data) => this.orders.set(data))
      .catch((err) =>
        this.toastService.showToast('Erro ao carregar pedidos', err instanceof ApiError ? err.message : undefined)
      )
      .finally(() => this.loading.set(false));
  }

  toggleExpanded(orderId: string): void {
    this.expandedId.update((current) => (current === orderId ? null : orderId));
  }

  /** Escolha no seletor: status que avisam o cliente abrem a confirmação; os outros mudam direto. */
  onStatusSelect(order: Order, select: HTMLSelectElement): void {
    const status = select.value as OrderStatus;
    if (!needsStatusConfirm(order.status, status)) {
      void this.handleStatusChange(order, status);
      return;
    }
    this.trackingInput.set(order.trackingCode ?? '');
    this.notifyCustomer.set(true);
    this.pendingError.set('');
    this.pending.set({ order, status, select });
  }

  cancelPending(): void {
    const p = this.pending();
    if (p) p.select.value = p.order.status; // o seletor volta ao status de antes
    this.pending.set(null);
  }

  async confirmPending(event: Event): Promise<void> {
    event.preventDefault();
    const p = this.pending();
    if (!p) return;
    const tracking = this.trackingInput().trim();
    if (p.status === 'enviado' && !isValidTrackingCode(tracking)) {
      this.pendingError.set('Use só letras, números e hífen (até 40).');
      return;
    }
    this.pending.set(null);
    const ok = await this.handleStatusChange(p.order, p.status, {
      notifyCustomer: this.notifyCustomer(),
      ...(p.status === 'enviado' ? { trackingCode: tracking } : {}),
    });
    if (!ok) p.select.value = p.order.status;
    else if (this.notifyCustomer()) this.toastService.showToast('Status atualizado', `O cliente vai receber um e-mail avisando que o pedido foi ${STATUS_LABELS[p.status].toLowerCase()}.`, { variant: 'success' });
  }

  /** Devolve se a troca foi gravada (em erro, a lista volta ao que era). */
  async handleStatusChange(order: Order, status: OrderStatus, extra: { notifyCustomer?: boolean; trackingCode?: string } = {}): Promise<boolean> {
    const previous = this.orders();
    this.orders.update((prev) => prev.map((o) => (o.id === order.id ? { ...o, status } : o)));
    try {
      const updated = await this.api.patch<Order>(`/orders/${order.id}/status`, { status, ...extra });
      this.orders.update((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: updated.status, trackingCode: updated.trackingCode } : o)));
      return true;
    } catch (err) {
      this.orders.set(previous);
      this.toastService.showToast('Erro ao atualizar status', err instanceof ApiError ? err.message : undefined);
      return false;
    }
  }
}
