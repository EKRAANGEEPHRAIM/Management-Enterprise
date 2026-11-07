import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideLayoutGrid, LucidePlus, LucidePencil, LucideTrash2 } from '@lucide/angular';
import { BoardService } from '../../../core/services/board.service';
import { WorkspaceStore } from '../../../state/workspace.store';
import type { Board } from '../../../core/models/board.models';

@Component({
  selector: 'app-board-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    ReactiveFormsModule,
    LucideLayoutGrid,
    LucidePlus,
    LucidePencil,
    LucideTrash2,
  ],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="h-full overflow-y-auto custom-scrollbar p-6">
      <div class="max-w-5xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h1 class="text-2xl font-semibold text-white">Projets clients</h1>
            <p class="text-zinc-400 text-sm mt-1">Un tableau Kanban par client ou par projet</p>
          </div>
          <button
            (click)="toggleCreate()"
            class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition"
          >
            <svg lucidePlus class="w-4 h-4"></svg>
            Nouveau projet
          </button>
        </div>

        @if (showForm()) {
          <form
            [formGroup]="form"
            (ngSubmit)="isEditMode() ? updateBoard() : createBoard()"
            class="mb-6 rounded-2xl border border-border-subtle bg-bg-surface p-5"
          >
            <h2 class="text-lg font-medium text-white mb-4">
              {{ isEditMode() ? 'Modifier le projet' : 'Nouveau projet client' }}
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-medium text-zinc-400 mb-1">Nom</label>
                <input
                  formControlName="name"
                  type="text"
                  class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Ex. : Boutique Adjoua — site e-commerce"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-400 mb-1">Description</label>
                <input
                  formControlName="description"
                  type="text"
                  class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Client, objectif, date de livraison…"
                />
              </div>
            </div>
            @if (formError()) {
              <p class="mt-3 text-sm text-red-400">{{ formError() }}</p>
            }
            <div class="mt-4 flex justify-end gap-3">
              <button
                type="button"
                (click)="closeForm()"
                class="rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-bg-card transition"
              >
                Annuler
              </button>
              <button
                type="submit"
                [disabled]="form.invalid || saving()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition"
              >
                {{ isEditMode() ? 'Enregistrer' : 'Créer' }}
              </button>
            </div>
          </form>
        }

        @if (loading()) {
          <div class="text-center text-zinc-500 py-12">Chargement...</div>
        } @else if (boards().length === 0) {
          <div
            class="text-center py-16 rounded-2xl border border-dashed border-border-subtle bg-bg-surface"
          >
            <p class="text-zinc-400">Aucun projet client dans cet espace pour l'instant.</p>
            <button
              (click)="toggleCreate()"
              class="mt-2 text-indigo-400 hover:text-indigo-300 text-sm"
            >
              Créer le premier board
            </button>
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (board of boards(); track board.id) {
              <div
                class="rounded-2xl border border-border-subtle bg-bg-surface p-5 hover:border-indigo-500/50 hover:bg-bg-card transition group"
              >
                <div class="flex items-start justify-between mb-4">
                  <a
                    [routerLink]="['/w', workspaceId(), 'boards', board.id]"
                    class="h-8 w-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"
                  >
                    <svg lucideLayoutGrid class="w-4 h-4"></svg>
                  </a>
                  <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                    <button
                      (click)="openEditBoard(board)"
                      class="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-bg-card transition"
                      title="Modifier"
                    >
                      <svg lucidePencil class="w-3.5 h-3.5"></svg>
                    </button>
                    <button
                      (click)="deleteBoard(board.id)"
                      class="p-1.5 rounded text-zinc-400 hover:text-red-400 hover:bg-bg-card transition"
                      title="Supprimer"
                    >
                      <svg lucideTrash2 class="w-3.5 h-3.5"></svg>
                    </button>
                  </div>
                </div>
                <a [routerLink]="['/w', workspaceId(), 'boards', board.id]">
                  <h3 class="text-white font-medium group-hover:text-indigo-300 transition">
                    {{ board.name }}
                  </h3>
                  @if (board.description) {
                    <p class="text-zinc-400 text-sm mt-1 line-clamp-2">{{ board.description }}</p>
                  }
                  <span class="text-xs text-zinc-500 mt-3 inline-block"
                    >{{ board.columns?.length ?? 0 }} colonnes</span
                  >
                </a>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class BoardListComponent implements OnInit {
  readonly boards = signal<Board[]>([]);
  readonly loading = signal(true);
  readonly workspaceId = signal<string>('');
  readonly showForm = signal(false);
  readonly isEditMode = signal(false);
  readonly editingBoardId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly form: FormGroup;

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly boardService: BoardService,
    private readonly workspaceStore: WorkspaceStore,
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      description: ['', Validators.maxLength(500)],
    });
  }

  ngOnInit(): void {
    const workspaceId =
      (this.route.snapshot.params['workspaceId'] as string) ??
      (this.route.parent?.snapshot.params['workspaceId'] as string);
    if (workspaceId) {
      this.workspaceId.set(workspaceId);
      this.loadBoards(workspaceId);
    }
  }

  loadBoards(workspaceId: string): void {
    this.loading.set(true);
    this.boardService.findAll(workspaceId).subscribe({
      next: (boards) => {
        this.boards.set(boards);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  openCreate(): void {
    this.isEditMode.set(false);
    this.editingBoardId.set(null);
    this.form.reset();
    this.formError.set(null);
    this.showForm.set(true);
  }

  openEditBoard(board: Board): void {
    this.isEditMode.set(true);
    this.editingBoardId.set(board.id);
    this.form.patchValue({
      name: board.name,
      description: board.description ?? '',
    });
    this.formError.set(null);
    this.showForm.set(true);
  }

  closeForm(): void {
    this.showForm.set(false);
    this.isEditMode.set(false);
    this.editingBoardId.set(null);
    this.form.reset();
    this.formError.set(null);
  }

  toggleCreate(): void {
    if (this.showForm()) {
      this.closeForm();
    } else {
      this.openCreate();
    }
  }

  createBoard(): void {
    if (this.form.invalid) return;

    this.saving.set(true);
    this.formError.set(null);

    this.boardService
      .create({
        workspaceId: this.workspaceId(),
        name: this.form.value.name as string,
        description: this.form.value.description as string,
      })
      .subscribe({
        next: (board) => {
          this.saving.set(false);
          this.closeForm();
          void this.router.navigate(['/w', this.workspaceId(), 'boards', board.id]);
        },
        error: (err: { error?: { message?: string }; message?: string }) => {
          this.saving.set(false);
          this.formError.set(err.error?.message ?? err.message ?? 'Échec de la création');
        },
      });
  }

  updateBoard(): void {
    const boardId = this.editingBoardId();
    if (this.form.invalid || !boardId) return;

    this.saving.set(true);
    this.formError.set(null);

    this.boardService
      .update(boardId, {
        name: this.form.value.name as string,
        description: (this.form.value.description as string) || null,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.closeForm();
          this.boards.update((boards) => boards.map((b) => (b.id === updated.id ? updated : b)));
        },
        error: (err: { error?: { message?: string }; message?: string }) => {
          this.saving.set(false);
          this.formError.set(err.error?.message ?? err.message ?? 'Échec de la mise à jour');
        },
      });
  }

  deleteBoard(boardId: string): void {
    if (!confirm('Supprimer ce board ?')) return;
    this.boardService.remove(boardId).subscribe({
      next: () => {
        this.boards.update((boards) => boards.filter((b) => b.id !== boardId));
      },
    });
  }
}
