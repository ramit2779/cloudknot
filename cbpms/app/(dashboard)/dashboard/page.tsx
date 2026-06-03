"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import {
  Plus, TrendingUp, CheckCircle2, GitCommit,
  FolderKanban, X, Lock, Globe,
} from "lucide-react";

const fadeUp = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };

interface TopProject    { id: string; name: string; progress: number; updatedAt: string }
interface RecentProject { name: string; status: string; progress: number; updatedAt: string }
interface MonthData     { month: string; tasks: number; commits: number }

interface Stats {
  totalProjects:    number; activeProjects: number; completedProjects: number;
  totalTasks:       number; doneTasks:      number; inProgressTasks:  number; todoTasks: number;
  completionRate:   number; avgProgress:    number; taskCompletionRate: number;
  monthlyActivity:  MonthData[];
  topProjects:      TopProject[];
  recentProjects:   RecentProject[];
}

const GOAL_COLORS = ["#003A8F", "#0056D2", "#0891B2", "#059669"];

const STATUS_CFG: Record<string, { color: string; bg: string; label: string }> = {
  active:        { color: "#003A8F", bg: "#E6F0FF",            label: "Active"      },
  "in-progress": { color: "#0056D2", bg: "#DBEAFE",            label: "In Progress" },
  done:          { color: "#059669", bg: "#D1FAE5",            label: "Done"        },
  paused:        { color: "#D97706", bg: "#FEF3C7",            label: "Paused"      },
};

// ── Chart tooltip (light) ───────────────────────────────────────
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 shadow-md">
      <p className="text-xs text-[#6B7280] mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} className="text-xs font-medium" style={{ color: p.color }}>
          {p.name}: <span className="text-[#1F2937]">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

// ── Circle progress ─────────────────────────────────────────────
function CircleProgress({ progress, color, size = 40 }: { progress: number; color: string; size?: number }) {
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#E5E7EB" strokeWidth={3} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={3}
        strokeDasharray={circ} strokeDashoffset={circ - (progress/100)*circ} strokeLinecap="round" />
    </svg>
  );
}

// ── Time ago ────────────────────────────────────────────────────
function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// ── Skeleton ────────────────────────────────────────────────────
function Skel({ w = "w-16", h = "h-8" }: { w?: string; h?: string }) {
  return <div className={`${h} ${w} animate-pulse rounded-lg bg-[#E5E7EB]`} />;
}

