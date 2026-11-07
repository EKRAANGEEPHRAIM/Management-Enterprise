import { z } from 'zod';

export const createTaskSchema = z.object({
  boardId: z.string().uuid(),
  columnId: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  dueDate: z.coerce.date().optional(),
  assigneeIds: z.array(z.string().uuid()).optional(),
  position: z.number().int().min(0).optional(),
});

export type CreateTaskDto = z.infer<typeof createTaskSchema>;
