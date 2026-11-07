import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import OpenAI from 'openai';
import { DatabaseService } from '../database/database.service';
import { ConversationService } from './conversation.service';

type Provider = 'groq' | 'deepseek' | 'openai';

/** Messages envoyés à l'IA par utilisateur sur 24 h (protège le quota de la démo publique) */
const DAILY_MESSAGE_LIMIT = Number(process.env.AI_DAILY_LIMIT ?? 30);

/** Nombre maximum de tâches résumées dans le contexte envoyé au modèle */
const CONTEXT_TASK_LIMIT = 60;

const PRIORITY_LABEL: Record<string, string> = {
  LOW: 'basse',
  MEDIUM: 'moyenne',
  HIGH: 'haute',
  URGENT: 'urgente',
};

const SYSTEM_PROMPT = [
  "Tu es l'assistant de Kora, l'outil de gestion de projets des agences digitales d'Afrique francophone.",
  'Tu aides une équipe (chefs de projet, développeurs, designers) à piloter ses projets clients.',
  'Réponds en français, de façon concise, concrète et professionnelle, avec des listes quand c\'est utile.',
  'Tu sais notamment : rédiger un compte-rendu de réunion, une mise à jour hebdomadaire à envoyer au client,',
  'prioriser les tâches, repérer les retards et les risques, découper une fonctionnalité en tâches.',
  "Quand le contexte de l'espace de travail est fourni, appuie-toi uniquement sur ces données réelles :",
  "n'invente ni tâche, ni date, ni membre. Si une information manque, dis-le.",
].join(' ');

interface ChatStreamResult {
  stream: AsyncGenerator<string, void, unknown>;
  conversationId: string;
  messageId: string;
  title: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client: OpenAI;
  private readonly provider: Provider;
  private readonly defaultModel: string;

  constructor(
    private readonly conversationService: ConversationService,
    private readonly database: DatabaseService,
  ) {
    this.provider = (process.env.AI_PROVIDER as Provider) ?? 'groq';
    this.client = this.buildClient();
    this.defaultModel = process.env.AI_MODEL ?? this.fallbackModel();
  }

  private fallbackModel(): string {
    switch (this.provider) {
      case 'deepseek':
        return 'deepseek-chat';
      case 'openai':
        return 'gpt-4o-mini';
      case 'groq':
      default:
        return 'llama-3.3-70b-versatile';
    }
  }

  private buildClient(): OpenAI {
    const apiKey = process.env.AI_API_KEY?.trim() ?? 'missing';
    if (apiKey === 'missing') {
      this.logger.warn('AI_API_KEY is not set. AI requests will fail.');
    }

    switch (this.provider) {
      case 'deepseek':
        return new OpenAI({ apiKey, baseURL: 'https://api.deepseek.com/v1' });
      case 'openai':
        return new OpenAI({ apiKey });
      case 'groq':
      default:
        return new OpenAI({ apiKey, baseURL: 'https://api.groq.com/openai/v1' });
    }
  }

  private assertConfigured(): void {
    if (!process.env.AI_API_KEY?.trim()) {
      throw new ServiceUnavailableException(
        "L'assistant IA n'est pas configuré sur ce serveur (AI_API_KEY manquante).",
      );
    }
  }

