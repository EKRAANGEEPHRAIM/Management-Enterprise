import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { AuthStore } from '../../../core/store/auth.store';

@Component({
  selector: 'app-register',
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
          <h3 hlmCardTitle>Inscription</h3>
          <p hlmCardDescription>Créez votre compte pour commencer.</p>
        </div>

        <div hlmCardContent class="space-y-4">
          <label class="block text-sm font-medium">
            Nom
            <input hlmInput type="text" class="mt-1 w-full" [(ngModel)]="name" placeholder="Jean Dupont" />
          </label>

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
            {{ store.loading() ? 'Inscription...' : 'S\'inscrire' }}
          </button>
          <p class="text-sm text-muted-foreground">
            Déjà un compte ?
            <a routerLink="/login" class="text-primary hover:underline">Se connecter</a>
          </p>
        </div>
      </section>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent {
  private readonly router = inject(Router);
  readonly store = inject(AuthStore);

  name = '';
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
    this.store.register({ email: this.email, password: this.password, name: this.name || undefined });
  }
}
