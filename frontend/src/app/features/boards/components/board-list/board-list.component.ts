import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSkeleton } from '@spartan-ng/helm/skeleton';
import { BoardsStore } from '../../store/boards.store';

@Component({
  selector: 'app-board-list',
  standalone: true,
  imports: [FormsModule, RouterLink, HlmButtonImports, HlmCardImports, HlmInputImports, HlmSkeleton],
  template: `
    <div class="p-6 max-w-5xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <h1 class="text-2xl font-bold">Boards</h1>
      </div>

      <div class="flex gap-2 mb-6">
        <input hlmInput class="w-64" type="text" [(ngModel)]="name" placeholder="Nom du board" />
        <button hlmBtn (click)="create()" [disabled]="store.loading() || !name()">Nouveau board</button>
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
          @for (board of store.boards(); track board.id) {
            <a [routerLink]="['/workspaces', workspaceId(), board.id]" class="block">
              <section hlmCard class="h-full transition-shadow hover:shadow-md">
                <div hlmCardHeader>
                  <h3 hlmCardTitle>{{ board.name }}</h3>
                  <p hlmCardDescription>{{ board.description ?? 'Aucune description' }}</p>
                </div>
              </section>
            </a>
          } @empty {
            <p class="text-muted-foreground col-span-full">Aucun board. Créez le premier.</p>
          }
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardListComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  readonly store = inject(BoardsStore);
  readonly name = signal('');
  readonly workspaceId = signal('');

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('workspaceId');
    if (id) {
      this.workspaceId.set(id);
      this.store.loadBoards(id);
    }
  }

  create() {
    const name = this.name().trim();
    const workspaceId = this.workspaceId();
    if (!name || !workspaceId) return;
    this.store.createBoard({ workspaceId, name });
    this.name.set('');
  }
}
