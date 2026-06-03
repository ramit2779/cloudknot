import { z } from "zod";

export const CreateTeamSchema = z.object({
  name:        z.string().min(1, "Team name is required").max(100),
  description: z.string().max(500).optional(),
  memberIds:   z.array(z.string().min(1)).default([]),
});

export type CreateTeamInput = z.infer<typeof CreateTeamSchema>;
