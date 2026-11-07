import {
  Component,
  effect,
  inject,
  input,
  OnInit,
  signal,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  LucideArrowLeft,
  LucideBarChart3,
  LucideLayoutGrid,
  LucideLogOut,
  LucideMessageSquare,
  LucideUsers,
} from '@lucide/angular';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { WorkspaceStore } from '../../../state/workspace.store';
import { AuthService } from '../../../core/services/auth.service';
import type { Workspace } from '../../../core/models/workspace.models';

@Component({
  selector: 'app-workspace-shell',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideArrowLeft,
    LucideBarChart3,
    LucideLayoutGrid,
    LucideMessageSquare,
    LucideUsers,
    LucideLogOut,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="flex h-screen w-screen overflow-hidden bg-bg-base">
      <aside class="w-64 flex flex-col border-r border-border-subtle bg-bg-surface">
        <div class="p-4 border-b border-border-subtle">
          <a
            routerLink="/w"
            class="flex items-center gap-2 text-zinc-400 hover:text-white transition text-sm"
          >
            <svg lucideArrowLeft class="w-4 h-4"></svg>
            Espaces de travail
          </a>
        </div>

        <div class="p-4">
          <div class="mb-6">
            <div
              class="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-semibold mb-3"
            >
              {{ workspace()?.name?.charAt(0)?.toUpperCase() ?? 'W' }}
            </div>
            <h2 class="text-white font-medium truncate">{{ workspace()?.name ?? 'Workspace' }}</h2>
            <p class="text-zinc-500 text-xs truncate">{{ workspace()?.slug }}</p>
          </div>

          <nav class="space-y-1">
            <a
              [routerLink]="['/w', workspaceId(), 'dashboard']"
              routerLinkActive="bg-bg-card text-white"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-bg-card hover:text-white transition"
            >
              <svg lucideBarChart3 class="w-[18px] h-[18px]"></svg>
              Dashboard
            </a>
            <a
              [routerLink]="['/w', workspaceId(), 'boards']"
              routerLinkActive="bg-bg-card text-white"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-bg-card hover:text-white transition"
            >
              <svg lucideLayoutGrid class="w-[18px] h-[18px]"></svg>
              Boards
            </a>
            <a
              [routerLink]="['/w', workspaceId(), 'members']"
              routerLinkActive="bg-bg-card text-white"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-bg-card hover:text-white transition"
            >
              <svg lucideUsers class="w-[18px] h-[18px]"></svg>
              Membres
            </a>
            <a
              [routerLink]="['/w', workspaceId(), 'chat']"
              routerLinkActive="bg-bg-card text-white"
              class="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-400 hover:bg-bg-card hover:text-white transition"
            >
              <svg lucideMessageSquare class="w-[18px] h-[18px]"></svg>
              AI Chat
            </a>
          </nav>
        </div>

        <div class="mt-auto p-4 border-t border-border-subtle">
          <div class="flex items-center gap-3">
            <div
              class="h-8 w-8 rounded-full bg-zinc-700 flex items-center justify-center text-xs font-medium text-white"
            >
              {{ currentUser()?.name?.charAt(0)?.toUpperCase() ?? 'U' }}
            </div>
            <div class="min-w-0">
              <p class="text-sm font-medium text-white truncate">{{ currentUser()?.name }}</p>
              <p class="text-xs text-zinc-500 truncate">{{ currentUser()?.email }}</p>
            </div>
          </div>
          <button
            (click)="logout()"
            class="mt-3 w-full flex items-center justify-center gap-2 rounded-lg border border-border-subtle bg-bg-card px-3 py-2 text-xs font-medium text-zinc-400 hover:text-white transition"
          >
            <svg lucideLogOut class="w-3.5 h-3.5"></svg>
            Déconnexion
          </button>
        </div>
      </aside>

      <main class="flex-1 overflow-hidden">
        <router-outlet />
      </main>
    </div>
  `,
})
export class WorkspaceShellComponent implements OnInit {
  readonly workspaceId = input.required<string>();

  private readonly workspaceService = inject(WorkspaceService);
  private readonly workspaceStore = inject(WorkspaceStore);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  readonly workspace = signal<Workspace | null>(null);
  readonly currentUser = this.authService.currentUser;

  constructor() {
    effect(() => {
      const id = this.workspaceId();
      if (id) {
        this.loadWorkspace(id);
      }
    });
  }

  ngOnInit(): void {
    const id = this.workspaceId();
    if (id) {
      this.loadWorkspace(id);
    }
  }

  private loadWorkspace(id: string): void {
    this.workspaceService.findOne(id).subscribe({
      next: (workspace) => {
        this.workspace.set(workspace);
        this.workspaceStore.select(workspace);
      },
      error: () => {
        void this.router.navigate(['/w']);
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
