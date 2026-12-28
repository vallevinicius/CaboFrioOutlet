import { Component, DestroyRef, DOCUMENT, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { SettingsService } from '../../services/settings.service';
import { AdminDashboard } from '../../components/admin/admin-dashboard/admin-dashboard';

@Component({
  selector: 'app-admin-page',
  imports: [AdminDashboard],
  templateUrl: './admin-page.html',
})
export class AdminPage {
  private settingsService = inject(SettingsService);
  private titleService = inject(Title);

  constructor() {
    // Fundo da página escuro só enquanto o painel está aberto: no celular, puxar para
    // atualizar estica a tela e mostra o fundo do <html>, que na loja é branco.
    const root = inject(DOCUMENT).documentElement;
    root.classList.add('admin-root');
    inject(DestroyRef).onDestroy(() => root.classList.remove('admin-root'));

    effect(() => {
      this.titleService.setTitle(`${this.settingsService.settings().storeName} | admin dashboard`);
    });
  }
}
