"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import {
  ArrowLeft, Download, FileBarChart, UserCircle2, Users,
  CheckCircle2, Clock, AlertTriangle, ListChecks, Loader2, ShieldAlert,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeUp  = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.05 } } };

interface Report {
  project: {
    id: string; name: string; description: string | null;
    status: string; visibility: string; progress: number;
    createdAt: string; updatedAt: string; teacherId: string | null;
  };
  teacher: { id: string; name: string | null; email: string; role: string; staffId: string | null } | null;
  members: { name: string; taskCount: number; completed: number }[];
  tasks: {
    id: string; title: string; status: string; priority: string;
    assignedTo: string | null; dueDate: string | null; createdAt: string; tags: string;
  }[];
  analytics: {
    totalTasks: number; completedTasks: number; pendingTasks: number; overdueTasks: number;
    completionRate: number;
    priorityBreakdown: Record<"high"|"medium"|"low", number>;
    statusBreakdown:   Record<"todo"|"inprogress"|"done", number>;
    performanceLabel: "Excellent" | "Good" | "Needs Attention";
  };
  filters: { from: string | null; to: string | null; status: string | null };
  generatedAt: string;
}

const PERF_STYLES: Record<Report["analytics"]["performanceLabel"], { fg: string; bg: string; border: string }> = {
  "Excellent":       { fg: "#059669", bg: "#D1FAE5", border: "#10B98133" },
  "Good":            { fg: "#0056D2", bg: "#DBEAFE", border: "#3B82F633" },
  "Needs Attention": { fg: "#DC2626", bg: "#FEE2E2", border: "#EF444433" },
};

const STATUS_STYLES: Record<string, { label: string; fg: string; bg: string }> = {
  todo:       { label: "To Do",       fg: "#6B7280", bg: "#F3F4F6" },
  inprogress: { label: "In Progress", fg: "#0056D2", bg: "#DBEAFE" },
  done:       { label: "Done",        fg: "#059669", bg: "#D1FAE5" },
};

const PRIORITY_STYLES: Record<string, { label: string; fg: string; bg: string }> = {
  high:   { label: "High",   fg: "#DC2626", bg: "#FEE2E2" },
  medium: { label: "Medium", fg: "#D97706", bg: "#FEF3C7" },
  low:    { label: "Low",    fg: "#059669", bg: "#D1FAE5" },
};

