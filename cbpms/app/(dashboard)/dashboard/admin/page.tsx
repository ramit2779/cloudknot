"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Users, FolderKanban, CheckSquare, ShieldCheck,
  GraduationCap, BookOpen, Activity,
} from "lucide-react";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };

interface AdminStats {
  totalUsers: number; adminCount: number; staffCount: number; studentCount: number;
  totalProjects: number; totalTasks: number; doneProjects: number; activeTasks: number;
  recentUsers:    { id: string; name: string | null; email: string; role: string; regNo: string | null; staffId: string | null; createdAt: string }[];
  recentProjects: { id: string; name: string; status: string; progress: number; createdById: string; createdAt: string }[];
}

const ROLE_CFG: Record<string, { label: string; color: string; bg: string }> = {
  admin:   { label: "Admin",   color: "#003A8F", bg: "#E6F0FF" },
  staff:   { label: "Staff",   color: "#0056D2", bg: "#DBEAFE" },
  student: { label: "Student", color: "#059669", bg: "#D1FAE5" },
};

const STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  active:        { label: "Active",      color: "#003A8F", bg: "#E6F0FF" },
  "in-progress": { label: "In Progress", color: "#0056D2", bg: "#DBEAFE" },
  done:          { label: "Done",        color: "#059669", bg: "#D1FAE5" },
  paused:        { label: "Paused",      color: "#D97706", bg: "#FEF3C7" },
};

