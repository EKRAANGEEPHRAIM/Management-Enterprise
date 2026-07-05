import { z } from 'zod';

export const createColumnSchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().max(50).optional(),
  position: z.number().int().min(0).optional(),
});

export type CreateColumnDto = z.infer<typeof createColumnSchema>;