// ── New Project Modal ───────────────────────────────────────────
function NewProjectModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [name,        setName]        = useState("");
  const [description, setDescription] = useState("");
  const [visibility,  setVisibility]  = useState<"private"|"public">("private");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Project name is required"); return; }
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim(), visibility }),
      });
      if (!res.ok) {
        const d = await res.json() as { error?: string };
        setError(d.error ?? "Failed to create"); return;
      }
      onCreated();
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.16 }}
        className="relative w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F0FF]">
              <FolderKanban className="h-4 w-4 text-[#003A8F]" />
            </div>
            <h2 className="text-base font-semibold text-[#1F2937]">New project</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F3F6FB] hover:text-[#6B7280] transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Project name *</label>
            <input
              autoFocus value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. AI Dashboard System"
              className="w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Description <span className="text-[#9CA3AF] font-normal">(optional)</span></label>
            <textarea
              value={description} onChange={e => setDescription(e.target.value)}
              placeholder="What is this project about?" rows={2}
              className="w-full rounded-md border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all resize-none"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Visibility</label>
            <div className="flex gap-2">
              {(["private", "public"] as const).map(v => (
                <button key={v} type="button" onClick={() => setVisibility(v)}
                  className={`flex-1 flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-all ${
                    visibility === v
                      ? "border-[#003A8F] bg-[#E6F0FF] text-[#003A8F]"
                      : "border-[#E5E7EB] text-[#6B7280] hover:border-[#003A8F]/40"
                  }`}
                >
                  {v === "private" ? <Lock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                  {v === "private" ? "Private" : "Public"}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 rounded-md border border-[#E5E7EB] py-2.5 text-sm font-medium text-[#6B7280] hover:border-[#D1D5DB] hover:text-[#374151] transition-all">
              Cancel
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 rounded-md bg-[#003A8F] py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] disabled:opacity-50 transition-all">
              {loading ? "Creating…" : "Create project"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router    = useRouter();
  const [stats,     setStats]     = useState<Stats | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats");
      if (!res.ok) { console.error("[stats] API error:", res.status); return; }
      const data = await res.json() as Stats;
      if (data && !("error" in data)) setStats(data);
    } catch (err) {
      console.error("[stats] fetch error:", err);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStats(); }, [fetchStats]);

  const s                = stats;
  const totalProjects    = s?.totalProjects    ?? 0;
  const activeProjects   = s?.activeProjects   ?? 0;
  const completedProjects = s?.completedProjects ?? 0;
  const completionRate   = s?.completionRate   ?? 0;
  const avgProgress      = s?.avgProgress      ?? 0;
  const totalTasks       = s?.totalTasks       ?? 0;
  const doneTasks        = s?.doneTasks        ?? 0;
  const inProgressTasks  = s?.inProgressTasks  ?? 0;
  const todoTasks        = s?.todoTasks        ?? 0;
  const taskRate         = s?.taskCompletionRate ?? 0;
  const monthlyActivity  = s?.monthlyActivity ?? [];
  const topProjects      = s?.topProjects ?? [];
  const recentProjects   = s?.recentProjects ?? [];

  const taskDonut = totalTasks > 0
    ? [
        { name: "Done",        value: doneTasks,       color: "#059669" },
        { name: "In Progress", value: inProgressTasks, color: "#0056D2" },
        { name: "To Do",       value: todoTasks,       color: "#003A8F" },
      ]
    : [{ name: "No data", value: 1, color: "#E5E7EB" }];

  return (
    <>
      <AnimatePresence>
        {showModal && (
          <NewProjectModal
            onClose={() => setShowModal(false)}
            onCreated={() => { setShowModal(false); fetchStats(); router.refresh(); }}
          />
        )}
      </AnimatePresence>

      <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">

        {/* Header */}
        <motion.div variants={fadeUp} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Welcome back</h1>
            <p className="mt-0.5 text-sm text-gray-400">Manage your projects and teams in one place</p>
          </div>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            New Project
          </button>
        </motion.div>

        {/* Top stats row */}
        <motion.div variants={fadeUp} className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Projects",    value: totalProjects,    color: "#003A8F", bg: "#E6F0FF"  },
            { label: "Active Projects",   value: activeProjects,   color: "#0056D2", bg: "#DBEAFE"  },
            { label: "Completed",         value: completedProjects, color: "#059669", bg: "#D1FAE5" },
            { label: "Completion Rate",   value: `${completionRate}%`, color: "#D97706", bg: "#FEF3C7" },
          ].map(item => (
            <div key={item.label} className="card-dark rounded-xl p-5">
              <p className="text-xs font-medium text-[#6B7280] mb-2">{item.label}</p>
              {loading
                ? <Skel w="w-14" h="h-9" />
                : <p className="text-3xl font-bold" style={{ color: item.color }}>{item.value}</p>
              }
              <div className="mt-3 h-1 w-full rounded-full bg-[#F3F6FB]">
                <div className="h-full rounded-full transition-all duration-700" style={{ width: typeof item.value === "string" ? item.value : "100%", backgroundColor: item.color, maxWidth: "100%" }} />
              </div>
            </div>
          ))}
        </motion.div>

        {/* Row 2: Stats card + Activity chart */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Stats card */}
          <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
            <p className="text-sm font-semibold text-[#374151] mb-4">Project Overview</p>

            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-[#F3F6FB]">
              <div>
                <p className="text-xs text-[#9CA3AF]">Active</p>
                {loading ? <Skel w="w-10" h="h-7 mt-1" /> : <p className="mt-1 text-2xl font-bold text-[#003A8F]">{activeProjects}</p>}
              </div>
              <div>
                <p className="text-xs text-[#9CA3AF]">Completed</p>
                {loading ? <Skel w="w-10" h="h-7 mt-1" /> : <p className="mt-1 text-2xl font-bold text-[#059669]">{completedProjects}</p>}
              </div>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F0FF]">
                  <CheckCircle2 className="h-4 w-4 text-[#003A8F]" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#6B7280]">Completion Rate</span>
                    <span className="font-semibold text-[#1F2937]">{loading ? "–" : `${completionRate}%`}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E5E7EB]">
                    <div className="h-full rounded-full bg-[#003A8F] transition-[width] duration-700" style={{ width: `${completionRate}%` }} />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DBEAFE]">
                  <GitCommit className="h-4 w-4 text-[#0056D2]" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#6B7280]">Avg Progress</span>
                    <span className="font-semibold text-[#1F2937]">{loading ? "–" : `${avgProgress}%`}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E5E7EB]">
                    <div className="h-full rounded-full bg-[#0056D2] transition-[width] duration-700" style={{ width: `${avgProgress}%` }} />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setShowModal(true)}
                className="flex-1 rounded-md bg-[#003A8F] py-2 text-sm font-medium text-white hover:bg-[#0056D2] transition-colors">
                New Project
              </button>
              <button type="button" onClick={() => router.push("/dashboard/tasks")}
                className="flex-1 rounded-md border border-[#E5E7EB] py-2 text-sm font-medium text-[#374151] hover:bg-[#F3F6FB] transition-colors">
                Add Task
              </button>
            </div>
          </motion.div>

          {/* Activity chart */}
          <motion.div variants={fadeUp} className="card-dark rounded-xl p-6 lg:col-span-2">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#374151]">Activity Overview</h3>
                <p className="mt-0.5 text-xs text-[#9CA3AF]">Tasks completed vs commits over time</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#003A8F]" />
                  <span className="text-xs text-[#6B7280]">Tasks</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#0891B2]" />
                  <span className="text-xs text-[#6B7280]">Commits</span>
                </div>
              </div>
            </div>

            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyActivity} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="tasksGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#003A8F" stopOpacity={0.2} />
                      <stop offset="100%" stopColor="#003A8F" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="commitsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0891B2" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="#0891B2" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: "#9CA3AF", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#9CA3AF", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="tasks"   name="Tasks"   stroke="#003A8F" strokeWidth={2} fill="url(#tasksGrad)"   dot={false} activeDot={{ r: 4, fill: "#003A8F", strokeWidth: 0 }} />
                  <Area type="monotone" dataKey="commits" name="Commits" stroke="#0891B2" strokeWidth={2} fill="url(#commitsGrad)" dot={false} activeDot={{ r: 4, fill: "#0891B2", strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-4 border-t border-[#F3F6FB] pt-4">
              {[
                { label: "Total Tasks", val: totalTasks   },
                { label: "Completed",   val: doneTasks    },
                { label: "Task Rate",   val: `${taskRate}%` },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-xs text-[#9CA3AF]">{item.label}</p>
                  {loading ? <Skel w="w-12" h="h-6 mt-0.5" /> : <p className="mt-0.5 text-xl font-bold text-[#1F2937]">{item.val}</p>}
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Row 3: Project Goals + Task Donut + Kanban */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

          {/* Project Goals */}
          <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#374151]">Project Goals</h3>
              <button type="button" onClick={() => router.push("/dashboard/projects")}
                className="text-xs font-medium text-[#003A8F] hover:text-[#0056D2] transition-colors">
                View all →
              </button>
            </div>
            {loading ? (
              <div className="space-y-4">
                {[1,2,3,4].map(i => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full animate-pulse bg-[#E5E7EB] shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 w-2/3 rounded bg-[#E5E7EB]" />
                      <div className="h-2 w-1/3 rounded bg-[#E5E7EB]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : topProjects.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm text-[#9CA3AF]">No active projects</p>
                <button type="button" onClick={() => setShowModal(true)}
                  className="mt-3 text-xs font-medium text-[#003A8F] hover:text-[#0056D2] flex items-center gap-1 mx-auto">
                  <Plus className="h-3.5 w-3.5" />Create one
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {topProjects.map((project, i) => (
                  <div key={project.id} className="flex items-center gap-3">
                    <CircleProgress progress={project.progress} color={GOAL_COLORS[i % GOAL_COLORS.length]} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#1F2937]">{project.name}</p>
                      <p className="text-xs text-[#9CA3AF]">{timeAgo(project.updatedAt)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-[#1F2937]">{project.progress}%</p>
                      <p className="text-[10px] text-[#9CA3AF]">/ 100%</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Task Donut */}
          <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
            <h3 className="text-sm font-semibold text-[#374151] mb-4">Task Distribution</h3>
            <div className="relative" style={{ height: 176 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={taskDonut} cx="50%" cy="50%" innerRadius={52} outerRadius={72} paddingAngle={3} dataKey="value" strokeWidth={0}>
                    {taskDonut.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                {loading ? <Skel w="w-10" h="h-8" /> : <p className="text-2xl font-bold text-[#1F2937]">{totalTasks}</p>}
                <p className="text-xs text-[#9CA3AF]">Total tasks</p>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {totalTasks > 0
                ? taskDonut.map(item => (
                    <div key={item.name} className="flex items-center gap-2">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                      <span className="text-xs text-[#6B7280] flex-1">{item.name}</span>
                      <span className="text-xs font-medium text-[#1F2937]">{item.value}</span>
                      <span className="text-xs text-[#9CA3AF] w-8 text-right">{`${Math.round((item.value/totalTasks)*100)}%`}</span>
                    </div>
                  ))
                : <p className="text-xs text-[#9CA3AF] text-center py-2">No tasks yet</p>
              }
            </div>
          </motion.div>

          {/* Kanban breakdown */}
          <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
            <p className="text-sm font-semibold text-[#374151] mb-4">Kanban Breakdown</p>
            <div className="space-y-4">
              {[
                { label: "To Do",       value: todoTasks,       color: "#003A8F" },
                { label: "In Progress", value: inProgressTasks, color: "#0056D2" },
                { label: "Done",        value: doneTasks,       color: "#059669" },
              ].map(item => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-[#6B7280]">{item.label}</span>
                    </div>
                    <span className="font-medium text-[#1F2937]">{loading ? "–" : item.value}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E5E7EB]">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ width: totalTasks > 0 ? `${Math.round((item.value/totalTasks)*100)}%` : "0%", backgroundColor: item.color }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-[#F3F6FB] flex gap-2">
              <button type="button" onClick={() => setShowModal(true)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-md bg-[#003A8F] py-2 text-sm font-medium text-white hover:bg-[#0056D2] transition-colors">
                <Plus className="h-3.5 w-3.5" />New Project
              </button>
              <button type="button" onClick={() => router.push("/dashboard/tasks")}
                className="flex-1 rounded-md border border-[#E5E7EB] py-2 text-sm font-medium text-[#374151] hover:bg-[#F3F6FB] transition-colors">
                View Tasks
              </button>
            </div>
          </motion.div>
        </div>

        {/* Row 4: Recent Projects */}
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#374151]">Recent Projects</h3>
            <button type="button" onClick={() => router.push("/dashboard/projects")}
              className="text-xs font-medium text-[#003A8F] hover:text-[#0056D2] transition-colors">
              View all →
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {[1,2,3,4,5].map(i => (
                <div key={i} className="flex items-center gap-3 rounded-lg p-3 bg-[#F9FAFB]">
                  <div className="h-9 w-9 shrink-0 rounded-lg animate-pulse bg-[#E5E7EB]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-2/3 rounded bg-[#E5E7EB]" />
                    <div className="h-2 w-1/3 rounded bg-[#E5E7EB]" />
                  </div>
                </div>
              ))}
            </div>
          ) : recentProjects.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-[#9CA3AF] mb-3">No projects yet</p>
              <button type="button" onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-4 py-2 text-sm font-medium text-white hover:bg-[#0056D2] transition-colors">
                <Plus className="h-4 w-4" />Create your first project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {recentProjects.map((item, i) => {
                const sc = STATUS_CFG[item.status] ?? STATUS_CFG.active;
                return (
                  <button key={i} type="button" onClick={() => router.push("/dashboard/projects")}
                    className="flex items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-[#F3F6FB] border border-transparent hover:border-[#E5E7EB]">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                      style={{ backgroundColor: sc.color }}>
                      {item.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-[#1F2937]">{item.name}</p>
                      <p className="text-xs text-[#9CA3AF]">{item.progress}% complete</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block rounded-md px-2 py-0.5 text-[10px] font-medium"
                        style={{ color: sc.color, background: sc.bg }}>
                        {sc.label}
                      </span>
                      <p className="mt-0.5 text-[10px] text-[#9CA3AF]">{timeAgo(item.updatedAt)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>

      </motion.div>
    </>
  );
}
