import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { AuthStore } from '../../../core/store/auth.store';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    FormsModule,
    RouterLink,
    HlmButtonImports,
    HlmCardImports,
    HlmInputImports,
  ],
  template: `
    <div class="flex min-h-screen items-center justify-center bg-background p-4">
      <section hlmCard class="w-full max-w-md">
        <div hlmCardHeader>
          <h3 hlmCardTitle>Connexion</h3>
          <p hlmCardDescription>Entrez vos identifiants pour accéder à votre espace.</p>
        </div>

        <div hlmCardContent class="space-y-4">
          <label class="block text-sm font-medium">
            Email
            <input hlmInput type="email" class="mt-1 w-full" [(ngModel)]="email" placeholder="vous@example.com" />
          </label>

          <label class="block text-sm font-medium">
            Mot de passe
            <input hlmInput type="password" class="mt-1 w-full" [(ngModel)]="password" placeholder="••••••••" />
          </label>

          @if (store.error()) {
            <p class="text-sm text-destructive">{{ store.error() }}</p>
          }
        </div>

        <div hlmCardFooter class="flex flex-col gap-2">
          <button hlmBtn class="w-full" [disabled]="store.loading()" (click)="submit()">
            {{ store.loading() ? 'Connexion...' : 'Se connecter' }}
          </button>
          <p class="text-sm text-muted-foreground">
            Pas de compte ?
            <a routerLink="/register" class="text-primary hover:underline">S'inscrire</a>
          </p>
        </div>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly router = inject(Router);
  readonly store = inject(AuthStore);

  email = '';
  password = '';

  constructor() {
    effect(() => {
      if (this.store.isAuthenticated()) {
        this.router.navigate(['/']);
      }
    });
  }

  submit() {
    this.store.login({ email: this.email, password: this.password });
  }
}
