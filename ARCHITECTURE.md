# Kora — Architecture

> Document de conception du projet, mis à jour pour refléter le code actuel.
> Présentation du produit et démarrage : voir le [README](README.md).

## 1. Vision produit
Outil de gestion de projets pour les agences digitales d'Afrique francophone : un espace de
travail par agence, un tableau Kanban par projet client, des tâches assignées avec priorités et
échéances, et un assistant IA qui s'appuie sur les données réelles de l'espace.

## 2. Stack

### Frontend
- **Angular 22** (composants standalone, signals, `inject()`)
- **Tailwind CSS 4** (thème sombre Kora défini dans `src/styles.css`)
- **Lucide Angular** pour les icônes, **Chart.js** pour le tableau de bord
- Réponses de l'assistant IA reçues en flux (Server-Sent Events)

### Backend
- **NestJS 11** (architecture modulaire)
- **Prisma 7** + **PostgreSQL** sur **Neon** (`DATABASE_URL` seule ; l'URL directe des migrations en est déduite)
- **Socket.IO** (`@nestjs/websockets`) pour le temps réel, avec authentification par JWT
- **Zod** pour la validation des payloads HTTP
- **SDK OpenAI** pointé vers Groq, DeepSeek ou OpenAI pour l'assistant

## 3. Structure du dépôt

```
Management-SAAS/
├── backend/                 # API NestJS
│   ├── prisma/              # schema.prisma, migrations, seed.ts (agence de démo)
│   └── src/                 # auth, workspaces, boards, tasks, comments, realtime, ai
├── frontend/                # Application Angular
│   └── src/app/             # core, features, state, models
├── render.yaml              # déploiement de l'API sur Render
└── ARCHITECTURE.md
```

## 4. Modèle de données (Prisma)

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String
  avatarUrl String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  memberships WorkspaceMember[]
  tasks       Task[]            @relation("TaskAssignees")
  comments    Comment[]
  activities  Activity[]
}

model Workspace {
  id          String   @id @default(uuid())
  name        String
  slug        String   @unique
  description String?
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  members WorkspaceMember[]
  boards  Board[]
}

enum WorkspaceRole {
  OWNER
  ADMIN
  MEMBER
}

model WorkspaceMember {
  id          String        @id @default(uuid())
  workspaceId String
  userId      String
  role        WorkspaceRole @default(MEMBER)
  joinedAt    DateTime      @default(now())

  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([workspaceId, userId])
}

model Board {
  id          String   @id @default(uuid())
  workspaceId String
  name        String
  description String?
  position    Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  columns   Column[]
  tasks     Task[]
}

model Column {
  id       String @id @default(uuid())
  boardId  String
  name     String
  position Int    @default(0)
  color    String?

  board Board  @relation(fields: [boardId], references: [id], onDelete: Cascade)
  tasks Task[]
}

enum TaskPriority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

model Task {
  id          String       @id @default(uuid())
  boardId     String
  columnId    String
  title       String
  description String?
  priority    TaskPriority @default(MEDIUM)
  position    Int          @default(0)
  dueDate     DateTime?
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt

  board      Board       @relation(fields: [boardId], references: [id], onDelete: Cascade)
  column     Column      @relation(fields: [columnId], references: [id], onDelete: Cascade)
  assignees  User[]      @relation("TaskAssignees")
  comments   Comment[]
  activities Activity[]
}

model Comment {
  id        String   @id @default(uuid())
  taskId    String
  authorId  String
  content   String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  task   Task @relation(fields: [taskId], references: [id], onDelete: Cascade)
  author User @relation(fields: [authorId], references: [id], onDelete: Cascade)
}

