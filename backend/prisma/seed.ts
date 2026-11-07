import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, TaskPriority, WorkspaceRole } from '@prisma/client';

// Agence fictive « Studio Baobab » (Abidjan) pour la démo publique de Kora.
// Relancer le seed remet l'espace de démo à zéro sans toucher aux autres comptes.
const DEMO_PASSWORD = 'Demo2026!';
const WORKSPACE_SLUG = 'studio-baobab-demo';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

const daysFromNow = (days: number): Date => new Date(Date.now() + days * 86_400_000);

const TEAM = [
  { email: 'demo@kora.app', name: 'Aïcha Koné', role: WorkspaceRole.OWNER },
  { email: 'moussa@kora.app', name: 'Moussa Traoré', role: WorkspaceRole.ADMIN },
  { email: 'grace@kora.app', name: 'Grâce Yao', role: WorkspaceRole.MEMBER },
  { email: 'kevin@kora.app', name: 'Kévin Aka', role: WorkspaceRole.MEMBER },
];

const COLUMNS = [
  { name: 'À faire', color: '#94a3b8' },
  { name: 'En cours', color: '#f59e0b' },
  { name: 'En revue client', color: '#8b5cf6' },
  { name: 'Terminé', color: '#10b981' },
];

type TaskSeed = {
  title: string;
  description?: string;
  column: number;
  priority: TaskPriority;
  due?: number;
  assignees: string[];
  comment?: [string, string];
};

const BOARDS: { name: string; description: string; tasks: TaskSeed[] }[] = [
  {
    name: 'Boutique Adjoua — site e-commerce',
    description: 'Boutique de pagnes et accessoires : catalogue, panier, paiement Mobile Money. Livraison prévue fin du mois.',
    tasks: [
      { title: 'Maquettes Figma des pages produit', column: 3, priority: TaskPriority.HIGH, due: -12, assignees: ['grace@kora.app'] },
      { title: 'Intégration du catalogue (Angular)', column: 1, priority: TaskPriority.HIGH, due: 3, assignees: ['kevin@kora.app'], comment: ['kevin@kora.app', 'Les filtres par taille et couleur sont faits, reste la pagination.'] },
      { title: 'Paiement Orange Money et Wave', description: 'Intégrer l\'API de l\'agrégateur et gérer les notifications de paiement.', column: 1, priority: TaskPriority.URGENT, due: -2, assignees: ['moussa@kora.app'], comment: ['demo@kora.app', 'Le client attend une démo du paiement vendredi, c\'est le point bloquant.'] },
      { title: 'Validation des photos produit par le client', column: 2, priority: TaskPriority.MEDIUM, due: 1, assignees: ['demo@kora.app'] },
      { title: 'Mise en ligne et nom de domaine', column: 0, priority: TaskPriority.MEDIUM, due: 14, assignees: ['moussa@kora.app'] },
      { title: 'Formation de l\'équipe de la boutique', column: 0, priority: TaskPriority.LOW, due: 18, assignees: ['demo@kora.app'] },
    ],
  },
  {
    name: 'Banque Horizon — application mobile',
    description: 'Application de consultation de comptes et de virements pour une microfinance. Phase de conception.',
    tasks: [
      { title: 'Atelier de cadrage avec la direction', column: 3, priority: TaskPriority.HIGH, due: -20, assignees: ['demo@kora.app'] },
      { title: 'Parcours utilisateur : ouverture de compte', column: 2, priority: TaskPriority.HIGH, due: 2, assignees: ['grace@kora.app'], comment: ['grace@kora.app', 'Version 2 envoyée au client avec les retours de l\'atelier.'] },
      { title: 'Choix de l\'architecture (Ionic + NestJS)', column: 1, priority: TaskPriority.MEDIUM, due: 5, assignees: ['moussa@kora.app', 'kevin@kora.app'] },
      { title: 'Devis de la phase 2', column: 0, priority: TaskPriority.URGENT, due: -1, assignees: ['demo@kora.app'] },
      { title: 'Audit de sécurité des API existantes', column: 0, priority: TaskPriority.HIGH, due: 10, assignees: [] },
    ],
  },
  {
    name: 'Studio Baobab — site de l\'agence',
    description: 'Projet interne : refonte du site vitrine et des études de cas.',
    tasks: [
      { title: 'Rédiger l\'étude de cas Boutique Adjoua', column: 0, priority: TaskPriority.LOW, due: 25, assignees: ['demo@kora.app'] },
      { title: 'Nouvelle page Services', column: 1, priority: TaskPriority.MEDIUM, due: 7, assignees: ['grace@kora.app'] },
      { title: 'Optimiser le score Lighthouse', column: 3, priority: TaskPriority.LOW, due: -8, assignees: ['kevin@kora.app'] },
    ],
  },
];

async function main(): Promise<void> {
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const users = new Map<string, string>();
  for (const member of TEAM) {
    const user = await prisma.user.upsert({
      where: { email: member.email },
      update: { name: member.name, password },
      create: { email: member.email, name: member.name, password },
    });
    users.set(member.email, user.id);
  }

  // Les tableaux, colonnes, tâches et commentaires partent en cascade avec l'espace
  await prisma.workspace.deleteMany({ where: { slug: WORKSPACE_SLUG } });
  const workspace = await prisma.workspace.create({
    data: {
      name: 'Studio Baobab',
      slug: WORKSPACE_SLUG,
      description: 'Agence digitale à Abidjan : sites, applications mobiles et e-commerce.',
      members: {
        create: TEAM.map((member) => ({ userId: users.get(member.email)!, role: member.role })),
      },
    },
  });

  for (const [boardIndex, boardSeed] of BOARDS.entries()) {
    const board = await prisma.board.create({
      data: { workspaceId: workspace.id, name: boardSeed.name, description: boardSeed.description, position: boardIndex },
    });
    const columns: { id: string }[] = [];
    for (const [position, column] of COLUMNS.entries()) {
      columns.push(await prisma.column.create({ data: { boardId: board.id, name: column.name, color: column.color, position } }));
    }

    for (const [position, taskSeed] of boardSeed.tasks.entries()) {
      const task = await prisma.task.create({
        data: {
          boardId: board.id,
          columnId: columns[taskSeed.column].id,
          title: taskSeed.title,
          description: taskSeed.description,
          priority: taskSeed.priority,
          position,
          dueDate: taskSeed.due === undefined ? undefined : daysFromNow(taskSeed.due),
          assignees: { connect: taskSeed.assignees.map((email) => ({ id: users.get(email)! })) },
        },
      });
      if (taskSeed.comment) {
        await prisma.comment.create({
          data: { taskId: task.id, authorId: users.get(taskSeed.comment[0])!, content: taskSeed.comment[1] },
        });
      }
    }
  }

  console.log(`Seed terminé : espace « Studio Baobab », ${BOARDS.length} projets, compte demo@kora.app`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
