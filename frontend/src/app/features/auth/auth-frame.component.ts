import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MastheadComponent } from '../../shared/masthead.component';

/**
 * Cadre des pages Connexion et Inscription : le formulaire sur papier journal,
 * et à côté (grand écran) un extrait de rapport du vendredi rédigé par l'assistant.
 */
@Component({
  selector: 'app-auth-frame',
  standalone: true,
  imports: [RouterLink, MastheadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-screen overflow-y-auto bg-paper text-ink' },
  template: `
    <div class="grid min-h-full lg:grid-cols-[1fr_minmax(0,30rem)]">
      <div class="flex flex-col px-5 py-6 sm:px-10">
        <a routerLink="/" class="self-start" aria-label="Kora, accueil"><app-masthead /></a>
        <main class="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <ng-content />
        </main>
      </div>

      <aside class="hidden border-l-2 border-ink bg-sheet px-10 py-12 lg:flex lg:flex-col lg:justify-center">
        <div class="rule-double pt-3">
          <p class="kicker text-press">Extrait · rédigé par l'assistant</p>
          <h2 class="mt-3 text-3xl leading-tight">Boutique Adjoua : le catalogue est à 80 %.</h2>
          <p class="mt-4 font-[family-name:var(--font-display)] text-lg leading-8 text-ink-2">
            Les maquettes sont validées. Le paiement Orange Money et Wave a deux jours de retard :
            Moussa le termine pour la démonstration de vendredi.
          </p>
          <p class="mt-6 border-t border-rule pt-3 text-sm text-muted">
            Kora écrit le point de la semaine à partir des vraies tâches de vos projets.
          </p>
        </div>
      </aside>
    </div>
  `,
})
export class AuthFrameComponent {}
