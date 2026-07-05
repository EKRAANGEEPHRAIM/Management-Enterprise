import { z } from 'zod';

export const reorderColumnsSchema = z.object({
  columnIds: z.array(z.string().uuid()),
});

export type ReorderColumnsDto = z.infer<typeof reorderColumnsSchema>;
