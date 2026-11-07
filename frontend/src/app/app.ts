import {
  Component,
  computed,
  effect,
  inject,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import {
  LucideBarChart3,
  LucideBriefcase,
  LucideLayoutGrid,
  LucideLogOut,
  LucideSparkles,
  LucideUsers,
} from '@lucide/angular';
import { AuthService } from './core/services/auth.service';
import { WorkspaceService } from './core/services/workspace.service';
import { WorkspaceStore } from './state/workspace.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideBarChart3,
    LucideBriefcase,
    LucideLayoutGrid,
    LucideLogOut,
    LucideSparkles,
    LucideUsers,
  ],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.css',
})
export class App {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly workspaceService = inject(WorkspaceService);
  private readonly workspaceStore = inject(WorkspaceStore);

  readonly currentUrl = signal(this.router.url);
  readonly currentUser = this.authService.currentUser;

  /** Pages sans barre latérale : accueil public et authentification */
  readonly isBareRoute = computed(() => {
    const path = this.currentUrl().split(/[?#]/)[0];
    return path === '/' || path === '' || path.startsWith('/auth');
  });
  readonly workspaceId = computed(() => {
    const match = this.currentUrl().match(/\/w\/([^\/]+)/);
    return match?.[1] ?? null;
  });
  readonly workspace = this.workspaceStore.selectedWorkspace;
  readonly workspaceName = computed(() => this.workspace()?.name ?? 'Mon espace');

  readonly userInitial = computed(() =>
    (
      this.currentUser()?.name?.charAt(0) ??
      this.currentUser()?.email?.charAt(0) ??
      'U'
    ).toUpperCase(),
  );

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.currentUrl.set(event.url));

    effect(() => {
      const id = this.workspaceId();
      if (id && this.workspace()?.id !== id) {
        this.loadWorkspace(id);
      }
    });
  }

  logout(): void {
    this.authService.logout();
  }

  private loadWorkspace(id: string): void {
    this.workspaceService.findOne(id).subscribe({
      next: (ws) => this.workspaceStore.select(ws),
      error: () => {
        this.workspaceStore.select(null);
        void this.router.navigate(['/workspaces']);
      },
    });
  }
}
