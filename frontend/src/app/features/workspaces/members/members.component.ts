import { Component, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucidePlus, LucideTrash2, LucideUsers } from '@lucide/angular';
import { WorkspaceService } from '../../../core/services/workspace.service';
import { AuthService } from '../../../core/services/auth.service';
import type { WorkspaceMember, WorkspaceRole } from '../../../core/models/workspace.models';

@Component({
  selector: 'app-members',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LucideUsers, LucidePlus, LucideTrash2],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="h-full overflow-y-auto custom-scrollbar p-6">
      <div class="max-w-3xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <div>
            <h1 class="text-2xl font-semibold text-white">Membres</h1>
            <p class="text-zinc-400 text-sm mt-1">Gère les accès de l’espace de travail</p>
          </div>
        </div>

        <form
          [formGroup]="form"
          (ngSubmit)="addMember()"
          class="mb-8 rounded-2xl border border-border-subtle bg-bg-surface p-5"
        >
          <h2 class="text-lg font-medium text-white mb-4">Inviter un membre</h2>
          <div class="flex flex-col sm:flex-row gap-3">
            <input
              formControlName="email"
              type="email"
              placeholder="email@exemple.com"
              class="flex-1 rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <select
              formControlName="role"
              class="rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="MEMBER">Membre</option>
              <option value="ADMIN">Admin</option>
            </select>
            <button
              type="submit"
              [disabled]="form.invalid || adding()"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 transition"
            >
              <svg lucidePlus class="w-4 h-4"></svg>
              Inviter
            </button>
          </div>
          @if (formError()) {
            <p class="mt-3 text-sm text-red-400">{{ formError() }}</p>
          }
        </form>

        @if (loading()) {
          <div class="text-center text-zinc-500 py-12">Chargement...</div>
        } @else {
          <div class="rounded-2xl border border-border-subtle bg-bg-surface overflow-hidden">
            <div class="px-5 py-3 border-b border-border-subtle bg-bg-card">
              <h3 class="text-sm font-medium text-zinc-300 inline-flex items-center gap-2">
                <svg lucideUsers class="w-4 h-4"></svg>
                {{ members().length }} membre{{ members().length > 1 ? 's' : '' }}
              </h3>
            </div>
            <ul class="divide-y divide-border-subtle">
              @for (member of members(); track member.id) {
                <li
                  class="flex items-center justify-between px-5 py-4 hover:bg-bg-card/50 transition"
                >
                  <div class="flex items-center gap-3">
                    <div
                      class="h-9 w-9 rounded-full bg-zinc-700 flex items-center justify-center text-sm font-medium text-white"
                    >
                      {{ member.user.name.charAt(0).toUpperCase() }}
                    </div>
                    <div>
                      <p class="text-sm font-medium text-white">{{ member.user.name }}</p>
                      <p class="text-xs text-zinc-500">{{ member.user.email }}</p>
                    </div>
                  </div>
                  <div class="flex items-center gap-3">
                    <span
                      class="rounded px-2 py-1 text-xs font-medium bg-zinc-700/50 text-zinc-300"
                    >
                      {{ member.role }}
                    </span>
                    @if (canRemove(member)) {
                      <button
                        (click)="removeMember(member.userId)"
                        class="p-1.5 rounded text-zinc-500 hover:text-red-400 hover:bg-bg-card transition"
                        title="Retirer"
                      >
                        <svg lucideTrash2 class="w-4 h-4"></svg>
                      </button>
                    }
                  </div>
                </li>
              }
            </ul>
          </div>
        }
      </div>
    </div>
  `,
})
export class MembersComponent implements OnInit {
  readonly members = signal<WorkspaceMember[]>([]);
  readonly loading = signal(true);
  readonly adding = signal(false);
  readonly formError = signal<string | null>(null);
  readonly workspaceId = signal<string>('');
  currentUserId: string | null = null;

  readonly form: FormGroup;

  constructor(
    private readonly fb: FormBuilder,
    private readonly route: ActivatedRoute,
    private readonly workspaceService: WorkspaceService,
    private readonly authService: AuthService,
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      role: ['MEMBER', Validators.required],
    });
  }

  ngOnInit(): void {
    this.currentUserId = this.authService.currentUser()?.id ?? null;
    const workspaceId =
      (this.route.snapshot.params['workspaceId'] as string) ??
      (this.route.parent?.snapshot.params['workspaceId'] as string);
    if (workspaceId) {
      this.workspaceId.set(workspaceId);
      this.loadMembers(workspaceId);
    }
  }

  loadMembers(workspaceId: string): void {
    this.loading.set(true);
    this.workspaceService.findMembers(workspaceId).subscribe({
      next: (members) => {
        this.members.set(members);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  canRemove(member: WorkspaceMember): boolean {
    if (member.role === 'OWNER') return false;
    return member.userId !== this.currentUserId;
  }

  addMember(): void {
    if (this.form.invalid) return;

    this.adding.set(true);
    this.formError.set(null);

    this.workspaceService
      .addMember(this.workspaceId(), {
        email: this.form.value.email as string,
        role: this.form.value.role as WorkspaceRole,
      })
      .subscribe({
        next: (member) => {
          this.adding.set(false);
          this.members.update((m) => [...m, member]);
          this.form.reset({ role: 'MEMBER' });
        },
        error: (err: { error?: { message?: string }; message?: string }) => {
          this.adding.set(false);
          this.formError.set(err.error?.message ?? err.message ?? "Échec de l'invitation");
        },
      });
  }

  removeMember(userId: string): void {
    if (!confirm('Retirer ce membre ?')) return;
    this.workspaceService.removeMember(this.workspaceId(), userId).subscribe({
      next: () => {
        this.members.update((m) => m.filter((member) => member.userId !== userId));
      },
    });
  }
}
