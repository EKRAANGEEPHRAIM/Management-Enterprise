import { z } from 'zod';

export const moveTaskSchema = z.object({
  columnId: z.string().uuid(),
  position: z.number().int().min(0),
});

export type MoveTaskDto = z.infer<typeof moveTaskSchema>;