  private async assertUnderDailyLimit(userId: string): Promise<void> {
    const sent = await this.database.message.count({
      where: {
        role: 'user',
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        conversation: { userId },
      },
    });
    if (sent >= DAILY_MESSAGE_LIMIT) {
      throw new HttpException(
        `Limite de ${DAILY_MESSAGE_LIMIT} messages par jour atteinte pour l'assistant. Réessayez demain.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  /**
   * Résumé texte des tableaux et tâches de l'espace de travail, pour que l'assistant
   * réponde sur les vrais projets de l'équipe. Réservé aux membres de l'espace.
   */
  private async workspaceContext(userId: string, workspaceId: string): Promise<string> {
    const membership = await this.database.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
    if (!membership) throw new ForbiddenException('Workspace access denied');

    const workspace = await this.database.workspace.findUnique({
      where: { id: workspaceId },
      include: {
        members: { include: { user: { select: { name: true } } } },
        boards: {
          orderBy: { position: 'asc' },
          include: {
            columns: { orderBy: { position: 'asc' } },
            tasks: {
              take: CONTEXT_TASK_LIMIT,
              orderBy: [{ dueDate: 'asc' }, { position: 'asc' }],
              include: { assignees: { select: { name: true } } },
            },
          },
        },
      },
    });
    if (!workspace) return '';

    const today = new Date().toISOString().slice(0, 10);
    const lines = [
      `Contexte de l'espace de travail « ${workspace.name} » (date du jour : ${today}).`,
      `Membres : ${workspace.members.map((m) => `${m.user.name} (${m.role})`).join(', ') || 'aucun'}.`,
    ];
    for (const board of workspace.boards) {
      lines.push(`\nProjet / tableau « ${board.name} »${board.description ? ` : ${board.description}` : ''}`);
      const columnName = new Map(board.columns.map((c) => [c.id, c.name]));
      for (const task of board.tasks) {
        const due = task.dueDate ? `, échéance ${task.dueDate.toISOString().slice(0, 10)}` : '';
        const who = task.assignees.length ? `, assignée à ${task.assignees.map((a) => a.name).join(' et ')}` : ', non assignée';
        lines.push(`- [${columnName.get(task.columnId) ?? '?'}] ${task.title} (priorité ${PRIORITY_LABEL[task.priority]}${due}${who})`);
      }
    }
    return lines.join('\n');
  }

  /** Seuls le modèle par défaut et ceux listés dans AI_ALLOWED_MODELS peuvent être demandés */
  private resolveModel(requested?: string): string {
    const allowed = new Set([this.defaultModel, ...(process.env.AI_ALLOWED_MODELS ?? '').split(',').map((m) => m.trim()).filter(Boolean)]);
    return requested && allowed.has(requested) ? requested : this.defaultModel;
  }

  async streamChat(
    userId: string,
    content: string,
    conversationId?: string,
    requestedModel?: string,
    workspaceId?: string,
  ): Promise<ChatStreamResult> {
    // Vérifications avant d'enregistrer quoi que ce soit
    this.assertConfigured();
    await this.assertUnderDailyLimit(userId);
    const context = workspaceId ? await this.workspaceContext(userId, workspaceId) : '';
    const model = this.resolveModel(requestedModel);

    let activeConversationId = conversationId;
    let title: string;

    if (activeConversationId) {
      const existing = await this.conversationService.findOne(userId, activeConversationId);
      if (!existing) {
        throw new NotFoundException('Conversation not found');
      }
      title = existing.title;
    } else {
      const created = await this.conversationService.create(userId, this.makeTitle(content), model);
      activeConversationId = created.id;
      title = created.title;
    }

    await this.conversationService.addMessage(activeConversationId, 'user', content);

    const history = await this.conversationService.findOne(userId, activeConversationId);
    const messages = (history?.messages ?? []).map((m) => ({
      role: m.role as 'user' | 'assistant' | 'system',
      content: m.content,
    }));

    const systemMessage = {
      role: 'system' as const,
      content: context ? `${SYSTEM_PROMPT}\n\n${context}` : SYSTEM_PROMPT,
    };

    const completion = await this.client.chat.completions.create({
      model,
      messages: [systemMessage, ...messages],
      stream: true,
      temperature: 0.7,
      max_tokens: 2048,
    });

    const result: ChatStreamResult = {
      stream: null as unknown as AsyncGenerator<string, void, unknown>,
      conversationId: activeConversationId,
      messageId: '',
      title,
    };

    const conversationService = this.conversationService;
    const targetConversationId = activeConversationId;

    const generator = async function* (): AsyncGenerator<string, void, unknown> {
      let accumulated = '';
      for await (const chunk of completion) {
        const delta = chunk.choices[0]?.delta?.content ?? '';
        if (delta) {
          accumulated += delta;
          yield delta;
        }
      }
      const saved = await conversationService.addMessage(
        targetConversationId,
        'assistant',
        accumulated,
      );
      result.messageId = saved.id;
    };

    result.stream = generator();
    return result;
  }

  private makeTitle(content: string): string {
    const clean = content.replace(/\s+/g, ' ').trim();
    return clean.length > 50 ? `${clean.slice(0, 47)}...` : clean || 'Nouvelle conversation';
  }
}