function fmt(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function ProjectReportPage() {
  const params  = useParams<{ id: string }>();
  const router  = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const projectId = params?.id ?? "";

  const role = session?.user?.role ?? "student";
  const isManager = role === "admin" || role === "staff";

  const [from,   setFrom]   = useState("");
  const [to,     setTo]     = useState("");
  const [taskStatus, setTaskStatus] = useState<""|"todo"|"inprogress"|"done">("");

  const [report,  setReport]  = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const load = useCallback(async () => {
    if (!projectId || !isManager) return;
    setLoading(true); setError(null);
    try {
      const qs = new URLSearchParams();
      if (from)       qs.set("from",   new Date(from).toISOString());
      if (to)         qs.set("to",     new Date(to).toISOString());
      if (taskStatus) qs.set("status", taskStatus);

      const res  = await fetch(`/api/reports/${projectId}?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data?.error ?? "Failed to load report"); setReport(null); return; }
      setReport(data as Report);
    } catch {
      setError("Failed to load report");
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [projectId, isManager, from, to, taskStatus]);

  useEffect(() => {
    if (sessionStatus === "authenticated") load();
    if (sessionStatus === "authenticated" && !isManager) setLoading(false);
  }, [sessionStatus, isManager, load]);

  async function downloadPdf() {
    if (!report) return;
    const element = document.getElementById("report-root");
    if (!element) return;

    setPdfBusy(true);
    try {
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);

      const canvas  = await html2canvas(element, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const pageWidth  = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgWidth  = pageWidth;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position   = 0;
      pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
      while (heightLeft > 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const safeName = report.project.name.replace(/[^a-z0-9-_]+/gi, "_").slice(0, 40);
      pdf.save(`report-${safeName || "project"}.pdf`);
    } finally {
      setPdfBusy(false);
    }
  }

  // ── Access denied (non-manager) ────────────────────────────────
  if (sessionStatus === "authenticated" && !isManager) {
    return (
      <div className="card-dark rounded-xl p-12 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-[#DC2626] mb-3" />
        <p className="text-sm font-semibold text-[#1F2937] dark:text-gray-100">Manager access required</p>
        <p className="mt-1 text-xs text-[#6B7280] dark:text-gray-400">Only admins and teaching staff can view project reports.</p>
        <button type="button" onClick={() => router.back()}
          className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] dark:border-gray-700 px-4 py-2 text-sm font-medium text-[#374151] dark:text-gray-200 hover:bg-[#F3F6FB] dark:hover:bg-gray-800">
          <ArrowLeft className="h-4 w-4" /> Back
        </button>
      </div>
    );
  }

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
      {/* Header */}
      <motion.div variants={fadeUp} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-300 hover:border-[#003A8F]/40 hover:text-[#003A8F] transition-colors">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Project Report</h1>
            <p className="mt-0.5 text-xs text-gray-400">
              {report ? `Generated ${new Date(report.generatedAt).toLocaleString()}` : "Building report…"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={downloadPdf}
          disabled={!report || pdfBusy}
          className="inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors disabled:opacity-60 disabled:pointer-events-none"
        >
          {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          {pdfBusy ? "Exporting…" : "Download PDF"}
        </button>
      </motion.div>

      {/* Filters */}
      <motion.section variants={fadeUp} className="card-dark rounded-xl p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1">From</label>
            <input type="date" value={from} onChange={e => setFrom(e.target.value)}
              className="h-9 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-[#003A8F]" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1">To</label>
            <input type="date" value={to} onChange={e => setTo(e.target.value)}
              className="h-9 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-[#003A8F]" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-1">Task status</label>
            <select value={taskStatus} onChange={e => setTaskStatus(e.target.value as ""|"todo"|"inprogress"|"done")}
              className="h-9 rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 text-sm text-gray-900 dark:text-gray-100 outline-none focus:border-[#003A8F]">
              <option value="">All</option>
              <option value="todo">To Do</option>
              <option value="inprogress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <button type="button" onClick={load}
            className="h-9 rounded-md border border-[#003A8F]/40 bg-[#E6F0FF] dark:bg-blue-900/30 px-4 text-sm font-semibold text-[#003A8F] dark:text-blue-300 hover:bg-[#003A8F]/15 transition-colors">
            Apply
          </button>
          {(from || to || taskStatus) && (
            <button type="button"
              onClick={() => { setFrom(""); setTo(""); setTaskStatus(""); setTimeout(load, 0); }}
              className="h-9 rounded-md border border-gray-200 dark:border-gray-700 px-3 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
              Clear
            </button>
          )}
        </div>
      </motion.section>

      {/* Loading / Error */}
      {loading && (
        <div className="card-dark rounded-xl p-12 text-center">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#003A8F]" />
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-400">Loading report…</p>
        </div>
      )}
      {!loading && error && (
        <div className="card-dark rounded-xl p-8 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[#DC2626] mb-3" />
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{error}</p>
        </div>
      )}

      {/* Report body */}
      {!loading && !error && report && (
        <div id="report-root" className="space-y-6">

          {/* 1. Project info */}
          <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F0FF] dark:bg-blue-900/30">
                <FileBarChart className="h-4 w-4 text-[#003A8F] dark:text-blue-300" />
              </div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Project details</h2>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Name</p>
                <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-gray-100">{report.project.name}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Status</p>
                <p className="mt-0.5 text-sm font-semibold text-gray-900 dark:text-gray-100 capitalize">{report.project.status}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Description</p>
                <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">{report.project.description ?? "—"}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Visibility</p>
                <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200 capitalize">{report.project.visibility}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Progress</p>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                    <div className="h-full bg-[#003A8F]" style={{ width: `${report.project.progress}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-gray-900 dark:text-gray-100">{report.project.progress}%</span>
                </div>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Created</p>
                <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">{fmt(report.project.createdAt)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-wide text-gray-500 dark:text-gray-400">Last updated</p>
                <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">{fmt(report.project.updatedAt)}</p>
              </div>
            </div>
          </motion.section>

          {/* 2. Teacher */}
          <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CFFAFE] dark:bg-cyan-500/15">
                <UserCircle2 className="h-4 w-4 text-[#0891B2] dark:text-cyan-300" />
              </div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Assigned teacher</h2>
            </div>
            {report.teacher ? (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#003A8F] text-xs font-bold text-white">
                  {(report.teacher.name ?? report.teacher.email).slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{report.teacher.name ?? "—"}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    {report.teacher.email}{report.teacher.staffId ? ` · ${report.teacher.staffId}` : ""}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">No teacher assigned to this project.</p>
            )}
          </motion.section>

          {/* 3. Members */}
          <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D1FAE5] dark:bg-emerald-500/15">
                <Users className="h-4 w-4 text-[#059669] dark:text-emerald-300" />
              </div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                Assigned members ({report.members.length})
              </h2>
            </div>
            {report.members.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">No members have been assigned to tasks on this project.</p>
            ) : (
              <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                {report.members.map(m => (
                  <li key={m.name} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700 text-[10px] font-bold text-gray-700 dark:text-gray-200">
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{m.name}</p>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400">
                          {m.completed}/{m.taskCount} tasks completed
                        </p>
                      </div>
                    </div>
                    <div className="text-xs font-semibold text-[#003A8F] dark:text-blue-300">
                      {m.taskCount === 0 ? "—" : Math.round((m.completed / m.taskCount) * 100) + "%"}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.section>

          {/* 4. Task analytics */}
          <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7] dark:bg-amber-500/15">
                <ListChecks className="h-4 w-4 text-[#D97706] dark:text-amber-300" />
              </div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Task analytics</h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <StatCard label="Total"     value={report.analytics.totalTasks}     fg="#003A8F" bg="#E6F0FF" darkBg="rgba(59,130,246,0.15)" />
              <StatCard label="Completed" value={report.analytics.completedTasks} fg="#059669" bg="#D1FAE5" darkBg="rgba(16,185,129,0.15)"  />
              <StatCard label="Pending"   value={report.analytics.pendingTasks}   fg="#D97706" bg="#FEF3C7" darkBg="rgba(217,119,6,0.15)"   />
              <StatCard label="Overdue"   value={report.analytics.overdueTasks}   fg="#DC2626" bg="#FEE2E2" darkBg="rgba(239,68,68,0.15)"   />
            </div>

            <div className="mt-5">
              <div className="flex items-center justify-between mb-1.5">
                <p className="text-xs font-medium text-gray-700 dark:text-gray-200">Completion rate</p>
                <p className="text-xs font-bold text-gray-900 dark:text-gray-100">{report.analytics.completionRate}%</p>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                <div className="h-full bg-[#003A8F] transition-all" style={{ width: `${report.analytics.completionRate}%` }} />
              </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {(["high","medium","low"] as const).map(p => {
                const s = PRIORITY_STYLES[p];
                return (
                  <div key={p} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: s.fg, background: s.bg }}>
                        {s.label}
                      </span>
                      <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                        {report.analytics.priorityBreakdown[p]}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {report.tasks.length > 0 && (
              <div className="mt-5 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                <table className="w-full text-xs">
                  <thead className="bg-gray-50 dark:bg-gray-800/60 text-left text-gray-600 dark:text-gray-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Task</th>
                      <th className="px-3 py-2 font-semibold">Status</th>
                      <th className="px-3 py-2 font-semibold">Priority</th>
                      <th className="px-3 py-2 font-semibold">Assignee</th>
                      <th className="px-3 py-2 font-semibold">Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {report.tasks.slice(0, 20).map(t => {
                      const s = STATUS_STYLES[t.status]   ?? STATUS_STYLES.todo;
                      const p = PRIORITY_STYLES[t.priority] ?? PRIORITY_STYLES.medium;
                      const overdue = t.dueDate && t.status !== "done" && new Date(t.dueDate) < new Date();
                      return (
                        <tr key={t.id} className="bg-white dark:bg-gray-900">
                          <td className="px-3 py-2 text-gray-900 dark:text-gray-100 font-medium">{t.title}</td>
                          <td className="px-3 py-2">
                            <span className="rounded-md px-2 py-0.5 font-semibold" style={{ color: s.fg, background: s.bg }}>
                              {s.label}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <span className="rounded-md px-2 py-0.5 font-semibold" style={{ color: p.fg, background: p.bg }}>
                              {p.label}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{t.assignedTo ?? "—"}</td>
                          <td className={cn("px-3 py-2", overdue ? "text-red-600 font-semibold" : "text-gray-700 dark:text-gray-300")}>
                            {fmt(t.dueDate)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {report.tasks.length > 20 && (
                  <div className="bg-gray-50 dark:bg-gray-800/60 px-3 py-2 text-[11px] text-gray-500 dark:text-gray-400">
                    Showing 20 of {report.tasks.length} tasks.
                  </div>
                )}
              </div>
            )}
          </motion.section>

          {/* 5. Performance insight */}
          <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDE9FE] dark:bg-violet-500/15">
                {report.analytics.performanceLabel === "Excellent"
                  ? <CheckCircle2 className="h-4 w-4 text-[#5B21B6] dark:text-violet-300" />
                  : report.analytics.performanceLabel === "Good"
                    ? <Clock         className="h-4 w-4 text-[#5B21B6] dark:text-violet-300" />
                    : <AlertTriangle className="h-4 w-4 text-[#5B21B6] dark:text-violet-300" />}
              </div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Performance insight</h2>
            </div>
            <div
              className="flex items-center justify-between rounded-lg border px-4 py-3"
              style={{
                borderColor: PERF_STYLES[report.analytics.performanceLabel].border,
                background:  PERF_STYLES[report.analytics.performanceLabel].bg,
              }}
            >
              <div>
                <p className="text-xs text-gray-600">Based on {report.analytics.completionRate}% completion rate</p>
                <p className="mt-0.5 text-lg font-bold"
                  style={{ color: PERF_STYLES[report.analytics.performanceLabel].fg }}>
                  {report.analytics.performanceLabel}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wide text-gray-600">Overdue</p>
                <p className="text-lg font-bold text-[#DC2626]">{report.analytics.overdueTasks}</p>
              </div>
            </div>
          </motion.section>

        </div>
      )}
    </motion.div>
  );
}

function StatCard({ label, value, fg, bg, darkBg }: { label: string; value: number; fg: string; bg: string; darkBg: string }) {
  return (
    <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3">
      <p className="text-[11px] font-medium text-gray-600 dark:text-gray-400">{label}</p>
      <p className="mt-1.5 text-2xl font-bold" style={{ color: fg }}>{value}</p>
      <div className="mt-2 h-1 w-full rounded-full" style={{ background: bg }}>
        <div className="hidden dark:block h-full w-full rounded-full" style={{ background: darkBg }} />
      </div>
    </div>
  );
}
