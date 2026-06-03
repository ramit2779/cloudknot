import { z } from "zod";

// ── Reusable field definitions ────────────────────────────────

const projectStatus     = z.enum(["active", "in-progress", "done", "paused"]);
const projectVisibility = z.enum(["public", "private"]);

// ── Schemas ───────────────────────────────────────────────────

export const CreateProjectSchema = z.object({
  name:        z.string().min(1, "Name is required").max(200),
  description: z.string().max(2000).optional(),
  visibility:  projectVisibility.default("private"),
});

export const UpdateProjectSchema = z.object({
  name:        z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  status:      projectStatus.optional(),
  visibility:  projectVisibility.optional(),
  progress:    z.number().int().min(0).max(100).optional(),
});

// ── Inferred TypeScript types ─────────────────────────────────

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>;
