// ─────────────────────────────────────────────────────────────
//  Domain types — mirrors Prisma models exactly so the same
//  shapes work on both the server (service layer) and client
//  (hooks / UI components).
// ─────────────────────────────────────────────────────────────

// ── Enums ────────────────────────────────────────────────────

export type TaskStatus   = "todo" | "inprogress" | "done";
export type TaskPriority = "high" | "medium" | "low";
export type ProjectStatus     = "active" | "in-progress" | "done" | "paused";
export type ProjectVisibility = "public" | "private";
export type TeamMemberRole    = "leader" | "member" | "guide";
export type UserRole          = "admin" | "student" | "staff";

// ── Core models ──────────────────────────────────────────────

export interface Task {
  id:          string;
  title:       string;
  description: string | null;
  status:      TaskStatus;
  priority:    TaskPriority;
  tags:        string;            // comma-separated
  projectId:   string | null;
  assignedTo:  string | null;
  createdById: string;
  dueDate:     string | null;     // ISO string from API
  createdAt:   string;
  updatedAt:   string;
}

export interface Project {
  id:          string;
  name:        string;
  description: string | null;
  status:      ProjectStatus;
  visibility:  ProjectVisibility;
  progress:    number;            // 0–100
  createdById: string;
  createdAt:   string;
  updatedAt:   string;
  _count?:     { tasks: number };
}

export interface Team {
  id:          string;
  name:        string;
  description: string | null;
  createdById: string;
  createdAt:   string;
  updatedAt:   string;
  members?:    TeamMember[];
  _count?:     { members: number };
}

export interface TeamMember {
  id:       string;
  teamId:   string;
  userId:   string;
  userName: string | null;
  role:     TeamMemberRole;
  joinedAt: string;
}

// Public user profile — returned by /api/users, safe to expose
export interface UserProfile {
  id:    string;
  name:  string | null;
  email: string;
}

// ── Stats (returned by /api/stats) ───────────────────────────

export interface MonthlyDataPoint {
  month:   string;
  tasks:   number;
  commits: number;
}

export interface TopProject {
  id:        string;
  name:      string;
  progress:  number;
  updatedAt: string;
}

export interface RecentProject {
  name:      string;
  status:    ProjectStatus;
  progress:  number;
  updatedAt: string;
}

export interface StatsResponse {
  totalProjects:     number;
  activeProjects:    number;
  completedProjects: number;
  totalTasks:        number;
  doneTasks:         number;
  inProgressTasks:   number;
  todoTasks:         number;
  completionRate:    number;
  avgProgress:       number;
  taskCompletionRate: number;
  monthlyActivity:   MonthlyDataPoint[];
  topProjects:       TopProject[];
  recentProjects:    RecentProject[];
}

// ── API response wrappers ─────────────────────────────────────

export interface ApiError {
  error: string;
}

export type ApiResponse<T> = T | ApiError;

// ── Service input types (used by service fns + Zod inference) ─

export interface CreateTaskInput {
  title:       string;
  description?: string;
  priority?:   TaskPriority;
  status?:     TaskStatus;
  tags?:       string;
  assignedTo?: string;
  projectId?:  string;
  dueDate?:    string;
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {}

export interface CreateProjectInput {
  name:         string;
  description?: string;
  visibility?:  ProjectVisibility;
}

export interface UpdateProjectInput extends Partial<CreateProjectInput> {
  status?:   ProjectStatus;
  progress?: number;
}
