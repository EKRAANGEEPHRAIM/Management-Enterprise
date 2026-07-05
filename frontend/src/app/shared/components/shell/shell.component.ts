import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { RealtimeService } from '../../../core/services/realtime.service';
import { AuthStore } from '../../../core/store/auth.store';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, HlmButtonImports],
  template: `
    <div class="flex h-screen bg-background">
      <aside class="w-64 border-r bg-card flex flex-col">
        <div class="p-4 border-b">
          <a routerLink="/" class="text-lg font-semibold tracking-tight">Project SaaS</a>
        </div>

        <nav class="flex-1 overflow-auto p-4 space-y-2">
          <a routerLink="/workspaces" class="flex items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-accent">
            Workspaces
          </a>
        </nav>

        <div class="border-t p-4">
          <div class="text-sm text-muted-foreground mb-2">
            {{ store.user()?.email ?? 'Utilisateur' }}
          </div>
          <button hlmBtn variant="outline" class="w-full" (click)="logout()">Déconnexion</button>
        </div>
      </aside>

      <main class="flex-1 overflow-auto">
        <router-outlet />
      </main>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellComponent {
  private readonly router = inject(Router);
  private readonly realtime = inject(RealtimeService);
  readonly store = inject(AuthStore);

  constructor() {
    effect(() => {
      const user = this.store.user();
      if (user) {
        this.realtime.connect(user.id);
      }
    });
  }

  logout() {
    this.store.logout();
    this.router.navigate(['/auth/login']);
  }
}
