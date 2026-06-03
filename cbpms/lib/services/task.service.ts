// ─────────────────────────────────────────────────────────────
//  Task Service
//  Pure business logic — no HTTP, no session, no NextResponse.
//  Called by API route handlers after auth + validation.
// ─────────────────────────────────────────────────────────────

import { prisma } from "@/lib/db";
import type { CreateTaskInput, UpdateTaskInput } from "@/lib/validations/task.schema";

// ── List ──────────────────────────────────────────────────────

export async function listTasks(userId: string) {
  return prisma.task.findMany({
    where:   { createdById: userId },
    orderBy: { createdAt: "desc" },
  });
}

// ── Create ────────────────────────────────────────────────────

export async function createTask(userId: string, input: CreateTaskInput) {
  return prisma.task.create({
    data: {
      title:       input.title.trim(),
      description: input.description?.trim() ?? null,
      status:      input.status ?? "todo",
      priority:    input.priority ?? "medium",
      tags:        input.tags ?? "",
      assignedTo:  input.assignedTo?.trim() || null,
      projectId:   input.projectId ?? null,
      dueDate:     input.dueDate ? new Date(input.dueDate) : null,
      createdById: userId,
    },
  });
}

// ── Get single (ownership-checked) ───────────────────────────

export async function getOwnedTask(id: string, userId: string) {
  const task = await prisma.task.findUnique({ where: { id } });
  if (!task || task.createdById !== userId) return null;
  return task;
}

// ── Update ────────────────────────────────────────────────────

export async function updateTask(
  id: string,
  userId: string,
  input: UpdateTaskInput
) {
  const existing = await getOwnedTask(id, userId);
  if (!existing) return null;

  return prisma.task.update({
    where: { id },
    data: {
      ...(input.title       !== undefined && { title: input.title.trim() }),
      ...(input.description !== undefined && { description: input.description?.trim() || null }),
      ...(input.status      !== undefined && { status: input.status }),
      ...(input.priority    !== undefined && { priority: input.priority }),
      ...(input.tags        !== undefined && { tags: input.tags }),
      ...(input.assignedTo  !== undefined && { assignedTo: input.assignedTo?.trim() || null }),
      ...(input.projectId   !== undefined && { projectId: input.projectId }),
      ...(input.dueDate     !== undefined && { dueDate: input.dueDate ? new Date(input.dueDate) : null }),
    },
  });
}

// ── Delete ────────────────────────────────────────────────────

export async function deleteTask(id: string, userId: string) {
  const existing = await getOwnedTask(id, userId);
  if (!existing) return false;

  await prisma.task.delete({ where: { id } });
  return true;
}
