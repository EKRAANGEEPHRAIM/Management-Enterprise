import { Component, input, OnInit, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { AuthFrameComponent } from '../auth-frame.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AuthFrameComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <app-auth-frame>
      <p class="kicker text-muted">Connexion</p>
      <h1 class="mt-2 text-4xl leading-none">Où en sont vos projets&nbsp;?</h1>
      <p class="mt-3 text-ink-2">Retrouvez les tableaux de votre agence et le point de la semaine.</p>

      @if (error()) {
        <p role="alert" class="mt-6 border-l-4 border-press bg-press/8 px-3 py-2.5 text-sm text-press-deep">{{ error() }}</p>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-8 space-y-5">
        <label class="block">
          <span class="kicker mb-1.5 block text-muted">E-mail</span>
          <input formControlName="email" type="email" autocomplete="email" placeholder="vous@agence.ci"
            class="w-full border-0 border-b-2 border-ink bg-transparent px-0 py-2 text-lg text-ink placeholder-muted/70 focus:border-press focus:outline-none focus:ring-0" />
        </label>
        <label class="block">
          <span class="kicker mb-1.5 block text-muted">Mot de passe</span>
          <input formControlName="password" type="password" autocomplete="current-password"
            class="w-full border-0 border-b-2 border-ink bg-transparent px-0 py-2 text-lg text-ink focus:border-press focus:outline-none focus:ring-0" />
        </label>

        <button type="submit" [disabled]="form.invalid || loading()"
          class="w-full bg-ink px-4 py-3 font-semibold text-sheet transition hover:bg-ink-2 disabled:cursor-not-allowed disabled:opacity-50">
          {{ loading() ? 'Connexion en cours…' : 'Se connecter' }}
        </button>
      </form>

      <div class="mt-8 border-t-2 border-ink pt-4">
        <p class="font-semibold">Vous visitez la démo&nbsp;?</p>
        <p class="mt-1 text-sm leading-6 text-ink-2">L'agence fictive Studio Baobab, son équipe et trois projets clients vous attendent.</p>
        <button type="button" (click)="fillDemo()" [disabled]="loading()"
          class="mt-3 w-full border-2 border-ink px-4 py-2.5 text-sm font-semibold transition hover:bg-paper-2 disabled:opacity-50">
          Entrer dans l'agence de démonstration
        </button>
      </div>

      <p class="mt-6 text-sm text-ink-2">
        Pas encore de compte&nbsp;?
        <a routerLink="/auth/register" class="font-semibold text-press underline underline-offset-4">Créer mon espace</a>
      </p>
    </app-auth-frame>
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
