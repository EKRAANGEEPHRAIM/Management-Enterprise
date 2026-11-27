import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { AuthFrameComponent } from '../auth-frame.component';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, AuthFrameComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <app-auth-frame>
      <p class="kicker text-muted">Inscription</p>
      <h1 class="mt-2 text-4xl leading-none">Ouvrez le bureau de votre agence.</h1>
      <p class="mt-3 text-ink-2">Un compte, puis un espace pour l'agence : vous y inviterez l'équipe ensuite.</p>

      @if (error()) {
        <p role="alert" class="mt-6 border-l-4 border-press bg-press/8 px-3 py-2.5 text-sm text-press-deep">{{ error() }}</p>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="mt-8 space-y-5">
        <label class="block">
          <span class="kicker mb-1.5 block text-muted">Votre nom</span>
          <input formControlName="name" type="text" autocomplete="name" placeholder="Aïcha Koné"
            class="w-full border-0 border-b-2 border-ink bg-transparent px-0 py-2 text-lg text-ink placeholder-muted/70 focus:border-press focus:outline-none focus:ring-0" />
        </label>
        <label class="block">
          <span class="kicker mb-1.5 block text-muted">E-mail</span>
          <input formControlName="email" type="email" autocomplete="email" placeholder="vous@agence.ci"
            class="w-full border-0 border-b-2 border-ink bg-transparent px-0 py-2 text-lg text-ink placeholder-muted/70 focus:border-press focus:outline-none focus:ring-0" />
        </label>
        <label class="block">
          <span class="kicker mb-1.5 block text-muted">Mot de passe</span>
          <input formControlName="password" type="password" autocomplete="new-password"
            class="w-full border-0 border-b-2 border-ink bg-transparent px-0 py-2 text-lg text-ink focus:border-press focus:outline-none focus:ring-0" />
          <span class="mt-1.5 block text-xs text-muted">8 caractères minimum.</span>
        </label>

        <button type="submit" [disabled]="form.invalid || loading()"
          class="w-full bg-ink px-4 py-3 font-semibold text-sheet transition hover:bg-ink-2 disabled:cursor-not-allowed disabled:opacity-50">
          {{ loading() ? 'Création en cours…' : 'Créer mon compte' }}
        </button>
      </form>

      <p class="mt-6 text-sm text-ink-2">
        Déjà un compte&nbsp;?
        <a routerLink="/auth/login" class="font-semibold text-press underline underline-offset-4">Se connecter</a>
      </p>
    </app-auth-frame>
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
