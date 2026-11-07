import {
  Controller,
  Delete,
  Get,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ConversationService } from './conversation.service';
import { ZodValidationPipe } from '../auth/pipes/zod-validation.pipe';
import { chatQuerySchema } from './dto/chat.dto';
import type { ChatQueryDto } from './dto/chat.dto';
import { AiService } from './ai.service';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly conversationService: ConversationService,
  ) {}

  @Get('conversations')
  findAll(@CurrentUser('userId') userId: string) {
    return this.conversationService.findAllForUser(userId);
  }

  @Get('conversations/:id')
  findOne(
    @CurrentUser('userId') userId: string,
    @Param('id') conversationId: string,
  ) {
    return this.conversationService.findOne(userId, conversationId);
  }

  @Delete('conversations/:id')
  async remove(
    @CurrentUser('userId') userId: string,
    @Param('id') conversationId: string,
  ) {
    await this.conversationService.remove(userId, conversationId);
    return { ok: true };
  }

  @Get('chat/stream')
  async stream(
    @CurrentUser('userId') userId: string,
    @Query(new ZodValidationPipe(chatQuerySchema)) query: ChatQueryDto,
    @Res() res: Response,
  ): Promise<void> {
    const { conversationId, content, model, workspaceId } = query;

    // Appelé avant d'ouvrir le flux : une erreur (quota, clé IA absente, accès refusé)
    // repart en réponse HTTP normale avec son code et son message
    const result = await this.aiService.streamChat(
      userId,
      content,
      conversationId,
      model,
      workspaceId,
    );

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    try {
      for await (const chunk of result.stream) {
        res.write(`event: delta\ndata: ${JSON.stringify({ data: chunk })}\n\n`);
      }
    } catch {
      // Le fournisseur IA a coupé en cours de route : on prévient le client sans planter
      res.write(`event: error\ndata: ${JSON.stringify({ data: "La réponse de l'assistant a été interrompue." })}\n\n`);
      res.end();
      return;
    }

    const payload = {
      conversationId: result.conversationId,
      messageId: result.messageId,
      title: result.title,
    };
    res.write(`event: done\ndata: ${JSON.stringify({ data: payload })}\n\n`);
    res.end();
  }
}