model Activity {
  id          String   @id @default(uuid())
  workspaceId String
  taskId      String?
  actorId     String
  type        String
  metadata    Json?
  createdAt   DateTime @default(now())

  workspace Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  task      Task?     @relation(fields: [taskId], references: [id], onDelete: Cascade)
  actor     User      @relation(fields: [actorId], references: [id], onDelete: Cascade)
}
```

## 5. Architecture backend (NestJS)

### Modules
- `AuthModule` — inscription, connexion, renouvellement (JWT, guards)
- `WorkspacesModule` — espaces de travail + membres et rôles
- `BoardsModule` — projets (tableaux) + colonnes
- `TasksModule` — tâches, assignations, déplacement entre colonnes
- `CommentsModule` — commentaires de tâche
- `RealtimeModule` — passerelle WebSocket
- `AiModule` — assistant IA et conversations
- `DatabaseModule` — client Prisma global

### Flow typique
1. Client → Controller → DTO Zod → `ZodValidationPipe`
2. Service → `PrismaService` (transactions si nécessaire)
3. Événement important → `EventEmitter` → `RealtimeGateway` broadcast
4. Réponse HTTP via DTO/entité

### Real-time
- Gateway `/realtime` namespace
- Le client envoie son jeton d'accès (`handshake.auth.token`) : l'identité vient du JWT vérifié,
  et la room `workspace:{id}` n'est rejointe que par les membres de l'espace
- Rooms par `workspace:{id}` et `user:{id}`
- Événements: `task.created`, `task.updated`, `task.moved`, `comment.created`, `activity.created`
- Le frontend ne s'y abonne pas encore (prochaine étape)

### Assistant IA (`AiModule`)
- `GET /api/ai/chat/stream` : réponse en flux, historique enregistré par conversation
- Avec `workspaceId`, le prompt système contient les projets, colonnes, tâches, échéances et
  membres de l'espace (accès vérifié), pour que l'assistant n'invente rien
- Garde-fous : quota `AI_DAILY_LIMIT` messages par utilisateur et par 24 h, modèles limités à
  `AI_MODEL` et `AI_ALLOWED_MODELS`, erreur claire si `AI_API_KEY` manque

## 6. Architecture frontend (Angular)

### Structure `frontend/src/app`
```
app/
├── core/                    # guards, intercepteur (jeton + renouvellement), services HTTP, modèles
├── features/
│   ├── landing/             # page d'accueil publique
│   ├── auth/                # connexion (avec compte de démo), inscription
│   ├── workspaces/          # liste, tableau de bord, équipe
│   ├── boards/              # liste des projets, Kanban
│   └── chat/                # assistant IA
├── state/                   # stores à base de signals (workspace, board, auth)
└── app.config.ts
```

### State management
- Stores à base de signals Angular (`state/`) : `AuthStore`, `WorkspaceStore`, `BoardStore`
- Services HTTP dans `core/services`, appelés depuis les composants

### Composants clés
- `App` (mise en page : barre latérale Kora)
- `LandingComponent` (page d'accueil publique)
- `KanbanComponent` (colonnes du projet, glisser-déposer, export CSV)
- `DashboardComponent` (chiffres clés, retards, graphiques)
- `AiChatComponent` (assistant avec suggestions)

## 7. Authentification
- JWT access (15 min) + refresh token (7 jours) ; `POST /api/auth/refresh`
- L'intercepteur Angular renouvelle le jeton sur un 401, puis rejoue la requête
- Guards côté Angular
- `JWTStrategy` côté NestJS
- Mots de passe hashés avec bcrypt

## 8. Sécurité
- CORS configuré par origine front
- Validation Zod systématique
- Autorisation par workspace (rôle requis)
- Pas de secrets dans le frontend (sauf clés publiques)
- `.env` backend uniquement

## 9. Avancement

| Étape | État |
| --- | --- |
| Backend : auth, espaces, membres, projets, colonnes, tâches, commentaires | Fait |
| Assistant IA en flux avec contexte de l'espace | Fait |
| Frontend : accueil, auth, espaces, tableau de bord, Kanban, équipe, assistant | Fait |
| Déploiement (Render + Vercel) et seed de démo | Prêt |
| Détail d'une tâche avec ses commentaires dans l'interface | À faire |
| Abonnement du frontend au temps réel (notifications) | À faire |
| Page « Discussions » | À faire (placeholder, absente de la navigation) |

## 10. Variables d’environnement (backend `.env`)

Voir [`backend/.env.example`](backend/.env.example) : `DATABASE_URL`, `JWT_SECRET`,
`JWT_REFRESH_SECRET`, `FRONTEND_URL`, `PORT`, `AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`,
`AI_ALLOWED_MODELS`, `AI_DAILY_LIMIT`.
