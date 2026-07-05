import { z } from 'zod';

export const registerSchema = z.object({
  email: z.email(),
  name: z.string().min(2).max(100),
  password: z.string().min(8).max(100),
});

export type RegisterDto = z.infer<typeof registerSchema>;
