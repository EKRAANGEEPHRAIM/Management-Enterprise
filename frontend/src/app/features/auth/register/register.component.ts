import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <div class="min-h-screen flex items-center justify-center bg-bg-base p-4">
      <form
        [formGroup]="form"
        (ngSubmit)="onSubmit()"
        class="w-full max-w-md bg-bg-surface border border-border-subtle rounded-2xl p-8 shadow-2xl"
      >
        <h1 class="text-2xl font-semibold text-white mb-1">Inscription</h1>
        <p class="text-zinc-400 text-sm mb-6">Crée ton compte pour commencer</p>

        @if (error()) {
          <div
            class="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400"
          >
            {{ error() }}
          </div>
        }

        <div class="space-y-4">
          <div>
            <label class="block text-xs font-medium text-zinc-400 mb-1">Nom</label>
            <input
              formControlName="name"
              type="text"
              class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="Jean Dupont"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-zinc-400 mb-1">Email</label>
            <input
              formControlName="email"
              type="email"
              class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="ton@email.com"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-zinc-400 mb-1">Mot de passe</label>
            <input
              formControlName="password"
              type="password"
              class="w-full rounded-lg bg-bg-card border border-border-subtle px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="••••••••"
            />
          </div>
        </div>

        <button
          type="submit"
          [disabled]="form.invalid || loading()"
          class="mt-6 w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          @if (loading()) {
            Création en cours...
          } @else {
            S'inscrire
          }
        </button>

        <p class="mt-4 text-center text-sm text-zinc-400">
          Déjà un compte ?
          <a routerLink="/auth/login" class="text-indigo-400 hover:text-indigo-300">Se connecter</a>
        </p>
      </form>
    </div>
  `,
})
export class RegisterComponent {
  readonly form: FormGroup;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);
    this.error.set(null);

    this.authService.register(this.form.value).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/w']);
      },
      error: (err: { error?: { message?: string }; message?: string }) => {
        this.loading.set(false);
        this.error.set(err.error?.message ?? err.message ?? "Échec de l'inscription");
      },
    });
  }
}
