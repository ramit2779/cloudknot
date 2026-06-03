import { z } from "zod";

// ── Reusable field definitions ────────────────────────────────

const taskStatus   = z.enum(["todo", "inprogress", "done"]);
const taskPriority = z.enum(["high", "medium", "low"]);

// ── Schemas ───────────────────────────────────────────────────

export const CreateTaskSchema = z.object({
  title:       z.string().min(1, "Title is required").max(200),
  description: z.string().max(2000).optional(),
  priority:    taskPriority.default("medium"),
  status:      taskStatus.default("todo"),
  tags:        z.string().max(500).default(""),
  assignedTo:  z.string().max(100).optional(),
  projectId:   z.string().cuid().optional(),
  dueDate:     z.string().datetime({ offset: true }).optional(),
});

export const UpdateTaskSchema = z.object({
  title:       z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  priority:    taskPriority.optional(),
  status:      taskStatus.optional(),
  tags:        z.string().max(500).optional(),
  assignedTo:  z.string().max(100).nullable().optional(),
  projectId:   z.string().cuid().nullable().optional(),
  dueDate:     z.string().datetime({ offset: true }).nullable().optional(),
});

// ── Inferred TypeScript types ─────────────────────────────────

export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;
