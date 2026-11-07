import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

/** Page publique de présentation de Kora, avant la connexion */
@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- html et body ne défilent pas (application plein écran) : la page défile ici -->
    <div class="h-screen overflow-y-auto bg-bg-base text-zinc-100">
      <header class="sticky top-0 z-40 border-b border-border-subtle bg-bg-base/85 backdrop-blur">
        <div class="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <a routerLink="/" class="flex items-center gap-2.5">
            <span class="grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-indigo-400 to-indigo-600 text-base font-extrabold text-bg-card">K</span>
            <span class="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">Kora</span>
          </a>
          <nav class="flex items-center gap-2 text-sm font-semibold">
            @if (auth.isAuthenticated()) {
              <a routerLink="/workspaces" class="rounded-xl bg-indigo-500 px-4 py-2.5 text-bg-card hover:bg-indigo-400">Mon espace</a>
            } @else {
              <a routerLink="/auth/login" class="rounded-lg px-3 py-2 text-zinc-400 hover:text-white">Connexion</a>
              <a routerLink="/auth/login" [queryParams]="{ demo: 1 }" class="rounded-xl bg-indigo-500 px-4 py-2.5 text-bg-card hover:bg-indigo-400">Essayer la démo</a>
            }
          </nav>
        </div>
      </header>

      <!-- Accroche -->
      <section class="relative overflow-hidden">
        <div class="pointer-events-none absolute left-1/2 top-0 h-[32rem] w-[52rem] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-3xl"></div>
        <div class="relative mx-auto max-w-6xl px-5 pb-16 pt-20 text-center">
          <span class="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-300">
            Pour les agences digitales d'Afrique francophone
          </span>
          <h1 class="mx-auto mt-6 max-w-4xl font-[family-name:var(--font-display)] text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-6xl">
            Vos projets clients sous contrôle.<br />
            <span class="bg-gradient-to-r from-indigo-300 to-indigo-500 bg-clip-text text-transparent">Vos comptes-rendus écrits par l'IA.</span>
          </h1>
          <p class="mx-auto mt-6 max-w-2xl text-lg leading-8 text-zinc-400">
            Kora réunit les projets de vos clients, les tâches de l'équipe et les échéances.
            Son assistant connaît vos dossiers : il rédige la mise à jour du vendredi pour le client
            et vous signale ce qui est en retard.
          </p>
          <div class="mt-9 flex flex-wrap justify-center gap-3">
            <a routerLink="/auth/login" [queryParams]="{ demo: 1 }" class="rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-bold text-bg-card shadow-lg shadow-indigo-500/20 hover:bg-indigo-400">Explorer l'agence de démo</a>
            <a routerLink="/auth/register" class="rounded-xl border border-border-subtle bg-bg-surface px-6 py-3.5 text-sm font-bold text-white hover:border-zinc-600">Créer mon espace</a>
          </div>

          <!-- Aperçu du produit -->
          <div class="mx-auto mt-16 max-w-5xl rounded-2xl border border-border-subtle bg-bg-surface p-4 text-left shadow-2xl shadow-black/40">
            <div class="flex items-center justify-between px-2 pb-3">
              <p class="text-sm font-semibold text-white">Boutique Adjoua — site e-commerce</p>
              <span class="rounded-full bg-red-500/10 px-2.5 py-1 text-xs font-semibold text-red-400">1 tâche urgente en retard</span>
            </div>
            <div class="grid gap-3 md:grid-cols-4">
              @for (column of preview; track column.name) {
                <div class="rounded-xl bg-bg-card p-3">
                  <p class="mb-3 flex items-center gap-2 text-xs font-semibold text-zinc-400">
                    <span class="size-2 rounded-full" [style.background-color]="column.color"></span>{{ column.name }}
                  </p>
                  @for (task of column.tasks; track task.title) {
                    <div class="mb-2 rounded-lg border border-border-subtle bg-bg-surface p-3">
                      <p class="text-sm font-medium text-zinc-100">{{ task.title }}</p>
                      <p class="mt-2 text-xs" [class]="task.late ? 'text-red-400' : 'text-zinc-500'">{{ task.meta }}</p>
                    </div>
                  }
                </div>
              }
            </div>
            <div class="mt-3 rounded-xl border border-indigo-500/25 bg-indigo-500/10 p-4">
              <p class="text-xs font-semibold text-indigo-300">Assistant Kora</p>
              <p class="mt-1 text-sm leading-6 text-zinc-200">
                « Point de la semaine pour Boutique Adjoua : maquettes validées, catalogue à 80 %.
                Le paiement Orange Money et Wave a 2 jours de retard : Moussa le termine pour la démo de vendredi. »
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Fonctionnalités -->
      <section class="border-t border-border-subtle bg-bg-surface/50 py-20">
        <div class="mx-auto max-w-6xl px-5">
          <h2 class="max-w-2xl font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Tout ce qu'une agence de 3 à 30 personnes doit suivre
          </h2>
          <div class="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            @for (feature of features; track feature.title) {
              <article class="rounded-2xl border border-border-subtle bg-bg-card p-6">
                <span class="text-2xl">{{ feature.icon }}</span>
                <h3 class="mt-4 font-semibold text-white">{{ feature.title }}</h3>
                <p class="mt-2 text-sm leading-6 text-zinc-400">{{ feature.text }}</p>
              </article>
            }
          </div>
        </div>
      </section>

      <!-- Ce que l'assistant sait faire -->
      <section class="py-20">
        <div class="mx-auto grid max-w-6xl items-center gap-12 px-5 lg:grid-cols-2">
          <div>
            <p class="text-sm font-bold uppercase tracking-widest text-indigo-400">Assistant IA</p>
            <h2 class="mt-3 font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Il lit vos tableaux, pas Internet.
            </h2>
            <p class="mt-4 text-zinc-400">
              L'assistant reçoit les vrais projets, tâches, échéances et membres de votre espace.
              Il répond en français, sans inventer de tâche ni de date.
            </p>
          </div>
          <ul class="space-y-3">
            @for (prompt of prompts; track prompt) {
              <li class="rounded-xl border border-border-subtle bg-bg-surface px-5 py-4 text-sm text-zinc-200">« {{ prompt }} »</li>
            }
          </ul>
        </div>
      </section>

      <section class="px-5 pb-20">
        <div class="mx-auto max-w-6xl rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/15 to-bg-surface px-8 py-14 text-center">
          <h2 class="font-[family-name:var(--font-display)] text-3xl font-bold tracking-tight text-white">Visitez l'agence Studio Baobab</h2>
          <p class="mx-auto mt-3 max-w-xl text-zinc-400">Une agence fictive d'Abidjan avec son équipe, 3 projets clients et leurs tâches. Rien à installer.</p>
          <a routerLink="/auth/login" [queryParams]="{ demo: 1 }" class="mt-8 inline-block rounded-xl bg-indigo-500 px-6 py-3.5 text-sm font-bold text-bg-card hover:bg-indigo-400">Entrer dans la démo</a>
        </div>
      </section>

      <footer class="border-t border-border-subtle py-8 text-center text-sm text-zinc-500">
        Kora — projet de démonstration développé par Ange Ephraïm Ekra · Angular, NestJS, PostgreSQL, IA
      </footer>
    </div>
  `,
})
export class LandingComponent {
  protected readonly auth = inject(AuthService);

  protected readonly preview = [
    { name: 'À faire', color: '#94a3b8', tasks: [{ title: 'Mise en ligne et nom de domaine', meta: 'Moussa · dans 14 j', late: false }] },
    { name: 'En cours', color: '#f59e0b', tasks: [{ title: 'Paiement Orange Money et Wave', meta: 'Urgent · en retard de 2 j', late: true }, { title: 'Intégration du catalogue', meta: 'Kévin · dans 3 j', late: false }] },
    { name: 'En revue client', color: '#8b5cf6', tasks: [{ title: 'Validation des photos produit', meta: 'Aïcha · demain', late: false }] },
    { name: 'Terminé', color: '#10b981', tasks: [{ title: 'Maquettes Figma des pages produit', meta: 'Grâce', late: false }] },
  ];

  protected readonly features = [
    { icon: '🗂️', title: 'Un tableau par client', text: 'Chaque projet client a son Kanban : à faire, en cours, en revue client, terminé.' },
    { icon: '⏰', title: 'Retards visibles', text: 'Priorités, échéances et responsables : le tableau de bord montre ce qui coince.' },
    { icon: '👥', title: 'Toute l\'équipe', text: 'Chefs de projet, développeurs et designers, avec des rôles propriétaire, admin, membre.' },
    { icon: '✨', title: 'Assistant IA', text: 'Comptes-rendus, mises à jour client, découpage de tâches : rédigés à partir de vos données.' },
  ];

  protected readonly prompts = [
    'Rédige la mise à jour hebdomadaire à envoyer au client Boutique Adjoua',
    'Quelles tâches sont en retard, et qui doit les débloquer ?',
    "Prépare l'ordre du jour de la réunion d'équipe de lundi",
    'Découpe « Paiement Orange Money et Wave » en sous-tâches',
  ];
}
