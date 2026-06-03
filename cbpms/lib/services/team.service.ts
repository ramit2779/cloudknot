// ─────────────────────────────────────────────────────────────
//  Team Service — pure business logic, no HTTP concerns.
// ─────────────────────────────────────────────────────────────

import { prisma } from "@/lib/db";
import type { CreateTeamInput } from "@/lib/validations/team.schema";

// ── List ──────────────────────────────────────────────────────

export async function listTeams(userId: string) {
  const [created, memberOf, allTeams] = await Promise.all([
    prisma.team.findMany({
      where:   { createdById: userId },
      include: {
        _count:  { select: { members: true } },
        members: { select: { userId: true, userName: true, role: true }, take: 5 },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.teamMember.findMany({
      where: { userId },
      include: {
        team: {
          include: {
            _count:  { select: { members: true } },
            members: { select: { userId: true, userName: true, role: true }, take: 5 },
          },
        },
      },
    }),
    prisma.team.findMany({
      include: {
        _count:  { select: { members: true } },
        members: { select: { userId: true, userName: true, role: true }, take: 5 },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const memberTeams = memberOf.map((m) => m.team);

  // Deduplicate myTeams
  const seen = new Set<string>();
  const myTeams = [...created, ...memberTeams].filter((t) => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });

  return { myTeams, directory: allTeams };
}

// ── Create ────────────────────────────────────────────────────

export async function createTeam(
  creatorId:   string,
  creatorName: string | null | undefined,
  input:       CreateTeamInput
) {
  // Look up display names for the extra members in one query
  const extraIds = input.memberIds.filter((id) => id !== creatorId);

  const userRecords = extraIds.length > 0
    ? await prisma.user.findMany({
        where:  { id: { in: extraIds } },
        select: { id: true, name: true, email: true },
      })
    : [];

  const nameMap = new Map(userRecords.map((u) => [u.id, u.name ?? u.email]));

  // Build member create payload — creator is always "leader"
  const memberData = [
    { userId: creatorId, userName: creatorName ?? creatorId, role: "leader" as const },
    ...extraIds.map((id) => ({
      userId:   id,
      userName: nameMap.get(id) ?? id,
      role:     "member" as const,
    })),
  ];

  // Deduplicate: if creator appears in memberIds too, skip duplicate
  const unique = memberData.filter(
    (m, i, arr) => arr.findIndex((x) => x.userId === m.userId) === i
  );

  const team = await prisma.team.create({
    data: {
      name:        input.name.trim(),
      description: input.description?.trim() ?? null,
      createdById: creatorId,
      members:     { create: unique },
    },
    include: {
      _count:  { select: { members: true } },
      members: { select: { userId: true, userName: true, role: true }, take: 5 },
    },
  });

  return team;
}
