// ─────────────────────────────────────────────────────────────
//  GET /api/admin/stats  →  global stats for admin dashboard
// ─────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const [
      totalUsers, adminCount, staffCount, studentCount,
      totalProjects, totalTasks, doneProjects, activeTasks,
      recentUsers, recentProjects,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: "admin"   } }),
      prisma.user.count({ where: { role: "staff"   } }),
      prisma.user.count({ where: { role: "student" } }),
      prisma.project.count(),
      prisma.task.count(),
      prisma.project.count({ where: { status: "done" } }),
      prisma.task.count({ where: { status: { not: "done" } } }),
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: { id: true, name: true, email: true, role: true, regNo: true, staffId: true, createdAt: true },
      }),
      prisma.project.findMany({
        orderBy: { createdAt: "desc" },
        take: 8,
        select: { id: true, name: true, status: true, progress: true, createdById: true, createdAt: true },
      }),
    ]);

    return NextResponse.json({
      totalUsers, adminCount, staffCount, studentCount,
      totalProjects, totalTasks, doneProjects, activeTasks,
      recentUsers, recentProjects,
    });
  } catch (err) {
    console.error("[GET /api/admin/stats]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
