// ─────────────────────────────────────────────────────────────
//  GET /api/reports/[projectId]?from=ISO&to=ISO&status=todo|inprogress|done
//  Manager-only project report (admin or staff).
//  Returns project, teacher, derived members, filtered tasks, analytics.
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

type Priority = "high" | "medium" | "low";
type TaskStatus = "todo" | "inprogress" | "done";

const VALID_STATUSES: TaskStatus[] = ["todo", "inprogress", "done"];

export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const role = session.user.role;
  if (role !== "admin" && role !== "staff") {
    return NextResponse.json(
      { error: "Forbidden: only admins and teaching staff can view reports" },
      { status: 403 }
    );
  }

  const projectId = params.projectId;
  const url = new URL(req.url);
  const fromRaw   = url.searchParams.get("from");
  const toRaw     = url.searchParams.get("to");
  const statusRaw = url.searchParams.get("status");

  const from = fromRaw ? new Date(fromRaw) : null;
  const to   = toRaw   ? new Date(toRaw)   : null;
  const statusFilter = statusRaw && VALID_STATUSES.includes(statusRaw as TaskStatus)
    ? (statusRaw as TaskStatus)
    : null;

  if ((from && isNaN(from.getTime())) || (to && isNaN(to.getTime()))) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 });
  }

  try {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        tasks: { orderBy: { createdAt: "desc" } },
      },
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    // ── Resolve teacher (teacherId may be a DB cuid or an admin static id) ──
    let teacher: { id: string; name: string | null; email: string; role: string; staffId: string | null } | null = null;
    if (project.teacherId) {
      const t = await prisma.user.findUnique({
        where:  { id: project.teacherId },
        select: { id: true, name: true, email: true, role: true, staffId: true },
      });
      if (t) teacher = t;
    }

    // ── Filter tasks by date range / status ──
    const filteredTasks = project.tasks.filter(t => {
      if (statusFilter && t.status !== statusFilter) return false;
      if (from && t.createdAt < from) return false;
      if (to   && t.createdAt > to)   return false;
      return true;
    });

    // ── Derive "assigned members" from distinct assignees on filtered tasks ──
    const memberMap = new Map<string, { name: string; taskCount: number; completed: number }>();
    for (const t of filteredTasks) {
      const assignee = (t.assignedTo ?? "").trim();
      if (!assignee) continue;
      const entry = memberMap.get(assignee) ?? { name: assignee, taskCount: 0, completed: 0 };
      entry.taskCount += 1;
      if (t.status === "done") entry.completed += 1;
      memberMap.set(assignee, entry);
    }
    const members = Array.from(memberMap.values()).sort((a, b) => b.taskCount - a.taskCount);

    // ── Analytics ──
    const now = new Date();
    const totalTasks     = filteredTasks.length;
    const completedTasks = filteredTasks.filter(t => t.status === "done").length;
    const pendingTasks   = filteredTasks.filter(t => t.status !== "done").length;
    const overdueTasks   = filteredTasks.filter(t =>
      t.status !== "done" && t.dueDate !== null && t.dueDate < now
    ).length;

    const completionRate = totalTasks === 0
      ? 0
      : Math.round((completedTasks / totalTasks) * 100);

    const priorityBreakdown: Record<Priority, number> = { high: 0, medium: 0, low: 0 };
    for (const t of filteredTasks) {
      const p = (t.priority as Priority) ?? "medium";
      if (p === "high" || p === "medium" || p === "low") {
        priorityBreakdown[p] += 1;
      }
    }

    const statusBreakdown: Record<TaskStatus, number> = { todo: 0, inprogress: 0, done: 0 };
    for (const t of filteredTasks) {
      const s = t.status as TaskStatus;
      if (s === "todo" || s === "inprogress" || s === "done") {
        statusBreakdown[s] += 1;
      }
    }

    const performanceLabel: "Excellent" | "Good" | "Needs Attention" =
      completionRate > 80 ? "Excellent"
      : completionRate >= 50 ? "Good"
      : "Needs Attention";

    return NextResponse.json({
      project: {
        id:          project.id,
        name:        project.name,
        description: project.description,
        status:      project.status,
        visibility:  project.visibility,
        progress:    project.progress,
        createdAt:   project.createdAt,
        updatedAt:   project.updatedAt,
        teacherId:   project.teacherId,
      },
      teacher,
      members,
      tasks: filteredTasks.map(t => ({
        id:         t.id,
        title:      t.title,
        status:     t.status,
        priority:   t.priority,
        assignedTo: t.assignedTo,
        dueDate:    t.dueDate,
        createdAt:  t.createdAt,
        tags:       t.tags,
      })),
      analytics: {
        totalTasks,
        completedTasks,
        pendingTasks,
        overdueTasks,
        completionRate,
        priorityBreakdown,
        statusBreakdown,
        performanceLabel,
      },
      filters: {
        from:   from ? from.toISOString() : null,
        to:     to   ? to.toISOString()   : null,
        status: statusFilter,
      },
      generatedAt: new Date().toISOString(),
      generatedBy: { id: session.user.id, email: session.user.email, role },
    });
  } catch (err) {
    console.error("[GET /api/reports/[projectId]]", err);
    return NextResponse.json({ error: "Failed to build report" }, { status: 500 });
  }
}
