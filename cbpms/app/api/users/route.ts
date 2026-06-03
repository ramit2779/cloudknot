// ─────────────────────────────────────────────────────────────
//  GET /api/users?q=riya   (also accepts ?search= alias)
//  Returns public profiles only: id, name, email.
//  SQLite LIKE is case-insensitive for ASCII — no mode needed.
// ─────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  // Accept both ?q= and ?search= so either naming works
  const q = (searchParams.get("q") ?? searchParams.get("search") ?? "").trim();

  try {
    const users = await prisma.user.findMany({
      select:  { id: true, name: true, email: true },
      where:   q
        ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] }
        : undefined,
      orderBy: { name: "asc" },
      take:    50,
    });

    return NextResponse.json(Array.isArray(users) ? users : []);
  } catch (err) {
    console.error("[GET /api/users]", err);
    return NextResponse.json([], { status: 200 });
  }
}
