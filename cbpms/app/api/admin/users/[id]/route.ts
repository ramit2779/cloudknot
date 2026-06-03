// ─────────────────────────────────────────────────────────────
//  PATCH  /api/admin/users/[id]  →  update user (role/name)
//  DELETE /api/admin/users/[id]  →  delete user
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const HARDCODED_ADMIN_IDS = ["RA2311003010204", "RA2311003010215", "RA2311003010216"];

function isAdmin(session: Awaited<ReturnType<typeof getServerSession>>) {
  return session?.user?.role === "admin";
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json() as {
      name?: string; role?: string; regNo?: string; staffId?: string;
    };

    const user = await prisma.user.findUnique({ where: { id: params.id } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    // Prevent demoting hardcoded admins
    if (HARDCODED_ADMIN_IDS.includes(params.id) && body.role && body.role !== "admin") {
      return NextResponse.json({ error: "Cannot change role of a system admin" }, { status: 403 });
    }

    const updated = await prisma.user.update({
      where: { id: params.id },
      data: {
        ...(body.name    !== undefined && { name:    body.name.trim()    }),
        ...(body.role    !== undefined && { role:    body.role           }),
        ...(body.regNo   !== undefined && { regNo:   body.regNo.trim()   || null }),
        ...(body.staffId !== undefined && { staffId: body.staffId.trim() || null }),
      },
      select: { id: true, name: true, email: true, role: true, regNo: true, staffId: true, createdAt: true },
    });

    return NextResponse.json(updated);
  } catch (err) {
    console.error("[PATCH /api/admin/users/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!isAdmin(session)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (HARDCODED_ADMIN_IDS.includes(params.id)) {
    return NextResponse.json({ error: "Cannot delete a system admin" }, { status: 403 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: params.id } });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    await prisma.user.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/admin/users/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
