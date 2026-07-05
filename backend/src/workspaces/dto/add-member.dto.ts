import { z } from 'zod';

export const workspaceRoleSchema = z.enum(['OWNER', 'ADMIN', 'MEMBER']);

export const addMemberSchema = z.object({
  email: z.email(),
  role: workspaceRoleSchema.default('MEMBER'),
});

export type AddMemberDto = z.infer<typeof addMemberSchema>;
