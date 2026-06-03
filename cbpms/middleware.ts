// ─────────────────────────────────────────────────────────────
//  Centralised route protection middleware
//
//  Runs on the Edge before every request to protected routes.
//  No auth check needed in individual layouts or API handlers
//  for route-level protection (API handlers still call
//  getServerSession for per-user data scoping).
// ─────────────────────────────────────────────────────────────

import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware() {
    // Token is valid — let the request through.
    return NextResponse.next();
  },
  {
    callbacks: {
      // Return true if the JWT token exists (user is signed in)
      authorized: ({ token }) => !!token,
    },
  }
);

// ── Matcher: which routes this middleware guards ──────────────
export const config = {
  matcher: [
    // All dashboard pages
    "/dashboard/:path*",
    // All data API routes (not auth endpoints)
    "/api/tasks/:path*",
    "/api/projects/:path*",
    "/api/teams/:path*",
    "/api/stats/:path*",
    "/api/messenger/:path*",
    "/api/admin/:path*",
    "/api/search/:path*",
    "/api/users/:path*",
    "/api/reports/:path*",
  ],
};
