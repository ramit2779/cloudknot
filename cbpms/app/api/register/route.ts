// ─────────────────────────────────────────────────────────────
//  POST /api/register  →  create a student or staff account.
//  Admin accounts are hardcoded in lib/auth.ts and cannot self-register.
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { ADMIN_EMAILS } from "@/lib/auth";

const SRM_DOMAIN = "@srmist.edu.in";

const baseSchema = z.object({
  name:     z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email:    z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email")
    .refine(v => v.endsWith(SRM_DOMAIN), { message: `Email must end with ${SRM_DOMAIN}` }),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  role:     z.enum(["student", "staff"], { errorMap: () => ({ message: "Role must be student or staff" }) }),
  regNo:    z.string().trim().optional().nullable(),
  staffId:  z.string().trim().optional().nullable(),
});

const schema = baseSchema
  .refine(d => d.role !== "student" || !!d.regNo,  { message: "Registration number is required", path: ["regNo"] })
  .refine(d => d.role !== "staff"   || !!d.staffId, { message: "Staff ID is required",            path: ["staffId"] });

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: issue?.message ?? "Invalid input", field: issue?.path.join(".") ?? null },
      { status: 400 }
    );
  }

  const { name, email, password, role, regNo, staffId } = parsed.data;

  if (ADMIN_EMAILS.includes(email)) {
    return NextResponse.json(
      { error: "This email is reserved for administrators and cannot be used to register", field: "email" },
      { status: 400 }
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email is already registered", field: "email" }, { status: 409 });
  }

  if (role === "student" && regNo) {
    const dupReg = await prisma.user.findFirst({ where: { regNo } });
    if (dupReg) {
      return NextResponse.json({ error: "Registration number is already in use", field: "regNo" }, { status: 409 });
    }
  }

  if (role === "staff" && staffId) {
    const dupStaff = await prisma.user.findFirst({ where: { staffId } });
    if (dupStaff) {
      return NextResponse.json({ error: "Staff ID is already in use", field: "staffId" }, { status: 409 });
    }
  }

  const hashed = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashed,
        role,
        regNo:   role === "student" ? regNo   ?? null : null,
        staffId: role === "staff"   ? staffId ?? null : null,
      },
      select: { id: true, email: true, name: true, role: true },
    });

    return NextResponse.json(
      { ok: true, message: "Account created. You can now sign in.", user },
      { status: 201 }
    );
  } catch (err) {
    console.error("[POST /api/register]", err);
    return NextResponse.json({ error: "Failed to create account" }, { status: 500 });
  }
}
