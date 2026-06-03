// ─────────────────────────────────────────────────────────────
//  Project Service
//  Pure business logic — no HTTP, no session, no NextResponse.
// ─────────────────────────────────────────────────────────────

import { prisma } from "@/lib/db";
import type { CreateProjectInput, UpdateProjectInput } from "@/lib/validations/project.schema";

// ── List ──────────────────────────────────────────────────────

export async function listProjects(userId: string, role?: string) {
  if (role === "admin") {
    // Admin sees all projects
    return prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { tasks: true } } },
    });
  }
  if (role === "staff") {
    // Staff sees projects they created OR are assigned to as teacher
    return prisma.project.findMany({
      where:   { OR: [{ createdById: userId }, { teacherId: userId }] },
      orderBy: { updatedAt: "desc" },
      include: { _count: { select: { tasks: true } } },
    });
  }
  // Students see only their own projects
  return prisma.project.findMany({
    where:   { createdById: userId },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { tasks: true } } },
  });
}

// ── Create ────────────────────────────────────────────────────

export async function createProject(userId: string, input: CreateProjectInput) {
  return prisma.project.create({
    data: {
      name:        input.name.trim(),
      description: input.description?.trim() ?? null,
      visibility:  input.visibility ?? "private",
      createdById: userId,
    },
  });
}

// ── Get single (ownership-checked) ───────────────────────────

export async function getOwnedProject(id: string, userId: string) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project || project.createdById !== userId) return null;
  return project;
}

// ── Update ────────────────────────────────────────────────────

export async function updateProject(
  id: string,
  userId: string,
  input: UpdateProjectInput
) {
  const existing = await getOwnedProject(id, userId);
  if (!existing) return null;

  return prisma.project.update({
    where: { id },
    data: {
      ...(input.name        !== undefined && { name: input.name.trim() }),
      ...(input.description !== undefined && { description: input.description?.trim() || null }),
      ...(input.status      !== undefined && { status: input.status }),
      ...(input.visibility  !== undefined && { visibility: input.visibility }),
      ...(input.progress    !== undefined && { progress: Math.min(100, Math.max(0, input.progress)) }),
    },
  });
}

// ── Delete ────────────────────────────────────────────────────

export async function deleteProject(id: string, userId: string) {
  const existing = await getOwnedProject(id, userId);
  if (!existing) return false;

  await prisma.project.delete({ where: { id } });
  return true;
}
