// ─────────────────────────────────────────────────────────────
//  GET /api/stats  →  aggregated dashboard statistics
// ─────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getStats } from "@/lib/services/stats.service";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const stats = await getStats(session.user.id);
    return NextResponse.json(stats);
  } catch (err) {
    console.error("[GET /api/stats]", err);
    return NextResponse.json({
      totalProjects: 0, activeProjects: 0, completedProjects: 0,
      totalTasks: 0, doneTasks: 0, inProgressTasks: 0, todoTasks: 0,
      completionRate: 0, avgProgress: 0, taskCompletionRate: 0,
      monthlyActivity: [], topProjects: [], recentProjects: [],
    }, { status: 200 });
  }
}
