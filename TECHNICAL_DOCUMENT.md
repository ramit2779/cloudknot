# CloudKnot — Technical Document
### Cloud-Based Project Management System (CBPMS)

**Version:** 0.1.0  
**Institution:** SRMIST  
**Date:** April 2026  
**Authors:** Jashanveer Mandhan, Darshit Kaushik, Ramit  

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [System Architecture](#3-system-architecture)
4. [Folder Structure](#4-folder-structure)
5. [Database Schema](#5-database-schema)
6. [Authentication System](#6-authentication-system)
7. [API Reference](#7-api-reference)
8. [Security](#8-security)
9. [Modules & Features](#9-modules--features)
10. [Environment Variables](#10-environment-variables)
11. [Setup & Running Locally](#11-setup--running-locally)

---

## 1. Project Overview

**CloudKnot** is a cloud-based project management system built for the SRMIST academic environment. It enables students, teaching staff, and administrators to collaborate on projects, manage tasks, communicate via encrypted messaging, and monitor progress through analytics dashboards.

### Target Users

| Role | Description | Auth Method |
|------|-------------|-------------|
| **Admin** | Project supervisors / system administrators | Email + password (hardcoded) |
| **Student** | Project contributors | SRMIST email + registration number (auto-register) |
| **Staff** | Teaching faculty / guides | SRMIST email + staff ID (auto-register) |

### Core Capabilities

- Multi-role authentication with JWT sessions
- Project creation, tracking, and progress management
- Task assignment with priorities, tags, and due dates
- Team formation with role-based membership (leader/member/guide)
- Encrypted real-time messenger (direct, team, community channels)
- Analytics dashboard with charts and statistics
- Admin panel for user and system management

---

## 2. Tech Stack

### Runtime & Framework

| Technology | Version | Purpose |
|------------|---------|---------|
| **Next.js** | 14.2.35 | Full-stack React framework (App Router) |
| **React** | 18.x | UI rendering (Server + Client Components) |
| **TypeScript** | 5.x | Type safety across the codebase |
| **Node.js** | 20.x | Server runtime |

### Frontend

| Technology | Version | Purpose |
|------------|---------|---------|
| **Tailwind CSS** | 3.4.1 | Utility-first CSS, dark theme |
| **Framer Motion** | 12.x | Page transitions and animations |
| **Recharts** | 3.8.1 | Analytics charts (bar, line, pie, area) |
| **Lucide React** | 0.564.0 | Icon library |
| **shadcn/ui** | — | Headless base component system (new-york style) |
| **clsx + tailwind-merge + cva** | — | Dynamic class composition |

### Backend & Data

| Technology | Version | Purpose |
|------------|---------|---------|
| **Prisma ORM** | 5.22.0 | Database access and migrations |
| **SQLite** | — | Development database (`prisma/dev.db`) |
| **PostgreSQL / MySQL** | — | Production database (configurable via `DATABASE_URL`) |
| **NextAuth.js** | 4.24.13 | Authentication, JWT sessions |
| **bcryptjs** | 3.0.3 | Password hashing |
| **Zod** | 4.3.6 | Input validation |
| **Node.js `crypto`** | built-in | AES-256-GCM encryption for messages |

### Tooling

| Tool | Purpose |
|------|---------|
| ESLint + eslint-config-next | Linting |
| PostCSS | CSS processing |
| Prisma CLI | Schema migrations, DB seeding |
| `npm run postinstall` | Auto-generates Prisma client on install |

---

## 3. System Architecture

### High-Level Layers

```
┌──────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                          │
│         Next.js App Router — React Server Components         │
│  ┌──────────┬───────────────┬──────────┬──────────────────┐  │
│  │  (auth)  │  (dashboard)  │(marketing│    /api/...      │  │
│  │  /login  │  /dashboard/* │  /home   │   API Routes     │  │
│  └──────────┴───────────────┴──────────┴──────────────────┘  │
├──────────────────────────────────────────────────────────────┤
│                  EDGE MIDDLEWARE LAYER                       │
│   NextAuth withAuth() — JWT token validation on every        │
│   request to /dashboard/* and /api/* (except /api/auth)      │
├──────────────────────────────────────────────────────────────┤
│                      API LAYER                               │
│   Next.js Route Handlers (App Router)                        │
│   ├── /api/auth/[...nextauth]   Authentication               │
│   ├── /api/projects/[id]        Project CRUD                 │
│   ├── /api/tasks/[id]           Task CRUD                    │
│   ├── /api/teams                Team management              │
│   ├── /api/users                User lookup                  │
│   ├── /api/messenger            Encrypted messaging          │
│   ├── /api/stats                Dashboard statistics         │
│   ├── /api/search               Global search                │
│   └── /api/admin/*              Admin-only operations        │
├──────────────────────────────────────────────────────────────┤
│                 BUSINESS LOGIC LAYER                         │
│   lib/auth.ts      — Role resolution, session callbacks      │
│   lib/crypto.ts    — AES-256-GCM encrypt/decrypt             │
│   lib/db.ts        — Prisma client singleton                 │
│   lib/services/*   — Service layer (project.service.ts, …)   │
├──────────────────────────────────────────────────────────────┤
│                    DATABASE LAYER                            │
│   Prisma ORM → SQLite (dev) / PostgreSQL (prod)              │
│   Models: User, Team, TeamMember, Project, Task, Message     │
└──────────────────────────────────────────────────────────────┘
```

### Authentication Flow

```
User submits login form
        │
        ▼
NextAuth CredentialsProvider
        │
        ├── Role = admin  → Email match in hardcoded list + password check
        │                   No DB write
        │
        ├── Role = student → @srmist.edu.in domain check
        │                    prisma.user.upsert (auto-register)
        │
        └── Role = staff  → @srmist.edu.in domain check
                            prisma.user.upsert (auto-register)
                                    │
                                    ▼
                             JWT token issued
                             (id, email, name, role)
                                    │
                                    ▼
                         Session cookie set (30 days)
                                    │
                                    ▼
                         Redirect → /dashboard
```

### Request Flow (Protected Route)

```
Browser Request → Next.js Edge Middleware
                       │
                  Token valid? ──No──► Redirect /login
                       │
                      Yes
                       │
                       ▼
              Route Handler / Page
                       │
                  getServerSession()
                       │
                  Prisma Query → DB
                       │
                  JSON Response / Rendered Page
```

### Messenger Encryption Flow

```
Client sends message text
        │
        ▼
POST /api/messenger
        │
        ▼
encryptJson(payload) — AES-256-GCM
  ├── Random 12-byte IV per message
  ├── 32-byte key from MESSENGER_ENC_KEY env
  └── Returns { v, iv, tag, data } (all base64)
        │
        ▼
Stored in Message.body (JSON string) in DB
        │
        ▼
GET /api/messenger → decryptJson() → plaintext returned to client
```

---

## 4. Folder Structure

```
cbpms/
├── app/                              Next.js App Router root
│   ├── (auth)/                       Route group — unauthenticated
│   │   ├── layout.tsx                Auth layout (gradient background)
│   │   └── login/page.tsx            Multi-role login with tabs
│   ├── (dashboard)/                  Route group — JWT-protected
│   │   ├── layout.tsx                Dashboard shell (sidebar + nav)
│   │   └── dashboard/
│   │       ├── page.tsx              Main overview dashboard
│   │       ├── analytics/page.tsx    Charts & metrics
│   │       ├── messenger/page.tsx    Encrypted channel messaging
│   │       ├── projects/page.tsx     Project listing & management
│   │       ├── tasks/page.tsx        Task management board
│   │       ├── teams/page.tsx        Team directory
│   │       ├── settings/page.tsx     User settings
│   │       ├── admin/                Admin-only pages
│   │       └── search/               Global search results
│   ├── (marketing)/
│   │   ├── layout.tsx
│   │   └── home/page.tsx             Public landing page
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   ├── projects/
│   │   │   ├── route.ts              GET (list), POST (create)
│   │   │   └── [id]/route.ts         GET, PATCH, DELETE
│   │   ├── tasks/
│   │   │   ├── route.ts              GET (list), POST (create)
│   │   │   └── [id]/route.ts         GET, PATCH, DELETE
│   │   ├── teams/route.ts            GET, POST
│   │   ├── users/route.ts            GET (search/list)
│   │   ├── messenger/route.ts        GET (fetch msgs), POST (send)
│   │   ├── stats/route.ts            GET (dashboard stats)
│   │   ├── search/route.ts           GET (global search)
│   │   └── admin/
│   │       ├── users/route.ts        Admin user list
│   │       ├── users/[id]/route.ts   Admin user detail/edit
│   │       └── stats/route.ts        Admin statistics
│   ├── globals.css
│   ├── layout.tsx                    Root layout (SessionProvider)
│   └── page.tsx                      Root redirect → /login
│
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx               Left navigation (7 routes)
│   │   ├── DashboardNav.tsx          Top bar (search, notifications, avatar)
│   │   └── Header.tsx                Marketing header
│   ├── providers/
│   │   └── SessionProvider.tsx       NextAuth context wrapper
│   └── ui/
│       ├── toast.tsx                 Toast notifications
│       └── notification-dropdown.tsx
│
├── config/
│   └── site.ts                       Route constants, site metadata
│
├── lib/
│   ├── auth.ts                       NextAuth options, role logic
│   ├── crypto.ts                     AES-256-GCM encrypt/decrypt
│   ├── db.ts                         Prisma client singleton
│   ├── utils.ts                      cn() class merger
│   └── services/
│       └── project.service.ts        Project business logic
│
├── prisma/
│   ├── schema.prisma                 DB schema (models)
│   ├── seed.js                       Seed script
│   └── dev.db                        SQLite database file
│
├── types/
│   ├── index.ts                      Shared TypeScript types
│   └── next-auth.d.ts                NextAuth type augmentation
│
├── middleware.ts                     Edge route guard (withAuth)
├── tailwind.config.ts                Tailwind theme configuration
├── tsconfig.json                     TypeScript compiler options
├── next.config.mjs                   Next.js configuration
├── components.json                   shadcn/ui configuration
├── .env                              Environment variables (local)
└── .env.example                      Environment variable template
```

---

## 5. Database Schema

Database: **SQLite** (development) | **PostgreSQL/MySQL** (production)  
ORM: **Prisma 5.x**

### User

```prisma
model User {
  id        String   @id @default(cuid())
  username  String?
  name      String?
  email     String   @unique
  password  String   @default("")     // bcrypt hash (admin only); empty for student/staff
  role      String   @default("student")  // "student" | "staff" | "admin"
  regNo     String?  // RA-format registration number (students)
  staffId   String?  // ST-format staff ID (teaching staff)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### Team & TeamMember

```prisma
model Team {
  id          String       @id @default(cuid())
  name        String
  description String?
  createdById String       // session user ID (no FK — JWT users)
  members     TeamMember[]
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
}

model TeamMember {
  id       String   @id @default(cuid())
  teamId   String
  userId   String
  userName String?  // denormalized display name
  role     String   @default("member")  // "leader" | "member" | "guide"
  team     Team     @relation(fields: [teamId], references: [id], onDelete: Cascade)
  joinedAt DateTime @default(now())
  @@unique([teamId, userId])
}
```

### Project

```prisma
model Project {
  id          String   @id @default(cuid())
  name        String
  description String?
  status      String   @default("active")   // "active" | "in-progress" | "done" | "paused"
  visibility  String   @default("private")  // "public" | "private"
  progress    Int      @default(0)           // 0–100
  createdById String
  teacherId   String?  // assigned staff ID
  tasks       Task[]
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
}
```

### Task

```prisma
model Task {
  id          String    @id @default(cuid())
  title       String
  description String?
  status      String    @default("todo")    // "todo" | "inprogress" | "done"
  priority    String    @default("medium")  // "high" | "medium" | "low"
  tags        String    @default("")        // comma-separated
  projectId   String?
  project     Project?  @relation(fields: [projectId], references: [id], onDelete: SetNull)
  assignedTo  String?   // display name (free-text, no FK)
  createdById String
  dueDate     DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
}
```

### Message

```prisma
model Message {
  id          String   @id @default(cuid())
  channelId   String
  channelType String   // "direct" | "team" | "community"
  fromId      String
  fromEmail   String
  body        String   // JSON-serialized EncryptedPayload (AES-256-GCM)
  memberIds   String   @default("[]")  // JSON array of user IDs; "*" = all
  createdAt   DateTime @default(now())
  @@index([channelId])
}
```

---

## 6. Authentication System

File: `lib/auth.ts`

### Strategy
- **Provider:** NextAuth.js Credentials Provider
- **Session:** JWT (stateless), max age 30 days
- **Login page:** `/login`
- **Error page:** `/login`

### Role Logic

| Role | Domain Required | Auth Mechanism | DB Write |
|------|----------------|----------------|----------|
| `admin` | Hardcoded email list | Password comparison (plaintext in dev) | No |
| `student` | `@srmist.edu.in` | Email + registration number | Yes (upsert) |
| `staff` | `@srmist.edu.in` | Email + staff ID | Yes (upsert) |

### Admin Users (Hardcoded)

| Name | Email | Registration No |
|------|-------|----------------|
| Jashanveer Mandhan | jm5794@srmist.edu.in | RA2311003010204 |
| Darshit Kaushik | dk0248@srmist.edu.in | RA2311003010215 |
| Ramit | rs7887@srmist.edu.in | RA2311003010216 |

### JWT Token Payload

```typescript
{
  id:   string,  // user ID (DB cuid or registration number for admin)
  role: "admin" | "student" | "staff",
  name: string | null,
  email: string,
  sub:  string   // NextAuth default
}
```

### Middleware Guard (`middleware.ts`)

Runs on the **Next.js Edge** before every request. Uses `withAuth()` to check JWT presence.

**Protected routes:**
- `/dashboard/:path*`
- `/api/tasks/:path*`
- `/api/projects/:path*`
- `/api/teams/:path*`
- `/api/stats/:path*`
- `/api/messenger/:path*`
- `/api/admin/:path*`
- `/api/search/:path*`
- `/api/users/:path*`

---

## 7. API Reference

All endpoints require a valid JWT session cookie (set automatically by NextAuth) except `/api/auth/*`.

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/callback/credentials` | Sign in via NextAuth |
| GET/POST | `/api/auth/[...nextauth]` | NextAuth handler |

### Projects

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/projects` | List projects | Any role |
| POST | `/api/projects` | Create project | Any role |
| GET | `/api/projects/:id` | Get project detail | Any role |
| PATCH | `/api/projects/:id` | Update project | Creator / Admin |
| DELETE | `/api/projects/:id` | Delete project | Creator / Admin |

### Tasks

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/tasks` | List tasks | Any role |
| POST | `/api/tasks` | Create task | Any role |
| GET | `/api/tasks/:id` | Get task detail | Any role |
| PATCH | `/api/tasks/:id` | Update task | Creator / Admin |
| DELETE | `/api/tasks/:id` | Delete task | Creator / Admin |

### Teams

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/teams` | List teams | Any role |
| POST | `/api/teams` | Create team | Any role |

### Users

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/users` | Search / list users | Any role |

### Messenger

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/messenger?channelId=&channelType=` | Fetch messages (decrypted) | Channel member |
| POST | `/api/messenger` | Send message (auto-encrypted) | Channel member |

**Channel types:** `direct` | `team` | `community`  
**Storage:** Persisted in SQLite `Message` table; max 200 messages per channel enforced at query level.

### Stats

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/stats` | Dashboard summary stats | Any role |

### Search

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/search?q=` | Global search across projects/tasks/users | Any role |

### Admin

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/admin/users` | List all users | Admin only |
| GET/PATCH/DELETE | `/api/admin/users/:id` | Manage individual user | Admin only |
| GET | `/api/admin/stats` | System-wide statistics | Admin only |

---

## 8. Security

### Encryption — Messenger

- **Algorithm:** AES-256-GCM (authenticated encryption)
- **Key:** 32-byte key from `MESSENGER_ENC_KEY` env variable (base64-encoded)
- **IV:** Randomly generated 12 bytes per message (never reused)
- **Auth tag:** 16-byte GCM authentication tag (prevents tampering)
- **Storage:** Ciphertext stored as JSON (`{ v, iv, tag, data }`) in `Message.body`
- **Decryption:** Only happens server-side in the API handler; plaintext never persisted

```typescript
type EncryptedPayload = {
  v:    1;       // schema version
  iv:   string;  // base64 — 12 bytes
  tag:  string;  // base64 — 16 bytes (GCM auth tag)
  data: string;  // base64 — ciphertext
};
```

### Password Hashing

- **Library:** bcryptjs
- Admin passwords are compared against the hardcoded constant in `lib/auth.ts`
- Student/Staff users have an empty `password` field (auth is identifier-based, not password-based)

### Route Protection

- Edge middleware (`middleware.ts`) blocks all `/dashboard/*` and `/api/*` routes without a valid JWT
- Per-request `getServerSession()` calls inside handlers enforce per-user data scoping
- Admin endpoints additionally verify `session.user.role === "admin"` before proceeding

### Input Validation

- **Zod** is used for validating API request bodies before DB writes

### HTTPS & Secrets

- `AUTH_SECRET` must be at minimum 32 characters; enforced in production with a thrown error
- `MESSENGER_ENC_KEY` must be exactly 32 bytes when base64-decoded
- Dev fallbacks are provided for both to ease local setup

---

## 9. Modules & Features

### Dashboard (Overview)

File: `app/(dashboard)/dashboard/page.tsx`

- Activity chart (weekly task/project activity)
- Project goals progress bars
- Task distribution (pie/donut chart by status)
- Team capacity indicators
- Quick stats: total projects, tasks, team members, messages

### Projects

File: `app/(dashboard)/dashboard/projects/page.tsx`  
API: `/api/projects`, `/api/projects/[id]`

- Create, list, edit, and delete projects
- Filter by status: `active | in-progress | done | paused`
- Filter by visibility: `public | private`
- Progress percentage (0–100)
- Assign a teaching staff guide (`teacherId`)

### Tasks

File: `app/(dashboard)/dashboard/tasks/page.tsx`  
API: `/api/tasks`, `/api/tasks/[id]`

- Kanban-style task board by status (`todo | inprogress | done`)
- Priority levels: `high | medium | low`
- Comma-separated tags
- Due dates
- Assign to a user by display name
- Link task to a project

### Teams

File: `app/(dashboard)/dashboard/teams/page.tsx`  
API: `/api/teams`

- Create teams with name and description
- Add members with roles: `leader | member | guide`
- Cascade delete removes all `TeamMember` records when a team is deleted

### Messenger

File: `app/(dashboard)/dashboard/messenger/page.tsx`  
API: `/api/messenger`

- Three channel types: **Direct** (1-to-1), **Team** (team-scoped), **Community** (broadcast)
- All messages encrypted at rest with AES-256-GCM
- `memberIds` field controls who can read a channel (`"*"` = everyone)
- Maximum 200 messages returned per channel

### Analytics

File: `app/(dashboard)/dashboard/analytics/page.tsx`  
API: `/api/stats`

- Bar charts, line charts, area charts (Recharts)
- Tracks project completion rates, task velocity, team activity

### Settings

File: `app/(dashboard)/dashboard/settings/page.tsx`

- User profile update (name, display preferences)

### Admin Panel

Files: `app/(dashboard)/dashboard/admin/*`  
APIs: `/api/admin/*`

- View and manage all users
- System-wide statistics
- Accessible only to `role === "admin"`

### Search

File: `app/(dashboard)/dashboard/search/*`  
API: `/api/search`

- Global search across projects, tasks, and users

---

## 10. Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | DB connection string. Dev: `file:./dev.db` |
| `AUTH_SECRET` | Yes | NextAuth JWT signing secret (min 32 chars) |
| `NEXTAUTH_URL` | Prod only | Full URL of the deployed app (e.g. `https://yourapp.com`) |
| `MESSENGER_ENC_KEY` | Recommended | Base64-encoded 32-byte AES key for message encryption. Falls back to a hardcoded dev key if absent. |

### Generating a secure `MESSENGER_ENC_KEY`

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Generating a secure `AUTH_SECRET`

```bash
openssl rand -base64 32
```

---

## 11. Setup & Running Locally

### Prerequisites

- Node.js 20+
- npm 9+

### Install & Bootstrap

```bash
# 1. Install dependencies (also runs prisma generate via postinstall)
cd cbpms
npm install

# 2. Create your environment file
cp .env.example .env
# Edit .env — set DATABASE_URL, AUTH_SECRET, etc.

# 3. Push schema to SQLite and optionally seed
npx prisma db push
npx prisma db seed        # optional — loads sample data

# 4. Start development server
npm run dev
```

App runs at `http://localhost:3000`

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Next.js in development mode (hot reload) |
| `npm run build` | Build optimized production bundle |
| `npm run start` | Start production server (after build) |
| `npm run lint` | Run ESLint across the codebase |
| `npx prisma studio` | Open visual DB editor at `localhost:5555` |
| `npx prisma db push` | Sync schema to database without migrations |
| `npx prisma migrate dev` | Create and apply a new migration |
| `npx prisma db seed` | Run seed script |

### Production Checklist

- [ ] Set `DATABASE_URL` to a PostgreSQL/MySQL connection string
- [ ] Set `AUTH_SECRET` to a cryptographically random 32+ char secret
- [ ] Set `NEXTAUTH_URL` to the deployed app URL
- [ ] Set `MESSENGER_ENC_KEY` to a freshly generated 32-byte base64 key
- [ ] Change the hardcoded `ADMIN_PASSWORD` in `lib/auth.ts` or migrate to DB-stored hashed passwords
- [ ] Run `npx prisma migrate deploy` (not `db push`) for production schema updates

---

*This document was generated from source — last verified against codebase at v0.1.0, April 2026.*
