# Project Management SaaS — Architecture

## 1. Vision produit
Linear/Jira-like SaaS multi-tenant avec workspaces, boards Kanban, tâches, commentaires, assignation et notifications temps réel.

## 2. Stack

### Frontend
- **Angular v22** (zoneless, OnPush par défaut, signals-first, inject())
- **@ngrx/signals** (SignalStore) pour l’état global complexe
- **RxJS** uniquement pour WebSocket / HTTP complexes, immédiatement converti via `toSignal()`
- **Tailwind CSS v4** + **Spartan/UI** (headless primitives + Helm styles)
- **Lucide Angular** pour les icônes

### Backend
- **NestJS v11** (architecture modulaire)
- **Prisma ORM v7.5+** (moteur Wasm, query caching, nested transactions savepoints)
- **PostgreSQL** sur **Neon** (DATABASE_URL poolé + DIRECT_URL pour migrations)
- **WebSocket** via `@nestjs/platform-socket.io` pour notifications temps réel
- **Zod** pour validation des payloads HTTP

## 3. Structure monorepo

```
Management-SAAS/
├── apps/
│   ├── web/                 # Angular frontend
│   └── api/                 # NestJS backend
├── packages/
│   └── shared/              # types/contracts partagés (optionnel)
├── prisma/
│   └── schema.prisma        # modèle de données unique
├── .env                     # backend uniquement
├── .env.example
├── docker-compose.yml       # Postgres local optionnel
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
- `AuthModule` — authentification (JWT, guards)
- `UsersModule` — CRUD utilisateurs
- `WorkspacesModule` — workspaces + membres
- `BoardsModule` — boards + colonnes
- `TasksModule` — tâches + assignations
- `CommentsModule` — commentaires
- `ActivitiesModule` — activité + notifications
- `RealtimeModule` — WebSocket gateway
- `PrismaModule` — provider global

### Flow typique
1. Client → Controller → DTO Zod → `ZodValidationPipe`
2. Service → `PrismaService` (transactions si nécessaire)
3. Événement important → `EventEmitter` → `RealtimeGateway` broadcast
4. Réponse HTTP via DTO/entité

### Real-time
- Gateway `/realtime` namespace
- Rooms par `workspace:{id}` et `user:{id}`
- Événements: `task.created`, `task.updated`, `task.moved`, `comment.created`, `activity.created`

## 6. Architecture frontend (Angular)

### Structure `apps/web/src/app`
```
app/
├── core/                    # guards, interceptors, providers globaux
├── shared/                  # UI components (Spartan), pipes, utils
├── features/
│   ├── auth/
│   ├── workspaces/
│   ├── boards/
│   ├── tasks/
│   └── notifications/
├── services/                # HTTP services (RxJS) + WebSocket service
├── state/                   # SignalStores
├── models/                  # interfaces TypeScript
└── app.config.ts
```

### State management
- **SignalStore** global:
  - `AuthStore`
  - `WorkspaceStore`
  - `BoardStore`
  - `TaskStore`
  - `NotificationStore`
- `toSignal()` pour les appels HTTP
- Aucun `.subscribe()` dans les composants

### Composants clés
- `WorkspaceLayoutComponent` (shell avec sidebar)
- `BoardComponent` (Kanban)
- `TaskCardComponent`
- `TaskDetailSheetComponent` (tâche + commentaires)
- `NotificationToastComponent`

## 7. Authentification
- JWT access + refresh tokens
- Guards côté Angular
- `JWTStrategy` côté NestJS
- Mots de passe hashés avec bcrypt

## 8. Sécurité
- CORS configuré par origine front
- Validation Zod systématique
- Autorisation par workspace (rôle requis)
- Pas de secrets dans le frontend (sauf clés publiques)
- `.env` backend uniquement

## 9. Plan d’implémentation par étapes

1. **Backend base** — NestJS + Prisma + Neon + modules CRUD
2. **Auth** — JWT register/login/guards
3. **Workspaces** — CRUD + membres
4. **Boards & Columns** — CRUD + ordonnancement
5. **Tasks** — CRUD + assignation + drag & drop
6. **Comments** — CRUD tâche
7. **Realtime** — WebSocket + notifications
8. **Frontend base** — Angular + Tailwind v4 + Spartan + Lucide
9. **Auth UI** — login/register
10. **Workspace UI** — liste, création, invitation
11. **Board UI** — Kanban
12. **Task UI** — détail + commentaires
13. **Notifications UI** — temps réel
14. **Polish & déploiement**

## 10. Variables d’environnement (backend `.env`)

```
DATABASE_URL=postgresql://...
DIRECT_URL=postgresql://...
JWT_SECRET=...
JWT_REFRESH_SECRET=...
FRONTEND_URL=http://localhost:4200
```

---

**Prochaine étape proposée** : mettre en place le backend NestJS + Prisma + modèle de données.
