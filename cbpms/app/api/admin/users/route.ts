// ─────────────────────────────────────────────────────────────
//  GET  /api/admin/users?q=&role=&page=&limit=  →  list users
//  POST /api/admin/users                         →  create user
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

function isAdmin(session: Awaited<ReturnType<typeof getServerSession>>) {
  return session?.user?.role === "admin";
}

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q     = searchParams.get("q")?.trim() ?? "";
  const role  = searchParams.get("role") ?? "";
  const page  = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") ?? "50", 10)));
  const skip  = (page - 1) * limit;

  try {
    const where = {
      AND: [
        role ? { role } : {},
        q
          ? {
              OR: [
                { name:    { contains: q } },
                { email:   { contains: q } },
                { regNo:   { contains: q } },
                { staffId: { contains: q } },
              ],
            }
          : {},
      ],
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, role: true, regNo: true, staffId: true, createdAt: true },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    return NextResponse.json({ users, total, page, limit });
  } catch (err) {
    console.error("[GET /api/admin/users]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json() as {
      name?: string; email?: string; role?: string;
      regNo?: string; staffId?: string;
    };

    if (!body.email || !body.role) {
      return NextResponse.json({ error: "email and role are required" }, { status: 400 });
    }
    if (!["student", "staff"].includes(body.role)) {
      return NextResponse.json({ error: "role must be student or staff" }, { status: 400 });
    }
    if (!body.email.endsWith("@srmist.edu.in")) {
      return NextResponse.json({ error: "Must be an @srmist.edu.in email" }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 409 });
    }

    const user = await prisma.user.create({
      data: {
        email:    body.email.trim().toLowerCase(),
        name:     body.name?.trim() || body.email.split("@")[0],
        role:     body.role,
        regNo:    body.role === "student" ? (body.regNo?.trim() || null) : null,
        staffId:  body.role === "staff"   ? (body.staffId?.trim() || null) : null,
        password: "",
      },
      select: { id: true, name: true, email: true, role: true, regNo: true, staffId: true, createdAt: true },
    });

    return NextResponse.json(user, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/users]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
