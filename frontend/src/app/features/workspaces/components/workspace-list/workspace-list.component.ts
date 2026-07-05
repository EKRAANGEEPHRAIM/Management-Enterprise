import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { WorkspacesStore } from '../../store/workspaces.store';

@Component({
  selector: 'app-workspace-list',
  standalone: true,
  imports: [FormsModule, RouterLink, DatePipe, HlmButtonImports, HlmCardImports, HlmInputImports, HlmSkeleton],
  template: `
    <div class="p-6 max-w-5xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold">Workspaces</h1>
      </div>

      <div class="flex gap-2 mb-6">
        <input hlmInput class="w-64" type="text" [(ngModel)]="name" placeholder="Nom du workspace" />
        <button hlmBtn (click)="create()" [disabled]="store.loading() || !name()">Nouveau</button>
      </div>

      @if (store.error()) {
        <p class="text-sm text-destructive mb-4">{{ store.error() }}</p>
      }

      @if (store.loading()) {
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          @for (i of [1, 2, 3]; track i) {
            <div hlmSkeleton class="h-32 rounded-lg"></div>
          }
        </div>
      } @else {
        <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          @for (workspace of store.workspaces(); track workspace.id) {
            <a [routerLink]="['/workspaces', workspace.id]" class="block">
              <section hlmCard class="h-full transition-shadow hover:shadow-md">
                <div hlmCardHeader>
                  <h3 hlmCardTitle>{{ workspace.name }}</h3>
                  <p hlmCardDescription>{{ workspace.description ?? 'Aucune description' }}</p>
                </div>
                <div hlmCardFooter>
                  <span class="text-xs text-muted-foreground">{{ workspace.createdAt | date: 'short' }}</span>
                </div>
              </section>
            </a>
          } @empty {
            <p class="text-muted-foreground col-span-full">Aucun workspace. Créez le premier.</p>
          }
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WorkspaceListComponent implements OnInit {
  readonly store = inject(WorkspacesStore);
  readonly name = signal('');

  ngOnInit() {
    this.store.load(undefined);
  }

  create() {
    const name = this.name().trim();
    if (!name) return;
    this.store.create({ name });
    this.name.set('');
  }
}
