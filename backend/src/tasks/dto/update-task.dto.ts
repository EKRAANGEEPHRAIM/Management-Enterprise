import { z } from 'zod';

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional().nullable(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional().nullable(),
  dueDate: z.coerce.date().optional().nullable(),
  assigneeIds: z.array(z.string().uuid()).optional(),
});

export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;
