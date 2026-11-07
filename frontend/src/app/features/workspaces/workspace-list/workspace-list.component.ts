import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideLogOut, LucidePlus } from '@lucide/angular';
import { AuthService } from '../../../core/services/auth.service';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { WorkspaceStore } from '../../../state/workspace.store';
import type { Workspace } from '../../../core/models/workspace.models';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 50);
}

@Component({
  selector: 'app-workspace-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, LucideLogOut, LucidePlus],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="min-h-screen bg-bg-base p-6">
      <div class="max-w-5xl mx-auto">
        <div class="flex items-center justify-between mb-8">
          <div>
            <h1 class="text-2xl font-semibold text-white">Tes espaces de travail</h1>
            <p class="text-zinc-400 text-sm mt-1">Choisis un espace pour continuer</p>
          </div>
          <div class="flex items-center gap-3">
            <button
              (click)="toggleCreate()"
              class="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition"
            >
              <svg lucidePlus class="w-4 h-4"></svg>
              Nouvel espace
            </button>
            <button
              (click)="logout()"
              class="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-surface px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-bg-card transition"
            >
              <svg lucideLogOut class="w-4 h-4"></svg>
              Déconnexion
            </button>
          </div>
        </div>

        @if (showCreate()) {
          <form
            [formGroup]="form"
            (ngSubmit)="createWorkspace()"
            class="mb-8 rounded-2xl border border-border-subtle bg-bg-surface p-6"
          >
            <h2 class="text-lg font-medium text-white mb-4">Créer un espace</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-medium text-zinc-400 mb-1">Nom</label>
                <input
                  formControlName="name"
                  (input)="onNameInput()"
                  type="text"
                  class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Mon équipe"
                />
              </div>
              <div>
                <label class="block text-xs font-medium text-zinc-400 mb-1">Slug</label>
                <input
                  formControlName="slug"
                  type="text"
                  class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div class="md:col-span-2">
                <label class="block text-xs font-medium text-zinc-400 mb-1">Description</label>
                <input
                  formControlName="description"
                  type="text"
                  class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Une brève description..."
                />
              </div>
            </div>
            @if (createError()) {
              <p class="mt-3 text-sm text-red-400">{{ createError() }}</p>
            }
            <div class="mt-4 flex justify-end gap-3">
              <button
                type="button"
                (click)="toggleCreate()"
                class="rounded-lg border border-border-subtle px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-bg-card transition"
              >
                Annuler
              </button>
              <button
                type="submit"
                [disabled]="form.invalid || creating()"
                class="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition"
              >
                Créer
              </button>
            </div>
          </form>
        }

        @if (loading()) {
          <div class="text-center text-zinc-500 py-12">Chargement...</div>
        } @else if (workspaces().length === 0) {
          <div
            class="text-center py-16 rounded-2xl border border-dashed border-border-subtle bg-bg-surface"
          >
            <p class="text-zinc-400">Aucun espace de travail.</p>
            <button
              (click)="toggleCreate()"
              class="mt-2 text-indigo-400 hover:text-indigo-300 text-sm"
            >
              Créer le premier
            </button>
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (workspace of workspaces(); track workspace.id) {
              <a
                [routerLink]="['/w', workspace.id, 'boards']"
                class="block rounded-2xl border border-border-subtle bg-bg-surface p-5 hover:border-indigo-500/50 hover:bg-bg-card transition group"
              >
                <div class="flex items-start justify-between mb-3">
                  <div
                    class="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 font-semibold"
                  >
                    {{ workspace.name.charAt(0).toUpperCase() }}
                  </div>
                </div>
                <h3 class="text-white font-medium group-hover:text-indigo-300 transition">
                  {{ workspace.name }}
                </h3>
                <p class="text-zinc-500 text-sm mt-1 truncate">{{ workspace.slug }}</p>
                @if (workspace.description) {
                  <p class="text-zinc-400 text-sm mt-2 line-clamp-2">{{ workspace.description }}</p>
                }
              </a>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class WorkspaceListComponent implements OnInit {
  readonly workspaces = signal<Workspace[]>([]);
  readonly loading = signal(true);
  readonly showCreate = signal(false);
  readonly creating = signal(false);
  readonly createError = signal<string | null>(null);
  readonly form: FormGroup;

  constructor(
    private readonly fb: FormBuilder,
    private readonly workspaceService: WorkspaceService,
    private readonly workspaceStore: WorkspaceStore,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      slug: [
        '',
        [Validators.required, Validators.pattern(/^[a-z0-9-]+$/), Validators.maxLength(50)],
      ],
      description: ['', Validators.maxLength(500)],
    });
  }

  ngOnInit(): void {
    this.loadWorkspaces();
  }

  loadWorkspaces(): void {
    this.loading.set(true);
    this.workspaceService.findAll().subscribe({
      next: (workspaces) => {
        this.workspaces.set(workspaces);
        this.workspaceStore.setWorkspaces(workspaces);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  toggleCreate(): void {
    this.showCreate.update((v) => !v);
    if (!this.showCreate()) {
      this.form.reset();
      this.createError.set(null);
    }
  }

  onNameInput(): void {
    const name = this.form.value.name as string;
    const slugControl = this.form.get('slug');
    if (slugControl && !slugControl.dirty) {
      slugControl.setValue(slugify(name));
    }
  }

  createWorkspace(): void {
    if (this.form.invalid) return;

    this.creating.set(true);
    this.createError.set(null);

    this.workspaceService.create(this.form.value).subscribe({
      next: (workspace) => {
        this.creating.set(false);
        this.toggleCreate();
        void this.router.navigate(['/w', workspace.id, 'boards']);
      },
      error: (err: { error?: { message?: string }; message?: string }) => {
        this.creating.set(false);
        this.createError.set(err.error?.message ?? err.message ?? 'Échec de la création');
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
