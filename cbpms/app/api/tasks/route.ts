// ─────────────────────────────────────────────────────────────
//  POST /api/tasks   →  create task
//  GET  /api/tasks   →  list tasks for the authed user
//
//  This handler has ONE responsibility: HTTP plumbing.
//  Auth  →  Validate input (Zod)  →  Call service  →  Return JSON
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CreateTaskSchema } from "@/lib/validations/task.schema";
import { listTasks, createTask } from "@/lib/services/task.service";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const tasks = await listTasks(session.user.id);
    return NextResponse.json(Array.isArray(tasks) ? tasks : []);
  } catch (err) {
    console.error("[GET /api/tasks]", err);
    return NextResponse.json([], { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = CreateTaskSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const task = await createTask(session.user.id, result.data);
    return NextResponse.json(task, { status: 201 });
  } catch (err) {
    console.error("[POST /api/tasks]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
