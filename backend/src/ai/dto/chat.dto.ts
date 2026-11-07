import { z } from 'zod';

export const chatQuerySchema = z.object({
  content: z.string().min(1).max(4000),
  conversationId: z.string().uuid().optional(),
  /** Espace de travail dont l'assistant reçoit les tableaux et tâches en contexte */
  workspaceId: z.string().uuid().optional(),
  model: z.string().optional(),
});

export type ChatQueryDto = z.infer<typeof chatQuerySchema>;
