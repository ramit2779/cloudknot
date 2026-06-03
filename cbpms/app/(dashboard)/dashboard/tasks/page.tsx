"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Trash2, ClipboardList } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };

type Priority = "high" | "medium" | "low";
type Status   = "todo" | "inprogress" | "done";

interface Task {
  id: string; title: string; description: string | null;
  priority: Priority; status: Status; tags: string;
  assignedTo: string | null; createdById: string;
  dueDate: string | null; createdAt: string;
}

const priorityConfig: Record<Priority, { label: string; color: string; bg: string }> = {
  high:   { label: "High",   color: "#DC2626", bg: "#FEE2E2" },
  medium: { label: "Medium", color: "#D97706", bg: "#FEF3C7" },
  low:    { label: "Low",    color: "#059669", bg: "#D1FAE5" },
};

const columns: { id: Status; label: string; color: string; headerBg: string }[] = [
  { id: "todo",       label: "To Do",       color: "#003A8F", headerBg: "#E6F0FF" },
  { id: "inprogress", label: "In Progress", color: "#0056D2", headerBg: "#DBEAFE" },
  { id: "done",       label: "Done",        color: "#059669", headerBg: "#D1FAE5" },
];

function CreateModal({ defaultStatus, onClose, onCreated }: { defaultStatus: Status; onClose: () => void; onCreated: (t: Task) => void }) {
  const [title,       setTitle]       = useState("");
  const [description, setDescription] = useState("");
  const [priority,    setPriority]    = useState<Priority>("medium");
  const [status,      setStatus]      = useState<Status>(defaultStatus);
  const [tags,        setTags]        = useState("");
  const [assignedTo,  setAssignedTo]  = useState("");
  const [dueDate,     setDueDate]     = useState("");
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError("Title is required"); return; }
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/tasks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, description, priority, status, tags, assignedTo: assignedTo || null, dueDate: dueDate || null }) });
      const data = await res.json() as Task & { error?: string };
      if (!res.ok) { setError(data.error ?? "Failed to create"); return; }
      onCreated(data);
    } finally { setLoading(false); }
  }

  const inputCls = "w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 10 }}
        className="relative w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-[#1F2937]">New task</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F3F6FB] transition-colors"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Title *</label>
            <input autoFocus value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Design system audit" className={inputCls} />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Task details..." rows={2}
              className="w-full rounded-md border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#374151] block mb-1.5">Priority</label>
              <select value={priority} onChange={e => setPriority(e.target.value as Priority)}
                className="w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#374151] outline-none focus:border-[#003A8F]">
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151] block mb-1.5">Column</label>
              <select value={status} onChange={e => setStatus(e.target.value as Status)}
                className="w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#374151] outline-none focus:border-[#003A8F]">
                <option value="todo">To Do</option>
                <option value="inprogress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[#374151] block mb-1.5">Tags</label>
              <input value={tags} onChange={e => setTags(e.target.value)} placeholder="Design, API..." className={inputCls} />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#374151] block mb-1.5">Due date</label>
              <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                className="w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#374151] outline-none focus:border-[#003A8F] [color-scheme:light]" />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Assign to</label>
            <input value={assignedTo} onChange={e => setAssignedTo(e.target.value)} placeholder="e.g. Ramit, Aarav S., ..." className={inputCls} />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-md border border-[#E5E7EB] py-2.5 text-sm font-medium text-[#6B7280] hover:bg-[#F3F6FB] transition-all">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 rounded-md bg-[#003A8F] py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] disabled:opacity-60 transition-all">
              {loading ? "Creating..." : "Create task"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function TaskCard({ task, onDelete, onStatusChange }: { task: Task; onDelete: (id: string) => void; onStatusChange: (id: string, status: Status) => void }) {
  const priority = priorityConfig[task.priority] ?? priorityConfig.medium;
  const tagList  = task.tags ? task.tags.split(",").map(t => t.trim()).filter(Boolean) : [];

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 hover:shadow-sm transition-shadow group">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-medium text-[#1F2937] leading-snug flex-1">{task.title}</p>
        <span className="shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold" style={{ color: priority.color, background: priority.bg }}>
          {priority.label}
        </span>
      </div>
      {task.description && <p className="text-xs text-[#6B7280] mb-3 line-clamp-2">{task.description}</p>}

      {tagList.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {tagList.map(tag => (
            <span key={tag} className="rounded-md px-1.5 py-0.5 text-[10px] font-medium text-[#6B7280] bg-[#F3F6FB] border border-[#E5E7EB]">{tag}</span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#F3F6FB]">
        <div className="flex items-center gap-2 min-w-0">
          {task.assignedTo ? (
            <>
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#003A8F] text-[9px] font-bold text-white">
                {task.assignedTo.charAt(0).toUpperCase()}
              </div>
              <span className="text-[11px] text-[#6B7280] truncate">{task.assignedTo}</span>
            </>
          ) : (
            <span className="text-[11px] text-[#9CA3AF]">Unassigned</span>
          )}
        </div>
        {task.dueDate && (
          <span className="text-[10px] text-[#9CA3AF]">
            {new Date(task.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <select value={task.status} onChange={e => onStatusChange(task.id, e.target.value as Status)} onClick={e => e.stopPropagation()}
          className="flex-1 h-6 rounded-md border border-[#E5E7EB] bg-white px-1.5 text-[10px] text-[#374151] outline-none focus:border-[#003A8F]">
          <option value="todo">To Do</option>
          <option value="inprogress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <button type="button" onClick={() => onDelete(task.id)}
          className="flex h-6 w-6 items-center justify-center rounded-md border border-red-200 text-red-400 hover:bg-red-50 transition-colors">
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

export default function TasksPage() {
  const { toast } = useToast();
  const [tasks,   setTasks]   = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal,   setModal]   = useState<{ open: boolean; defaultStatus: Status }>({ open: false, defaultStatus: "todo" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/tasks");
      if (!res.ok) { setTasks([]); return; }
      const data = await res.json() as Task[];
      setTasks(Array.isArray(data) ? data : []);
    } catch { setTasks([]); } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const tasksByStatus = {
    todo:       tasks.filter(t => t.status === "todo"),
    inprogress: tasks.filter(t => t.status === "inprogress"),
    done:       tasks.filter(t => t.status === "done"),
  };

  async function handleDelete(id: string) {
    await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    setTasks(prev => prev.filter(t => t.id !== id));
    toast({ title: "Task deleted" });
  }

  async function handleStatusChange(id: string, status: Status) {
    const res = await fetch(`/api/tasks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (res.ok) {
      const updated = await res.json() as Task;
      setTasks(prev => prev.map(t => t.id === id ? { ...t, ...updated } : t));
    }
  }

  return (
    <>
      <AnimatePresence>
        {modal.open && (
          <CreateModal defaultStatus={modal.defaultStatus}
            onClose={() => setModal({ open: false, defaultStatus: "todo" })}
            onCreated={t => { setTasks(prev => [t, ...prev]); setModal({ open: false, defaultStatus: "todo" }); toast({ title: "Task created", description: t.title }); }} />
        )}
      </AnimatePresence>

      <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
        {/* Header */}
        <motion.div variants={fadeUp} className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Tasks</h1>
            <p className="mt-1 text-sm text-gray-400">
              {loading ? "Loading..." : `${tasks.length} task${tasks.length !== 1 ? "s" : ""} across ${columns.length} columns`}
            </p>
          </div>
          <button type="button" onClick={() => setModal({ open: true, defaultStatus: "todo" })}
            className="inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors">
            <Plus className="h-4 w-4" />New Task
          </button>
        </motion.div>

        {/* Stats row */}
        <motion.div variants={fadeUp} className="grid grid-cols-3 gap-4">
          {columns.map(col => (
            <div key={col.id} className="card-dark rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: col.color }} />
                <p className="text-xs font-semibold text-[#374151]">{col.label}</p>
              </div>
              {loading
                ? <div className="h-8 w-8 animate-pulse rounded-lg bg-[#E5E7EB] mt-1" />
                : <p className="text-2xl font-bold" style={{ color: col.color }}>{tasksByStatus[col.id]?.length ?? 0}</p>
              }
            </div>
          ))}
        </motion.div>

        {/* Empty state */}
        {!loading && tasks.length === 0 && (
          <motion.div variants={fadeUp} className="card-dark rounded-xl p-12 text-center">
            <ClipboardList className="mx-auto h-10 w-10 text-[#D1D5DB] mb-4" />
            <p className="text-[#374151] font-medium">No tasks yet</p>
            <p className="text-[#9CA3AF] text-sm mt-1">Create your first task to get started</p>
            <button type="button" onClick={() => setModal({ open: true, defaultStatus: "todo" })}
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors">
              <Plus className="h-4 w-4" />Create task
            </button>
          </motion.div>
        )}

        {/* Kanban board */}
        {(loading || tasks.length > 0) && (
          <motion.div variants={fadeUp} className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {columns.map(col => (
              <div key={col.id} className="flex flex-col">
                {/* Column header */}
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: col.color }} />
                    <h3 className="text-sm font-semibold text-[#1F2937]">{col.label}</h3>
                    <span className="ml-1 rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{ background: col.headerBg, color: col.color }}>
                      {tasksByStatus[col.id]?.length ?? 0}
                    </span>
                  </div>
                  <button type="button" onClick={() => setModal({ open: true, defaultStatus: col.id })}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-[#9CA3AF] hover:bg-[#E5E7EB] hover:text-[#374151] transition-colors">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mb-4 h-0.5 w-full rounded-full" style={{ backgroundColor: col.headerBg }} />

                {/* Tasks */}
                <div className="flex flex-col gap-3">
                  {loading ? (
                    [1,2].map(i => (
                      <div key={i} className="card-dark rounded-lg p-4 animate-pulse space-y-2">
                        <div className="h-4 w-3/4 rounded bg-[#E5E7EB]" />
                        <div className="h-3 w-full rounded bg-[#E5E7EB]" />
                      </div>
                    ))
                  ) : (
                    <>
                      {(tasksByStatus[col.id] ?? []).map(task => (
                        <TaskCard key={task.id} task={task} onDelete={handleDelete} onStatusChange={handleStatusChange} />
                      ))}
                      <button type="button" onClick={() => setModal({ open: true, defaultStatus: col.id })}
                        className={cn("flex items-center gap-2 rounded-lg border-2 border-dashed border-[#E5E7EB] px-4 py-3 text-sm text-[#9CA3AF] transition-all",
                          "hover:border-[#003A8F]/40 hover:text-[#003A8F] hover:bg-[#E6F0FF]/30")}>
                        <Plus className="h-4 w-4" />Add task
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </motion.div>
    </>
  );
}
