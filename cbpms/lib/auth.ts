import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

type UserRole = "admin" | "student" | "staff";

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET must be set and at least 32 characters in production");
    }
    return "dev-secret-min-32-chars-required!!";
  }
  return secret;
}

const ADMIN_PASSWORD = "Admin@123";

const adminUsers: Array<{ id: string; name: string; email: string; role: UserRole }> = [
  { id: "RA2311003010204", name: "Jashanveer Mandhan", email: "jm5794@srmist.edu.in", role: "admin" },
  { id: "RA2311003010215", name: "Darshit Kaushik",   email: "dk0248@srmist.edu.in", role: "admin" },
  { id: "RA2311003010216", name: "Ramit",              email: "rs7887@srmist.edu.in", role: "admin" },
];

export const ADMIN_EMAILS = adminUsers.map(u => u.email.toLowerCase());

export const authOptions: NextAuthOptions = {
  secret: getAuthSecret(),
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages:   { signIn: "/login", error: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email:    { label: "Email",    type: "email"    },
        password: { label: "Password", type: "password" },
        role:     { label: "Role",     type: "text"     },
      },
      async authorize(credentials) {
        const email    = credentials?.email?.trim().toLowerCase() ?? "";
        const password = credentials?.password ?? "";
        const role     = (credentials?.role ?? "student") as UserRole;

        if (!email || !password) {
          throw new Error("Email and password are required");
        }

        // ── Admin: hardcoded credential check (unchanged) ────────
        if (role === "admin") {
          const admin = adminUsers.find(u => u.email.toLowerCase() === email);
          if (!admin) throw new Error("Invalid credentials");
          if (password !== ADMIN_PASSWORD) throw new Error("Invalid credentials");
          return { id: admin.id, email: admin.email, name: admin.name, role: "admin" as const };
        }

        // ── Student / Staff: DB-backed login, no auto-register ───
        if (role !== "student" && role !== "staff") {
          throw new Error("Invalid role");
        }

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) {
          throw new Error("User not registered. Please sign up first.");
        }
        if (user.role !== role) {
          throw new Error(`This account is registered as ${user.role}. Please use the correct tab.`);
        }
        if (!user.password) {
          throw new Error("Account has no password set. Please register again.");
        }

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) {
          throw new Error("Invalid credentials");
        }

        return {
          id:    user.id,
          email: user.email,
          name:  user.name ?? null,
          role:  user.role as UserRole,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as { id?: string; role?: UserRole; name?: string | null };
        if (u.id)   token.id   = u.id;
        if (u.role) token.role = u.role;
        if (u.name !== undefined) token.name = u.name;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const t = token as { id?: string; role?: UserRole };
        session.user.id   = t.id   ?? token.sub ?? "";
        session.user.role = t.role ?? "student";
      }
      return session;
    },
  },
  debug: process.env.NODE_ENV === "development",
};
