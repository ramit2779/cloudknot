// ─────────────────────────────────────────────────────────────
//  GET /api/search?q=  →  global search
//  Searches users (name/email/regNo/staffId), projects (name),
//  and tasks (title) within the caller's access scope.
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q    = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const role = session.user.role;
  const uid  = session.user.id;

  if (!q || q.length < 1) {
    return NextResponse.json({ users: [], projects: [], tasks: [] });
  }

  try {
    // ── Users: search by name / email / regNo / staffId ──────
    const userWhere = {
      OR: [
        { name:    { contains: q } },
        { email:   { contains: q } },
        { regNo:   { contains: q } },
        { staffId: { contains: q } },
      ],
    };

    // ── Project scope ─────────────────────────────────────────
    const projectWhere =
      role === "admin"
        ? { name: { contains: q } }
        : role === "staff"
        ? { AND: [{ name: { contains: q } }, { OR: [{ createdById: uid }, { teacherId: uid }] }] }
        : { AND: [{ name: { contains: q } }, { createdById: uid }] };

    // ── Task scope ────────────────────────────────────────────
    const taskWhere =
      role === "admin"
        ? { title: { contains: q } }
        : { AND: [{ title: { contains: q } }, { createdById: uid }] };

    const [users, projects, tasks] = await Promise.all([
      prisma.user.findMany({
        where:   userWhere,
        select:  { id: true, name: true, email: true, role: true, regNo: true, staffId: true },
        take:    20,
        orderBy: { name: "asc" },
      }),
      prisma.project.findMany({
        where:   projectWhere,
        select:  { id: true, name: true, status: true, progress: true, visibility: true, createdById: true },
        take:    10,
        orderBy: { updatedAt: "desc" },
      }),
      prisma.task.findMany({
        where:   taskWhere,
        select:  { id: true, title: true, status: true, priority: true, projectId: true },
        take:    10,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    return NextResponse.json({ users, projects, tasks });
  } catch (err) {
    console.error("[GET /api/search]", err);
    return NextResponse.json({ users: [], projects: [], tasks: [] });
  }
}
