"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Search, Plus, Trash2, X, Pencil, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.04, delayChildren: 0.04 } } };

interface UserRow {
  id: string; name: string | null; email: string; role: string;
  regNo: string | null; staffId: string | null; createdAt: string;
}

const ROLE_CFG: Record<string, { label: string; color: string; bg: string }> = {
  admin:   { label: "Admin",   color: "#003A8F", bg: "#E6F0FF" },
  staff:   { label: "Staff",   color: "#0056D2", bg: "#DBEAFE" },
  student: { label: "Student", color: "#059669", bg: "#D1FAE5" },
};

const HARDCODED_ADMINS = ["RA2311003010204","RA2311003010215","RA2311003010216"];

const inputCls = "w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all";

// ── Add User Modal ──────────────────────────────────────────────
function AddUserModal({ onClose, onCreated }: { onClose: () => void; onCreated: (u: UserRow) => void }) {
  const [name,    setName]    = useState("");
  const [email,   setEmail]   = useState("");
  const [role,    setRole]    = useState<"student"|"staff">("student");
  const [regNo,   setRegNo]   = useState("");
  const [staffId, setStaffId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) { setError("Email is required"); return; }
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), email: email.trim(), role, regNo: regNo.trim(), staffId: staffId.trim() }) });
      const data = await res.json() as UserRow & { error?: string };
      if (!res.ok) { setError(data.error ?? "Failed to create"); return; }
      onCreated(data);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
        className="relative w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base font-semibold text-[#1F2937]">Add User</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F3F6FB] transition-colors"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Full Name</label>
            <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Aarav Sharma" className={inputCls} />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">SRM Email *</label>
            <input value={email} onChange={e => setEmail(e.target.value)} placeholder="name@srmist.edu.in" type="email" className={inputCls} />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Role</label>
            <div className="flex gap-2">
              {(["student","staff"] as const).map(r => (
                <button key={r} type="button" onClick={() => setRole(r)}
                  className={cn("flex-1 rounded-md border py-2.5 text-sm font-medium transition-all",
                    role === r ? "border-[#003A8F] bg-[#E6F0FF] text-[#003A8F]" : "border-[#E5E7EB] text-[#6B7280] hover:border-[#003A8F]/40")}>
                  {r === "student" ? "Student" : "Teaching Staff"}
                </button>
              ))}
            </div>
          </div>
          {role === "student" && (
            <div>
              <label className="text-xs font-semibold text-[#374151] block mb-1.5">Reg No</label>
              <input value={regNo} onChange={e => setRegNo(e.target.value)} placeholder="RA2311003010001" className={inputCls} />
            </div>
          )}
          {role === "staff" && (
            <div>
              <label className="text-xs font-semibold text-[#374151] block mb-1.5">Staff ID</label>
              <input value={staffId} onChange={e => setStaffId(e.target.value)} placeholder="ST0001" className={inputCls} />
            </div>
          )}
          {error && <p className="text-xs text-red-500">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 rounded-md border border-[#E5E7EB] py-2.5 text-sm font-medium text-[#6B7280] hover:bg-[#F3F6FB] transition-all">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 rounded-md bg-[#003A8F] py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] disabled:opacity-60 transition-all">
              {loading ? "Creating..." : "Create User"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

// ── Edit Role Modal ─────────────────────────────────────────────
function EditRoleModal({ user, onClose, onUpdated }: { user: UserRow; onClose: () => void; onUpdated: (u: UserRow) => void }) {
  const [role,    setRole]    = useState(user.role);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  async function handleSave() {
    if (role === user.role) { onClose(); return; }
    setLoading(true); setError("");
    try {
      const res  = await fetch(`/api/admin/users/${user.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role }) });
      const data = await res.json() as UserRow & { error?: string };
      if (!res.ok) { setError(data.error ?? "Failed"); return; }
      onUpdated(data);
    } finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}
        className="relative w-full max-w-sm rounded-xl border border-[#E5E7EB] bg-white p-6 shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-[#1F2937]">Edit Role</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F3F6FB] transition-colors"><X className="h-4 w-4" /></button>
        </div>
        <p className="text-sm text-[#6B7280] mb-4 truncate">{user.name ?? user.email}</p>
        <div className="space-y-2">
          {["student","staff"].map(r => (
            <button key={r} type="button" onClick={() => setRole(r)}
              className={cn("w-full rounded-md border px-4 py-3 text-sm font-medium text-left transition-all",
                role === r ? "border-[#003A8F] bg-[#E6F0FF] text-[#003A8F]" : "border-[#E5E7EB] text-[#6B7280] hover:border-[#003A8F]/40")}>
              {ROLE_CFG[r]?.label ?? r}
            </button>
          ))}
        </div>
        {error && <p className="text-xs text-red-500 mt-3">{error}</p>}
        <div className="flex gap-3 mt-5">
          <button type="button" onClick={onClose} className="flex-1 rounded-md border border-[#E5E7EB] py-2.5 text-sm font-medium text-[#6B7280] hover:bg-[#F3F6FB] transition-all">Cancel</button>
          <button type="button" onClick={handleSave} disabled={loading} className="flex-1 rounded-md bg-[#003A8F] py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] disabled:opacity-60 transition-all">
            {loading ? "Saving..." : "Save Role"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────────
export default function AdminUsersPage() {
  const { toast } = useToast();
  const [users,      setUsers]      = useState<UserRow[]>([]);
  const [total,      setTotal]      = useState(0);
  const [loading,    setLoading]    = useState(true);
  const [query,      setQuery]      = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page,       setPage]       = useState(1);
  const [showAdd,    setShowAdd]    = useState(false);
  const [editing,    setEditing]    = useState<UserRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const LIMIT = 50;

  const load = useCallback(async (pg = page, q = query, r = roleFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q, role: r, page: String(pg), limit: String(LIMIT) });
      const res = await fetch(`/api/admin/users?${params}`);
      if (res.ok) {
        const data = await res.json() as { users: UserRow[]; total: number };
        setUsers(data.users ?? []); setTotal(data.total ?? 0);
      }
    } catch (err) { console.error("[admin/users]", err); }
    finally { setLoading(false); }
  }, [page, query, roleFilter]);

  useEffect(() => { load(page, query, roleFilter); }, [page, query, roleFilter]); // eslint-disable-line

  async function handleDelete(id: string) {
    if (!confirm("Delete this user? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const res  = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      const data = await res.json() as { ok?: boolean; error?: string };
      if (!res.ok) { toast({ title: "Error", description: data.error }); return; }
      setUsers(prev => prev.filter(u => u.id !== id));
      setTotal(prev => prev - 1);
      toast({ title: "User deleted" });
    } finally { setDeletingId(null); }
  }

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <>
      <AnimatePresence>
        {showAdd && (
          <AddUserModal onClose={() => setShowAdd(false)}
            onCreated={u => { setUsers(prev => [u, ...prev]); setTotal(t => t + 1); setShowAdd(false); toast({ title: "User created", description: u.email }); }} />
        )}
        {editing && (
          <EditRoleModal user={editing} onClose={() => setEditing(null)}
            onUpdated={u => { setUsers(prev => prev.map(x => x.id === u.id ? u : x)); setEditing(null); toast({ title: "Role updated" }); }} />
        )}
      </AnimatePresence>

      <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">

        {/* Header */}
        <motion.div variants={fadeUp} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">User Management</h1>
            <p className="mt-1 text-sm text-gray-400">{total.toLocaleString()} total users</p>
          </div>
          <button type="button" onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors">
            <Plus className="h-4 w-4" />Add User
          </button>
        </motion.div>

        {/* Search + filter */}
        <motion.div variants={fadeUp} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input value={query} onChange={e => { setQuery(e.target.value); setPage(1); }}
              placeholder="Search by name, email, reg no, staff ID…"
              className="h-10 w-full rounded-md border border-[#E5E7EB] bg-white pl-9 pr-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all" />
          </div>
          <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }}
            className="h-10 rounded-md border border-[#E5E7EB] bg-white px-3 text-sm text-[#374151] outline-none focus:border-[#003A8F]">
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="staff">Staff</option>
            <option value="student">Student</option>
          </select>
        </motion.div>

        {/* Table */}
        <motion.div variants={fadeUp} className="card-dark rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#F3F6FB] bg-[#F9FAFB]">
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide">User</th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide">Role</th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden md:table-cell">ID / Reg No</th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-[#6B7280] uppercase tracking-wide hidden lg:table-cell">Joined</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold text-[#6B7280] uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading
                  ? Array.from({ length: 8 }).map((_, i) => (
                      <tr key={i} className="border-b border-[#F9FAFB]">
                        <td className="px-5 py-3.5"><div className="h-8 w-48 animate-pulse rounded-lg bg-[#E5E7EB]" /></td>
                        <td className="px-4 py-3.5"><div className="h-5 w-16 animate-pulse rounded-md bg-[#E5E7EB]" /></td>
                        <td className="px-4 py-3.5 hidden md:table-cell"><div className="h-4 w-24 animate-pulse rounded bg-[#E5E7EB]" /></td>
                        <td className="px-4 py-3.5 hidden lg:table-cell"><div className="h-4 w-16 animate-pulse rounded bg-[#E5E7EB]" /></td>
                        <td className="px-5 py-3.5"><div className="h-6 w-16 animate-pulse rounded bg-[#E5E7EB] ml-auto" /></td>
                      </tr>
                    ))
                  : users.length === 0
                    ? (
                      <tr>
                        <td colSpan={5} className="px-5 py-12 text-center">
                          <Users className="mx-auto h-8 w-8 mb-3 text-[#D1D5DB]" />
                          <p className="text-sm text-[#9CA3AF]">No users found</p>
                        </td>
                      </tr>
                    )
                    : users.map(user => {
                        const rc          = ROLE_CFG[user.role] ?? ROLE_CFG.student;
                        const initials    = (user.name ?? user.email).slice(0, 2).toUpperCase();
                        const idField     = user.role === "student" ? user.regNo : user.staffId;
                        const isProtected = HARDCODED_ADMINS.includes(user.id);
                        return (
                          <tr key={user.id} className="border-b border-[#F9FAFB] hover:bg-[#FAFBFC] transition-colors">
                            <td className="px-5 py-3.5">
                              <div className="flex items-center gap-3">
                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                                  style={{ backgroundColor: rc.color }}>
                                  {initials}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-[#1F2937] truncate max-w-[180px]">{user.name ?? "—"}</p>
                                  <p className="text-[11px] text-[#9CA3AF] truncate max-w-[180px]">{user.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="rounded-md px-2 py-0.5 text-[10px] font-semibold" style={{ color: rc.color, background: rc.bg }}>{rc.label}</span>
                            </td>
                            <td className="px-4 py-3.5 hidden md:table-cell">
                              <span className="text-xs text-[#6B7280] font-mono">{idField ?? "—"}</span>
                            </td>
                            <td className="px-4 py-3.5 hidden lg:table-cell">
                              <span className="text-xs text-[#9CA3AF]">
                                {new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                              </span>
                            </td>
                            <td className="px-5 py-3.5">
                              <div className="flex items-center justify-end gap-1.5">
                                {!isProtected && (
                                  <>
                                    <button type="button" onClick={() => setEditing(user)} title="Edit role"
                                      className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] hover:border-[#003A8F]/40 hover:text-[#003A8F] hover:bg-[#E6F0FF] transition-colors">
                                      <Pencil className="h-3.5 w-3.5" />
                                    </button>
                                    <button type="button" disabled={deletingId === user.id} onClick={() => handleDelete(user.id)} title="Delete user"
                                      className="flex h-7 w-7 items-center justify-center rounded-md border border-red-200 text-red-400 hover:border-red-300 hover:bg-red-50 transition-colors disabled:opacity-40">
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </>
                                )}
                                {isProtected && <span className="text-[10px] text-[#9CA3AF] px-2">System Admin</span>}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                }
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[#F3F6FB] px-5 py-3">
              <span className="text-xs text-[#9CA3AF]">Page {page} of {totalPages} · {total.toLocaleString()} users</span>
              <div className="flex items-center gap-1.5">
                <button type="button" disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] hover:border-[#003A8F]/40 hover:text-[#003A8F] disabled:opacity-30 transition-colors">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] hover:border-[#003A8F]/40 hover:text-[#003A8F] disabled:opacity-30 transition-colors">
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </motion.div>

      </motion.div>
    </>
  );
}
