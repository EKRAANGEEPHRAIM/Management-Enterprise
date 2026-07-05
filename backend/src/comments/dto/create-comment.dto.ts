import { z } from 'zod';

export const createCommentSchema = z.object({
  taskId: z.uuid(),
  content: z.string().min(1).max(5000),
});

export type CreateCommentDto = z.infer<typeof createCommentSchema>;
