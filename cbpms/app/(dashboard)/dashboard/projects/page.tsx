"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { Plus, Lock, Globe, Users, X, Trash2, FolderOpen, FileText } from "lucide-react";
import { useSession } from "next-auth/react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };

const statusConfig: Record<string, { label: string; color: string; bg: string }> = {
  active:        { label: "Active",      color: "#003A8F", bg: "#E6F0FF" },
  "in-progress": { label: "In Progress", color: "#0056D2", bg: "#DBEAFE" },
  done:          { label: "Done",        color: "#059669", bg: "#D1FAE5" },
  paused:        { label: "Paused",      color: "#D97706", bg: "#FEF3C7" },
};

interface Project {
  id: string; name: string; description: string | null;
  status: string; visibility: string; progress: number;
  createdById: string; createdAt: string; updatedAt: string;
  _count?: { tasks: number };
}

function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: (p: Project) => void }) {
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
      const res  = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, description, visibility }) });
      const data = await res.json() as Project & { error?: string };
      if (!res.ok) { setError(data.error ?? "Failed to create"); return; }
      onCreated(data);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="relative w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-[#1F2937]">New project</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F3F6FB] transition-colors"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Project name *</label>
            <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Capstone Planning"
              className="w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What is this project about?" rows={3}
              className="w-full rounded-md border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all resize-none" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Visibility</label>
            <div className="flex gap-2">
              {(["private", "public"] as const).map(v => (
                <button key={v} type="button" onClick={() => setVisibility(v)}
                  className={cn("flex-1 flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm font-medium transition-all",
                    visibility === v ? "border-[#003A8F] bg-[#E6F0FF] text-[#003A8F]" : "border-[#E5E7EB] text-[#6B7280] hover:border-[#003A8F]/40")}>
                  {v === "private" ? <Lock className="h-3.5 w-3.5" /> : <Globe className="h-3.5 w-3.5" />}
                  {v === "private" ? "Private" : "Public"}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-md border border-[#E5E7EB] py-2.5 text-sm font-medium text-[#6B7280] hover:bg-[#F3F6FB] transition-all">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 rounded-md bg-[#003A8F] py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] disabled:opacity-60 transition-all">
              {loading ? "Creating..." : "Create project"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export default function ProjectsPage() {
  const { data: session } = useSession();
  const role = session?.user.role ?? "student";
  const canCreate = role === "student" || role === "staff";
  const isManager = role === "admin" || role === "staff";
  const { toast } = useToast();

  const [projects,         setProjects]         = useState<Project[]>([]);
  const [loading,          setLoading]          = useState(true);
  const [query,            setQuery]            = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<"all"|"public"|"private">("all");
  const [showModal,        setShowModal]        = useState(false);
  const [deletingId,       setDeletingId]       = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/projects");
      if (!res.ok) { setProjects([]); return; }
      const data = await res.json() as Project[];
      setProjects(Array.isArray(data) ? data : []);
    } catch { setProjects([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = projects.filter(p => {
    const q = query.trim().toLowerCase();
    const matchQ   = !q || p.name.toLowerCase().includes(q) || (p.description ?? "").toLowerCase().includes(q);
    const matchVis = visibilityFilter === "all" || p.visibility === visibilityFilter;
    return matchQ && matchVis;
  });

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await fetch(`/api/projects/${id}`, { method: "DELETE" });
      setProjects(prev => prev.filter(p => p.id !== id));
      toast({ title: "Project deleted" });
    } finally { setDeletingId(null); }
  }

  async function handleStatusChange(id: string, status: string) {
    const res = await fetch(`/api/projects/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (res.ok) {
      const updated = await res.json() as Project;
      setProjects(prev => prev.map(p => p.id === id ? { ...p, ...updated } : p));
      toast({ title: "Status updated" });
    }
  }

  return (
    <>
      <AnimatePresence>
        {showModal && (
          <CreateModal onClose={() => setShowModal(false)}
            onCreated={p => { setProjects(prev => [p, ...prev]); setShowModal(false); toast({ title: "Project created", description: p.name }); }} />
        )}
      </AnimatePresence>

      <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
        {/* Header */}
        <motion.div variants={fadeUp} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Projects</h1>
            <p className="mt-1 text-sm text-gray-400">Create, manage, and track projects across your workspace.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search projects..."
                className="h-9 w-full rounded-md border border-[#E5E7EB] bg-white px-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 sm:w-52" />
              <select value={visibilityFilter} onChange={e => setVisibilityFilter(e.target.value as "all"|"public"|"private")}
                className="h-9 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#374151] outline-none focus:border-[#003A8F]">
                <option value="all">All</option>
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
            {canCreate && (
              <button type="button" onClick={() => setShowModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#003A8F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors">
                <Plus className="h-4 w-4" />Create project
              </button>
            )}
          </div>
        </motion.div>

        {/* Loading skeletons */}
        {loading && (
          <motion.div variants={fadeUp} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1,2,3].map(i => (
              <div key={i} className="card-dark rounded-xl p-5 animate-pulse space-y-3">
                <div className="h-5 w-2/3 rounded bg-[#E5E7EB]" />
                <div className="h-3 w-full rounded bg-[#E5E7EB]" />
                <div className="h-2 w-full rounded bg-[#E5E7EB] mt-4" />
              </div>
            ))}
          </motion.div>
        )}

        {/* Empty state */}
        {!loading && projects.length === 0 && (
          <motion.div variants={fadeUp} className="card-dark rounded-xl p-12 text-center">
            <FolderOpen className="mx-auto h-10 w-10 text-[#D1D5DB] mb-4" />
            <p className="text-[#374151] font-medium">No projects yet</p>
            <p className="text-[#9CA3AF] text-sm mt-1">Create your first project to get started</p>
            {canCreate && (
              <button type="button" onClick={() => setShowModal(true)}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors">
                <Plus className="h-4 w-4" />Create project
              </button>
            )}
          </motion.div>
        )}

        {/* Project cards */}
        {!loading && projects.length > 0 && (
          <section className="space-y-4">
            <motion.div variants={fadeUp} className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Your projects ({filtered.length})
              </h2>
            </motion.div>

            {filtered.length === 0 ? (
              <motion.div variants={fadeUp} className="card-dark rounded-xl p-8 text-center">
                <p className="text-[#9CA3AF] text-sm">No projects match your search</p>
              </motion.div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map(p => {
                  const sc = statusConfig[p.status] ?? statusConfig.active;
                  return (
                    <motion.div key={p.id} variants={fadeUp}
                      className="card-dark rounded-xl p-5 group relative hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1F2937]">{p.name}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-[#6B7280]">{p.description || "No description"}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold"
                            style={{ color: sc.color, background: sc.bg }}>
                            {sc.label}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">
                            {p.visibility === "private" ? <Lock className="h-2.5 w-2.5" /> : <Globe className="h-2.5 w-2.5" />}
                            {p.visibility === "private" ? "Private" : "Public"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
                            <Users className="h-3 w-3" />{p._count?.tasks ?? 0} tasks
                          </span>
                          <span className="font-semibold text-[#1F2937]">{p.progress}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${p.progress}%`, backgroundColor: sc.color }} />
                        </div>
                        <p className="mt-2 text-xs text-[#9CA3AF]">Updated {timeAgo(p.updatedAt)}</p>
                      </div>

                      {/* Manager: always-visible "View Report" link */}
                      {isManager && (
                        <Link
                          href={`/dashboard/projects/${p.id}/report`}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#003A8F] hover:border-[#003A8F] hover:bg-[#F0F4FA] transition-colors"
                        >
                          <FileText className="h-3 w-3" />View Report
                        </Link>
                      )}

                      {/* Actions */}
                      <div className="mt-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <select value={p.status} onChange={e => handleStatusChange(p.id, e.target.value)} onClick={e => e.stopPropagation()}
                          className="flex-1 h-7 rounded-md border border-[#E5E7EB] bg-white px-2 text-xs text-[#374151] outline-none focus:border-[#003A8F]">
                          <option value="active">Active</option>
                          <option value="in-progress">In Progress</option>
                          <option value="paused">Paused</option>
                          <option value="done">Done</option>
                        </select>
                        <button type="button" disabled={deletingId === p.id} onClick={() => handleDelete(p.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-md border border-red-200 text-red-400 hover:border-red-300 hover:bg-red-50 transition-colors disabled:opacity-40">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Public projects list */}
        {!loading && filtered.filter(p => p.visibility === "public").length > 0 && (
          <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-[#1F2937]">Public projects</h2>
                <p className="mt-0.5 text-xs text-[#9CA3AF]">Visible to everyone in the workspace.</p>
              </div>
            </div>
            <div className="divide-y divide-[#F3F6FB]">
              {filtered.filter(p => p.visibility === "public").map(p => {
                const sc = statusConfig[p.status] ?? statusConfig.active;
                return (
                  <div key={`pub-${p.id}`} className="flex w-full items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#1F2937]">{p.name}</p>
                      <p className="mt-0.5 text-xs text-[#9CA3AF] line-clamp-1">{p.description ?? "No description"}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: sc.color, background: sc.bg }}>
                        {p.progress}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.section>
        )}
      </motion.div>
    </>
  );
}
