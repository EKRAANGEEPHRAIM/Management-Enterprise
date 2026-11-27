# Kora — Le cockpit des agences digitales d'Afrique francophone

**Pour qui :** agences web, studios et petites équipes tech (3 à 30 personnes) d'Abidjan, Dakar,
Douala… qui gèrent plusieurs projets clients en parallèle.

Kora réunit les projets de vos clients, les tâches de l'équipe et les échéances. Son assistant IA
connaît vos dossiers : il rédige la mise à jour hebdomadaire pour le client, prépare l'ordre du
jour de la réunion et signale ce qui est en retard, à partir des données réelles de l'espace.

## Essayer la démo

**Application :** https://management-enterprise-amb9.vercel.app

Sur la page d'accueil, cliquez sur **« Explorer l'agence de démo »** : vous entrez dans
l'agence fictive **Studio Baobab** (Abidjan), avec 4 membres, 3 projets clients et 14 tâches.

| E-mail | Mot de passe |
| --- | --- |
| `demo@kora.app` | `Demo2026!` |

> L'API est hébergée sur un plan gratuit : le premier chargement peut prendre environ 30 secondes.
> L'assistant IA est limité à 30 messages par jour et par compte.

## Fonctionnalités

- **Espaces de travail** : une agence = un espace, avec ses membres et leurs rôles (propriétaire, admin, membre)
- **Un Kanban par projet client** : colonnes personnalisables (« À faire », « En cours »,
  « En revue client », « Terminé »…), glisser-déposer, priorités, échéances, tâches assignées
- **Retards visibles** : échéances dépassées en rouge, compteur de retards par projet et sur le tableau de bord
- **Tableau de bord** : projets, tâches, membres, retards, graphiques par priorité et par projet
- **Export CSV** des tâches d'un projet (compatible Excel en français)
- **Assistant IA** en français, qui reçoit en contexte les projets, tâches, échéances et membres de
  l'espace : mise à jour client, compte-rendu, ordre du jour, découpage d'une tâche

## Technique

| Couche | Technologies |
| --- | --- |
| Frontend | Angular 22 (standalone, signals), Tailwind CSS 4, Lucide, Chart.js |
| Backend | NestJS 11, validation Zod, JWT + refresh token, Helmet |
| Base de données | PostgreSQL (Neon) avec Prisma 7 |
| IA | Groq (Llama 3.3 70B) via le SDK OpenAI, réponses en flux (SSE) ; DeepSeek ou OpenAI possibles |
| Temps réel | Socket.IO, authentifié par JWT |
| Hébergement | Vercel (frontend), Render (API) |

**Points d'attention traités :**
- l'assistant ne lit que les espaces dont l'utilisateur est membre, et n'invente ni tâche ni date ;
- quota de messages IA par utilisateur et liste blanche de modèles, pour protéger la clé de la démo publique ;
- jeton d'accès de 15 minutes renouvelé automatiquement, refresh token de 7 jours ;
- connexion WebSocket authentifiée : l'identité vient du jeton vérifié, jamais du client.

Détails de conception : [ARCHITECTURE.md](ARCHITECTURE.md).

## Lancer le projet en local

Prérequis : Node.js 22, une base PostgreSQL (Neon gratuit) et, pour l'assistant, une clé Groq gratuite.

```bash
# API
cd backend
cp .env.example .env        # puis remplir DATABASE_URL, les secrets JWT et AI_API_KEY
npm install
npx prisma migrate deploy
npm run seed                # crée l'agence de démo Studio Baobab
npm run start:dev           # http://localhost:3000/api

# Frontend (dans un autre terminal)
cd frontend
npm install
npm start                   # http://localhost:4200
```

## Déploiement

- **API (Render)** : [`render.yaml`](render.yaml) décrit le service `kora-api`. Renseigner
  `DATABASE_URL`, `AI_API_KEY` et `FRONTEND_URL` (l'adresse Vercel) dans le tableau de bord Render ;
  les secrets JWT sont générés automatiquement. Lancer ensuite `npm run seed` une fois.
- **Frontend (Vercel)** : dossier racine `frontend`. Le site appelle directement l'API Render
  (`src/environments/environment.prod.ts`) pour que les réponses de l'IA arrivent en flux :
  si Render attribue une autre adresse que `kora-api.onrender.com`, la mettre à jour dans ce fichier.

## Contact

**Ange Ephraïm Ekra** — développeur full-stack Angular / NestJS.
GitHub : [EKRAANGEEPHRAIM](https://github.com/EKRAANGEEPHRAIM) · LinkedIn : _à ajouter_ · E-mail : _à ajouter_
