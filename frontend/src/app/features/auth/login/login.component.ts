import { Component, input, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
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
        <a routerLink="/" class="mb-8 flex items-center gap-2.5">
          <span class="grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-indigo-400 to-indigo-600 text-base font-extrabold text-bg-card">K</span>
          <span class="text-lg font-bold tracking-tight text-white">Kora</span>
        </a>
        <h1 class="text-2xl font-semibold text-white mb-1">Connexion</h1>
        <p class="text-zinc-400 text-sm mb-6">Accède aux projets de ton agence</p>

        @if (error()) {
          <div
            class="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400"
          >
            {{ error() }}
          </div>
        }

        <div class="space-y-4">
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
            Connexion en cours...
          } @else {
            Se connecter
          }
        </button>

        <div class="mt-5 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-4 text-sm">
          <p class="font-semibold text-indigo-200">Vous visitez la démo ?</p>
          <p class="mt-1 text-zinc-400">L'agence fictive Studio Baobab, son équipe et 3 projets clients vous attendent.</p>
          <button type="button" class="mt-2 font-semibold text-indigo-400 hover:text-indigo-300" (click)="fillDemo()">
            Utiliser le compte de démonstration
          </button>
        </div>

        <p class="mt-4 text-center text-sm text-zinc-400">
          Pas encore de compte ?
          <a routerLink="/auth/register" class="text-indigo-400 hover:text-indigo-300"
            >S'inscrire</a
          >
        </p>
      </form>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  readonly form: FormGroup;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  /** ?demo=1 (boutons de la page d'accueil) : connexion directe au compte de démonstration */
  readonly demo = input<string>();

  ngOnInit(): void {
    if (this.demo()) this.fillDemo();
  }

  /** Compte public créé par le seed du backend (prisma/seed.ts) */
  fillDemo(): void {
    this.form.setValue({ email: 'demo@kora.app', password: 'Demo2026!' });
    this.onSubmit();
  }

  constructor(
    private readonly fb: FormBuilder,
    private readonly authService: AuthService,
    private readonly router: Router,
  ) {
    this.form = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(8)]],
    });
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);
    this.error.set(null);

    this.authService.login(this.form.value).subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigate(['/w']);
      },
      error: (err: { status?: number; error?: { message?: string }; message?: string }) => {
        this.loading.set(false);
        this.error.set(
          err.status === 401
            ? 'E-mail ou mot de passe incorrect.'
            : err.status === 0
              ? "Le serveur ne répond pas. Au premier chargement, il peut mettre 30 secondes à démarrer."
              : (err.error?.message ?? 'Échec de la connexion'),
        );
      },
    });
  }
}
