import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ConversationService {
  constructor(private readonly database: DatabaseService) {}

  findAllForUser(userId: string) {
    return this.database.conversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, role: true, content: true, createdAt: true },
        },
      },
    });
  }

  findOne(userId: string, conversationId: string) {
    return this.database.conversation.findFirst({
      where: { id: conversationId, userId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          select: { id: true, role: true, content: true, createdAt: true },
        },
      },
    });
  }

  create(userId: string, title: string, model: string) {
    return this.database.conversation.create({
      data: { userId, title, model },
    });
  }

  updateTitle(conversationId: string, userId: string, title: string) {
    return this.database.conversation.updateMany({
      where: { id: conversationId, userId },
      data: { title },
    });
  }

  remove(userId: string, conversationId: string) {
    return this.database.conversation.deleteMany({
      where: { id: conversationId, userId },
    });
  }

  async addMessage(conversationId: string, role: 'user' | 'assistant' | 'system', content: string) {
    return this.database.message.create({
      data: { conversationId, role, content },
      select: { id: true, role: true, content: true, createdAt: true },
    });
  }

  countMessages(conversationId: string) {
    return this.database.message.count({ where: { conversationId } });
  }
}
