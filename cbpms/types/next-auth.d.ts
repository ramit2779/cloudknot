import "next-auth";
import "next-auth/jwt";

export type UserRole = "student" | "admin" | "staff";

declare module "next-auth" {
  interface User {
    id:      string;
    email:   string;
    name?:   string | null;
    role:    UserRole;
  }

  interface Session {
    user: {
      id:       string;
      email?:   string | null;
      name?:    string | null;
      image?:   string | null;
      role:     UserRole;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id:    string;
    role:  UserRole;
    name?: string | null;
  }
}