function timeAgo(dateStr: string) {
  const d = Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
  if (d < 1) return "today";
  if (d === 1) return "yesterday";
  if (d < 30) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function Skel({ w = "w-16", h = "h-8" }: { w?: string; h?: string }) {
  return <div className={`${h} ${w} animate-pulse rounded-lg bg-[#E5E7EB]`} />;
}

export default function AdminOverviewPage() {
  const router = useRouter();
  const [stats,   setStats]   = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/stats");
      if (res.ok) setStats(await res.json() as AdminStats);
    } catch (err) { console.error("[admin/stats]", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);
  const s = stats;

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">

      {/* Header */}
      <motion.div variants={fadeUp} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#003A8F]">
              <ShieldCheck className="h-4 w-4 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Admin Dashboard</h1>
          </div>
          <p className="text-sm text-[#6B7280]">Full system overview and controls.</p>
        </div>
        <button type="button" onClick={() => router.push("/dashboard/admin/users")}
          className="inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors">
          <Users className="h-4 w-4" />Manage Users
        </button>
      </motion.div>

      {/* Primary stat cards */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Users",    value: s?.totalUsers,    icon: Users,         color: "#003A8F", bg: "#E6F0FF" },
          { label: "Teaching Staff", value: s?.staffCount,    icon: BookOpen,      color: "#0056D2", bg: "#DBEAFE" },
          { label: "Students",       value: s?.studentCount,  icon: GraduationCap, color: "#059669", bg: "#D1FAE5" },
          { label: "Total Projects", value: s?.totalProjects, icon: FolderKanban,  color: "#D97706", bg: "#FEF3C7" },
        ].map(item => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="card-dark rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-medium text-[#6B7280]">{item.label}</p>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: item.bg }}>
                  <Icon className="h-4 w-4" style={{ color: item.color }} />
                </div>
              </div>
              {loading
                ? <Skel w="w-14" h="h-9" />
                : <p className="text-3xl font-bold" style={{ color: item.color }}>{item.value?.toLocaleString() ?? "—"}</p>
              }
            </div>
          );
        })}
      </motion.div>

      {/* Secondary stat cards */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Total Tasks",   value: s?.totalTasks,   color: "#003A8F" },
          { label: "Active Tasks",  value: s?.activeTasks,  color: "#DC2626" },
          { label: "Done Projects", value: s?.doneProjects, color: "#059669" },
          { label: "Admin Users",   value: s?.adminCount,   color: "#D97706" },
        ].map(item => (
          <div key={item.label} className="card-dark rounded-xl p-4">
            <p className="text-xs text-[#9CA3AF] mb-1">{item.label}</p>
            {loading
              ? <Skel w="w-10" h="h-7 mt-0.5" />
              : <p className="text-2xl font-bold" style={{ color: item.color }}>{item.value?.toLocaleString() ?? "—"}</p>
            }
          </div>
        ))}
      </motion.div>

      {/* Quick links */}
      <motion.div variants={fadeUp} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "User Management", desc: "Add, edit, or delete users",  icon: Users,       href: "/dashboard/admin/users", color: "#003A8F", bg: "#E6F0FF" },
          { label: "System Logs",     desc: "View transaction & API logs", icon: Activity,    href: "/dashboard/admin/logs",  color: "#0056D2", bg: "#DBEAFE" },
          { label: "All Projects",    desc: "Browse every project",        icon: FolderKanban, href: "/dashboard/projects",   color: "#059669", bg: "#D1FAE5" },
        ].map(item => {
          const Icon = item.icon;
          return (
            <button key={item.label} type="button" onClick={() => router.push(item.href)}
              className="card-dark rounded-xl p-5 text-left transition-all hover:shadow-md group">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg mb-3 transition-transform group-hover:scale-105"
                style={{ background: item.bg }}>
                <Icon className="h-5 w-5" style={{ color: item.color }} />
              </div>
              <p className="text-sm font-semibold text-[#1F2937]">{item.label}</p>
              <p className="text-xs text-[#9CA3AF] mt-0.5">{item.desc}</p>
            </button>
          );
        })}
      </motion.div>

      {/* Recent Users + Recent Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Recent Users */}
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#1F2937]">Recent Users</h3>
            <button type="button" onClick={() => router.push("/dashboard/admin/users")}
              className="text-xs font-medium text-[#003A8F] hover:text-[#0056D2] transition-colors">View all →</button>
          </div>
          {loading ? (
            <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-10 rounded-lg animate-pulse bg-[#F3F6FB]" />)}</div>
          ) : (
            <div className="space-y-1">
              {(s?.recentUsers ?? []).map(user => {
                const rc       = ROLE_CFG[user.role] ?? ROLE_CFG.student;
                const initials = (user.name ?? user.email).slice(0, 2).toUpperCase();
                return (
                  <div key={user.id} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-[#F3F6FB] transition-colors">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: rc.color }}>
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#1F2937] truncate">{user.name ?? "—"}</p>
                      <p className="text-[11px] text-[#9CA3AF] truncate">{user.email}</p>
                    </div>
                    <span className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: rc.color, background: rc.bg }}>
                      {rc.label}
                    </span>
                  </div>
                );
              })}
              {!s?.recentUsers?.length && <p className="text-sm text-[#9CA3AF] text-center py-4">No users</p>}
            </div>
          )}
        </motion.div>

        {/* Recent Projects */}
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-[#1F2937]">Recent Projects</h3>
            <button type="button" onClick={() => router.push("/dashboard/projects")}
              className="text-xs font-medium text-[#003A8F] hover:text-[#0056D2] transition-colors">View all →</button>
          </div>
          {loading ? (
            <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="h-10 rounded-lg animate-pulse bg-[#F3F6FB]" />)}</div>
          ) : (
            <div className="space-y-1">
              {(s?.recentProjects ?? []).map(proj => {
                const sc = STATUS_CFG[proj.status] ?? STATUS_CFG.active;
                return (
                  <div key={proj.id} className="flex items-center gap-3 rounded-lg p-2.5 hover:bg-[#F3F6FB] transition-colors">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                      style={{ backgroundColor: sc.color }}>
                      {proj.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#1F2937] truncate">{proj.name}</p>
                      <p className="text-[11px] text-[#9CA3AF]">{proj.progress}% · {timeAgo(proj.createdAt)}</p>
                    </div>
                    <span className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: sc.color, background: sc.bg }}>
                      {sc.label}
                    </span>
                  </div>
                );
              })}
              {!s?.recentProjects?.length && <p className="text-sm text-[#9CA3AF] text-center py-4">No projects</p>}
            </div>
          )}
        </motion.div>
      </div>

    </motion.div>
  );
}
