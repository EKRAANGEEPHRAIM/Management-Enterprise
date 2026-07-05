import { z } from 'zod';

export const updateWorkspaceSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
});

export type UpdateWorkspaceDto = z.infer<typeof updateWorkspaceSchema>;
