import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { MastheadComponent } from '../../shared/masthead.component';

/** Page publique de Kora, composée comme la une d'un bulletin hebdomadaire */
@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink, MastheadComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- html et body ne défilent pas (application plein écran) : la page défile ici -->
    <div class="h-screen overflow-y-auto bg-paper text-ink">
      <header class="border-b border-rule bg-paper">
        <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <a routerLink="/" aria-label="Kora, accueil"><app-masthead [size]="2" /></a>
          <nav class="flex items-center gap-1 text-sm font-semibold sm:gap-3">
            @if (auth.isAuthenticated()) {
              <a routerLink="/workspaces" class="bg-ink px-4 py-2.5 text-sheet hover:bg-ink-2">Mon espace</a>
            } @else {
              <a routerLink="/auth/login" class="px-3 py-2 text-ink-2 hover:text-ink">Connexion</a>
              <a routerLink="/auth/login" [queryParams]="{ demo: 1 }" class="bg-ink px-4 py-2.5 text-sheet hover:bg-ink-2">Entrer dans la démo</a>
            }
          </nav>
        </div>
      </header>

      <main class="mx-auto max-w-6xl px-5">
        <!-- Ligne de date, sous le double filet de une -->
        <div class="rule-double mt-8 flex flex-wrap justify-between gap-x-6 gap-y-1 pt-2 pb-2">
          <span class="kicker text-ink">Édition du vendredi</span>
          <span class="kicker text-muted">Pour les agences digitales d'Afrique francophone</span>
          <span class="kicker text-muted">Abidjan · Dakar · Douala</span>
        </div>

        <!-- À la une -->
        <section class="grid gap-10 border-t border-ink pt-8 pb-14 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <p class="kicker text-press">À la une</p>
            <h1 class="mt-3 text-[2.6rem] leading-[1.02] sm:text-[4rem]">
              Vos clients reçoivent leur point du vendredi. <em class="text-press">Vous n'avez rien eu à écrire.</em>
            </h1>
            <p class="mt-6 max-w-2xl font-[family-name:var(--font-display)] text-xl leading-9 text-ink-2">
              Kora réunit les projets de vos clients, les tâches de l'équipe et les échéances. Chaque semaine, son assistant
              rédige le compte-rendu à partir des vraies tâches, et vous signale ce qui est en retard avant que le client ne le demande.
            </p>
            <div class="mt-8 flex flex-wrap gap-3">
              <a routerLink="/auth/login" [queryParams]="{ demo: 1 }" class="bg-ink px-6 py-3.5 font-semibold text-sheet hover:bg-ink-2">Lire le rapport de l'agence de démo</a>
              <a routerLink="/auth/register" class="border-2 border-ink px-6 py-3 font-semibold hover:bg-paper-2">Créer mon espace</a>
            </div>
          </div>

          <!-- Le rapport, tel qu'il part chez le client -->
          <aside class="border-2 border-ink bg-sheet p-6 shadow-[6px_6px_0_var(--color-ink)]">
            <p class="kicker text-muted">Point hebdomadaire · Boutique Adjoua</p>
            <h2 class="mt-2 text-2xl leading-tight">Le catalogue est à 80 %, le paiement Wave accuse deux jours de retard.</h2>
            <div class="mt-4 space-y-3 font-[family-name:var(--font-display)] text-[1.05rem] leading-7 text-ink-2">
              <p>Les maquettes des pages produit sont validées. L'intégration du catalogue avance comme prévu.</p>
              <p>Le paiement Orange Money et Wave a pris du retard : Moussa le termine pour la démonstration de vendredi.</p>
            </div>
            <p class="mt-5 flex items-center justify-between gap-3 border-t border-rule pt-3 text-xs text-muted">
              <span>Rédigé par l'assistant Kora, à partir de 6 tâches</span>
              <span class="stamp-late">1 retard</span>
            </p>
          </aside>
        </section>

        <!-- Le tableau du projet -->
        <section class="border-t-2 border-ink py-12">
          <div class="flex flex-wrap items-baseline justify-between gap-3">
            <h2 class="text-3xl">Le tableau de la semaine</h2>
            <p class="kicker text-muted">Boutique Adjoua — site e-commerce</p>
          </div>
          <div class="mt-6 grid border-y border-ink md:grid-cols-4 md:divide-x md:divide-rule">
            @for (column of preview; track column.name) {
              <div class="border-b border-rule p-4 last:border-b-0 md:border-b-0">
                <p class="kicker text-ink">{{ column.name }}</p>
                @for (task of column.tasks; track task.title) {
                  <div class="mt-3 border-t border-rule pt-3">
                    <p class="font-[family-name:var(--font-display)] text-lg font-semibold leading-snug">{{ task.title }}</p>
                    <p class="mt-1 text-sm text-muted">{{ task.meta }}</p>
                    @if (task.late) { <span class="stamp-late mt-2">En retard</span> }
                  </div>
                }
              </div>
            }
          </div>
        </section>

        <!-- Dans ce numéro -->
        <section class="border-t-2 border-ink py-12">
          <h2 class="text-3xl">Dans ce numéro</h2>
          <div class="mt-6 grid gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:divide-x lg:divide-rule">
            @for (feature of features; track feature.title; let i = $index) {
              <article class="lg:px-5 lg:first:pl-0 lg:last:pr-0">
                <p class="kicker text-press">{{ feature.rubric }}</p>
                <h3 class="mt-2 font-[family-name:var(--font-display)] text-xl font-bold leading-snug">{{ feature.title }}</h3>
                <p class="mt-2 leading-7 text-ink-2">{{ feature.text }}</p>
              </article>
            }
          </div>
        </section>

        <!-- L'assistant -->
        <section class="grid gap-10 border-t-2 border-ink py-12 lg:grid-cols-[1fr_1.3fr]">
          <div>
            <p class="kicker text-press">L'assistant</p>
            <h2 class="mt-2 text-3xl leading-tight">Il lit vos tableaux, pas Internet.</h2>
            <p class="mt-4 leading-7 text-ink-2">
              L'assistant reçoit les vrais projets, tâches, échéances et membres de votre espace.
              Il répond en français, sans inventer de tâche ni de date.
            </p>
          </div>
          <ul class="divide-y divide-rule border-y border-ink">
            @for (prompt of prompts; track prompt) {
              <li class="py-4 font-[family-name:var(--font-display)] text-xl italic leading-8">« {{ prompt }}&nbsp;»</li>
            }
          </ul>
        </section>

        <!-- Avis -->
        <section class="mb-14 border-4 border-double border-ink p-8 text-center sm:p-12">
          <p class="kicker text-muted">Avis aux visiteurs</p>
          <h2 class="mt-3 text-3xl sm:text-4xl">Visitez l'agence Studio Baobab</h2>
          <p class="mx-auto mt-3 max-w-xl text-ink-2">Une agence fictive d'Abidjan, avec son équipe, trois projets clients et leurs tâches. Rien à installer.</p>
          <a routerLink="/auth/login" [queryParams]="{ demo: 1 }" class="mt-7 inline-block bg-press px-6 py-3.5 font-semibold text-sheet hover:bg-press-deep">Entrer dans la démo</a>
        </section>
      </main>

      <footer class="border-t-2 border-ink">
        <div class="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
          <app-masthead [size]="1.3" [tagline]="false" />
          <!-- Signature commune aux projets du portfolio : monogramme AE + lien vers le portfolio -->
          <p class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <a href="https://portfolio-ange-ekra.vercel.app" target="_blank" rel="noopener"
              class="inline-flex items-center gap-2 font-semibold text-ink underline-offset-4 hover:underline">
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="6" fill="#121110"/><path fill="#E0A526" fill-rule="evenodd" d="M6 36 L14 9 H18.6 L26.6 36 H21.9 L20.2 30 H12.4 L10.7 36 Z M13.5 26 H19.1 L16.3 16 Z"/><rect x="28.5" y="9" width="4.2" height="27" fill="#F4EDE0"/><rect x="28.5" y="9" width="13.5" height="4.2" fill="#F4EDE0"/><rect x="28.5" y="20.4" width="10.5" height="4.2" fill="#C4502F"/><rect x="28.5" y="31.8" width="13.5" height="4.2" fill="#F4EDE0"/><rect x="6" y="40" width="9" height="3" fill="#E0A526"/><rect x="15" y="40" width="9" height="3" fill="#2E7D4A"/><rect x="24" y="40" width="9" height="3" fill="#C4502F"/><rect x="33" y="40" width="9" height="3" fill="#F4EDE0"/></svg>
              <span>Conçu et développé par Ange Ephraïm Ekra</span>
            </a>
            <span>· Angular, NestJS, PostgreSQL</span>
          </p>
        </div>
      </footer>
    </div>
  `,
})
export class LandingComponent {
  protected readonly auth = inject(AuthService);

  protected readonly preview = [
    { name: 'À faire', tasks: [{ title: 'Mise en ligne et nom de domaine', meta: 'Moussa · dans 14 jours', late: false }] },
    {
      name: 'En cours',
      tasks: [
        { title: 'Paiement Orange Money et Wave', meta: 'Moussa · urgent', late: true },
        { title: 'Intégration du catalogue', meta: 'Kévin · dans 3 jours', late: false },
      ],
    },
    { name: 'En revue client', tasks: [{ title: 'Validation des photos produit', meta: 'Aïcha · demain', late: false }] },
    { name: 'Terminé', tasks: [{ title: 'Maquettes des pages produit', meta: 'Grâce', late: false }] },
  ];

  protected readonly features = [
    { rubric: 'Projets', title: 'Un tableau par client', text: 'Chaque projet client a son Kanban : à faire, en cours, en revue client, terminé.' },
    { rubric: 'Échéances', title: 'Les retards en rouge', text: 'Priorités, échéances et responsables : la une montre ce qui coince, avant le client.' },
    { rubric: 'Équipe', title: 'Toute l\'agence', text: 'Chefs de projet, développeurs et designers, avec des rôles propriétaire, admin, membre.' },
    { rubric: 'Rédaction', title: 'Le compte-rendu écrit', text: 'Mises à jour client, ordres du jour, découpage de tâches : rédigés à partir de vos données.' },
  ];

  protected readonly prompts = [
    'Rédige la mise à jour hebdomadaire à envoyer au client Boutique Adjoua',
    'Quelles tâches sont en retard, et qui doit les débloquer ?',
    "Prépare l'ordre du jour de la réunion d'équipe de lundi",
    'Découpe « Paiement Orange Money et Wave » en sous-tâches',
  ];
}
