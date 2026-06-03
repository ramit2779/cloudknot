// ─────────────────────────────────────────────────────────────
//  GET  /api/teams  →  list teams (mine + directory)
//  POST /api/teams  →  create team with optional members
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { CreateTeamSchema } from "@/lib/validations/team.schema";
import { listTeams, createTeam } from "@/lib/services/team.service";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await listTeams(session.user.id);
    return NextResponse.json({ myTeams: data.myTeams ?? [], directory: data.directory ?? [] });
  } catch (err) {
    console.error("[GET /api/teams]", err);
    return NextResponse.json({ myTeams: [], directory: [] }, { status: 200 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const result = CreateTeamSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const creatorName = session.user.name ?? session.user.email ?? session.user.id;
    const team = await createTeam(session.user.id, creatorName, result.data);
    return NextResponse.json(team, { status: 201 });
  } catch (err) {
    console.error("[POST /api/teams]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
