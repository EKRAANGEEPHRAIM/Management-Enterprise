import { z } from 'zod';

export const createBoardSchema = z.object({
  workspaceId: z.uuid(),
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
});

export type CreateBoardDto = z.infer<typeof createBoardSchema>;
