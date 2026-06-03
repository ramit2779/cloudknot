"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Users, FolderKanban, CheckSquare, ArrowLeft } from "lucide-react";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };

interface SearchUser    { id: string; name: string | null; email: string; role: string; regNo: string | null; staffId: string | null }
interface SearchProject { id: string; name: string; status: string; progress: number; visibility: string; createdById: string }
interface SearchTask    { id: string; title: string; status: string; priority: string; projectId: string | null }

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
  todo:          { label: "To Do",       color: "#6B7280", bg: "#F3F4F6" },
  inprogress:    { label: "In Progress", color: "#0056D2", bg: "#DBEAFE" },
};

const PRIORITY_CFG: Record<string, { label: string; color: string; bg: string }> = {
  high:   { label: "High", color: "#DC2626", bg: "#FEE2E2" },
  medium: { label: "Med",  color: "#D97706", bg: "#FEF3C7" },
  low:    { label: "Low",  color: "#059669", bg: "#D1FAE5" },
};

function SearchResults() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";

  const [inputVal, setInputVal] = useState(q);
  const [users,    setUsers]    = useState<SearchUser[]>([]);
  const [projects, setProjects] = useState<SearchProject[]>([]);
  const [tasks,    setTasks]    = useState<SearchTask[]>([]);
  const [loading,  setLoading]  = useState(false);
  const [searched, setSearched] = useState(false);

  const doSearch = useCallback(async (term: string) => {
    if (!term.trim()) { setUsers([]); setProjects([]); setTasks([]); setSearched(false); return; }
    setLoading(true); setSearched(true);
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`);
      if (res.ok) {
        const data = await res.json() as { users: SearchUser[]; projects: SearchProject[]; tasks: SearchTask[] };
        setUsers(data.users    ?? []);
        setProjects(data.projects ?? []);
        setTasks(data.tasks    ?? []);
      }
    } catch (err) { console.error("[search]", err); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (q) doSearch(q); }, [q, doSearch]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" && inputVal.trim()) {
      router.push(`/dashboard/search?q=${encodeURIComponent(inputVal.trim())}`);
    }
  }

  const total = users.length + projects.length + tasks.length;

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center gap-4">
        <button type="button" onClick={() => router.back()}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#003A8F]/30 hover:bg-[#E6F0FF] hover:text-[#003A8F] transition-colors">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-white tracking-tight">Global Search</h1>
          {searched && !loading && (
            <p className="mt-0.5 text-sm text-[#6B7280]">
              {total} result{total !== 1 ? "s" : ""} for &ldquo;{q}&rdquo;
            </p>
          )}
        </div>
      </motion.div>

      {/* Search input */}
      <motion.div variants={fadeUp} className="relative">
        <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#9CA3AF]" />
        <input
          value={inputVal}
          onChange={e => setInputVal(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search users, projects, tasks… (press Enter)"
          className="h-12 w-full rounded-xl border border-[#E5E7EB] bg-white pl-12 pr-4 text-base text-[#1F2937] placeholder:text-[#9CA3AF] outline-none transition-colors focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10"
          autoFocus
        />
      </motion.div>

      {/* Loading */}
      {loading && (
        <motion.div variants={fadeUp} className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-16 animate-pulse rounded-xl bg-[#E5E7EB]" />)}
        </motion.div>
      )}

      {/* No results */}
      {!loading && searched && total === 0 && (
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-12 text-center">
          <Search className="mx-auto h-10 w-10 text-[#D1D5DB] mb-4" />
          <p className="text-sm font-medium text-[#6B7280]">No results found</p>
          <p className="mt-1 text-xs text-[#9CA3AF]">Try a different name, email, reg no, or staff ID</p>
        </motion.div>
      )}

      {/* Users */}
      {!loading && users.length > 0 && (
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#1F2937] mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#003A8F]" />
            Users ({users.length})
          </h2>
          <div className="space-y-1">
            {users.map(user => {
              const rc = ROLE_CFG[user.role] ?? ROLE_CFG.student;
              const initials = (user.name ?? user.email).slice(0, 2).toUpperCase();
              const idField = user.role === "student" ? user.regNo : user.staffId;
              return (
                <div key={user.id} className="flex items-center gap-3 rounded-lg p-3 hover:bg-[#F9FAFB] transition-colors">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: rc.color }}>
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1F2937] truncate">{user.name ?? "—"}</p>
                    <p className="text-[11px] text-[#9CA3AF] truncate">{user.email}{idField ? ` · ${idField}` : ""}</p>
                  </div>
                  <span className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: rc.color, background: rc.bg }}>
                    {rc.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Projects */}
      {!loading && projects.length > 0 && (
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#1F2937] mb-4 flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-[#003A8F]" />
            Projects ({projects.length})
          </h2>
          <div className="space-y-1">
            {projects.map(proj => {
              const sc = STATUS_CFG[proj.status] ?? STATUS_CFG.active;
              return (
                <div key={proj.id} className="flex items-center gap-3 rounded-lg p-3 hover:bg-[#F9FAFB] transition-colors">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold"
                    style={{ background: sc.bg, color: sc.color }}>
                    {proj.name.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1F2937] truncate">{proj.name}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1 flex-1 max-w-[80px] rounded-full bg-[#E5E7EB]">
                        <div className="h-full rounded-full" style={{ width: `${proj.progress}%`, backgroundColor: sc.color }} />
                      </div>
                      <span className="text-[10px] text-[#9CA3AF]">{proj.progress}%</span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: sc.color, background: sc.bg }}>
                    {sc.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Tasks */}
      {!loading && tasks.length > 0 && (
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#1F2937] mb-4 flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-[#003A8F]" />
            Tasks ({tasks.length})
          </h2>
          <div className="space-y-1">
            {tasks.map(task => {
              const sc = STATUS_CFG[task.status] ?? STATUS_CFG.todo;
              const pc = PRIORITY_CFG[task.priority] ?? PRIORITY_CFG.medium;
              return (
                <div key={task.id} className="flex items-center gap-3 rounded-lg p-3 hover:bg-[#F9FAFB] transition-colors">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                    style={{ background: sc.bg }}>
                    <CheckSquare className="h-4 w-4" style={{ color: sc.color }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-[#1F2937] truncate">{task.title}</p>
                    <p className="text-[11px]" style={{ color: sc.color }}>{sc.label}</p>
                  </div>
                  <span className="shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: pc.color, background: pc.bg }}>
                    {pc.label}
                  </span>
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Prompt */}
      {!loading && !searched && (
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-12 text-center">
          <Search className="mx-auto h-10 w-10 text-[#D1D5DB] mb-4" />
          <p className="text-sm font-medium text-[#6B7280]">Start searching</p>
          <p className="mt-1 text-xs text-[#9CA3AF]">Search by name, email, registration number, or staff ID</p>
        </motion.div>
      )}

    </motion.div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="space-y-4">
        <div className="h-12 w-full animate-pulse rounded-xl bg-[#E5E7EB]" />
        <div className="h-32 w-full animate-pulse rounded-xl bg-[#E5E7EB]" />
      </div>
    }>
      <SearchResults />
    </Suspense>
  );
}
