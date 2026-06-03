"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, ShieldCheck, Users, X, UserPlus, ChevronDown } from "lucide-react";
import { useSession } from "next-auth/react";
import { useToast } from "@/components/ui/toast";
import { useUsers } from "@/hooks";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } } };

const AVATAR_COLORS = ["#003A8F","#0056D2","#0891B2","#059669","#D97706"];

interface TeamMemberPreview { userId: string; userName: string | null; role: string }
interface Team { id: string; name: string; description: string | null; createdById: string; createdAt: string; members?: TeamMemberPreview[]; _count?: { members: number } }
interface TeamsData { myTeams: Team[]; directory: Team[] }

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

function initials(nameOrEmail: string | null | undefined) {
  if (!nameOrEmail) return "?";
  const parts = nameOrEmail.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return nameOrEmail[0].toUpperCase();
}

function MemberChip({ user, index, onRemove }: { user: UserProfile; index: number; onRemove: (id: string) => void }) {
  const label = user.name ?? user.email;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-white"
      style={{ backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length] }}>
      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white/20 text-[9px] font-bold">
        {initials(label)}
      </span>
      <span className="max-w-[100px] truncate">{label}</span>
      <button type="button" onClick={() => onRemove(user.id)}
        className="ml-0.5 rounded-full p-0.5 transition-colors hover:bg-white/30" aria-label={`Remove ${label}`}>
        <X className="h-2.5 w-2.5" />
      </button>
    </span>
  );
}

function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: (t: Team) => void }) {
  const [name,            setName]            = useState("");
  const [description,     setDescription]     = useState("");
  const [memberSearch,    setMemberSearch]     = useState("");
  const [selectedMembers, setSelectedMembers] = useState<UserProfile[]>([]);
  const [dropdownOpen,    setDropdownOpen]     = useState(false);
  const [loading,         setLoading]          = useState(false);
  const [error,           setError]            = useState("");
  const searchRef   = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { users: allUsers, loading: usersLoading, error: usersError } = useUsers(memberSearch);
  const dropdownUsers = allUsers.filter(u => !selectedMembers.some(s => s.id === u.id));

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
          searchRef.current  && !searchRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function handleSelectMember(user: UserProfile) {
    setSelectedMembers(prev => [...prev, user]);
    setMemberSearch(""); setDropdownOpen(false);
    searchRef.current?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError("Team name is required"); return; }
    setLoading(true); setError("");
    try {
      const res  = await fetch("/api/teams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: name.trim(), description: description.trim() || undefined, memberIds: selectedMembers.map(m => m.id) }) });
      const data = await res.json() as Team & { error?: string };
      if (!res.ok) { setError(data.error ?? "Failed to create team"); return; }
      onCreated(data);
    } catch { setError("Network error — please try again"); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40" />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }} transition={{ duration: 0.16 }}
        className="relative w-full max-w-lg rounded-xl border border-[#E5E7EB] bg-white shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#F3F6FB] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F0FF]">
              <Users className="h-3.5 w-3.5 text-[#003A8F]" />
            </div>
            <h2 className="text-sm font-semibold text-[#1F2937]">Create team</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#F3F6FB] transition-colors"><X className="h-4 w-4" /></button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Team name *</label>
            <input autoFocus value={name} onChange={e => setName(e.target.value)} placeholder="e.g. CloudKnot Alpha"
              className="w-full h-10 rounded-md border border-[#E5E7EB] bg-white px-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all" />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#374151] block mb-1.5">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What does this team work on?" rows={2}
              className="w-full rounded-md border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all resize-none" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#374151] flex items-center gap-1.5">
                <UserPlus className="h-3.5 w-3.5" />Add members <span className="text-[#9CA3AF] font-normal">(optional)</span>
              </label>
              {selectedMembers.length > 0 && <span className="text-[10px] text-[#003A8F] font-medium">{selectedMembers.length} selected</span>}
            </div>
            {selectedMembers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedMembers.map((u, i) => <MemberChip key={u.id} user={u} index={i} onRemove={id => setSelectedMembers(prev => prev.filter(u => u.id !== id))} />)}
              </div>
            )}
            <div className="relative">
              <div className="relative flex items-center">
                <Search className="absolute left-3 h-3.5 w-3.5 text-[#9CA3AF] pointer-events-none" />
                <input ref={searchRef} value={memberSearch}
                  onChange={e => { setMemberSearch(e.target.value); setDropdownOpen(true); }}
                  onFocus={() => setDropdownOpen(true)}
                  placeholder="Search by name or email…" autoComplete="off"
                  className="w-full h-9 rounded-md border border-[#E5E7EB] bg-white pl-8 pr-8 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all" />
                <ChevronDown className="absolute right-3 h-3.5 w-3.5 text-[#9CA3AF] pointer-events-none" />
              </div>
              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div ref={dropdownRef} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.1 }}
                    className="absolute top-full left-0 right-0 z-10 mt-1.5 max-h-48 overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white shadow-lg">
                    {usersLoading ? (
                      <div className="px-4 py-3 text-xs text-[#9CA3AF]">Loading users…</div>
                    ) : usersError ? (
                      <div className="px-4 py-3 text-xs text-red-500">Could not load users</div>
                    ) : dropdownUsers.length === 0 ? (
                      <div className="px-4 py-3 text-xs text-[#9CA3AF]">
                        {memberSearch ? `No users match "${memberSearch}"` : "No more users to add"}
                      </div>
                    ) : (
                      dropdownUsers.map((user, i) => (
                        <button key={user.id} type="button"
                          onMouseDown={e => { e.preventDefault(); handleSelectMember(user); }}
                          className={cn("flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-[#F3F6FB] transition-colors", i > 0 && "border-t border-[#F9FAFB]")}>
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            style={{ backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                            {initials(user.name ?? user.email)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#1F2937] truncate">{user.name ?? user.email}</p>
                            {user.name && <p className="text-[11px] text-[#9CA3AF] truncate">{user.email}</p>}
                          </div>
                        </button>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {error && <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-500">{error}</p>}

          <div className="flex gap-3 pt-1 border-t border-[#F3F6FB]">
            <button type="button" onClick={onClose} className="flex-1 mt-2 rounded-md border border-[#E5E7EB] py-2.5 text-sm font-medium text-[#6B7280] hover:bg-[#F3F6FB] transition-all">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 mt-2 rounded-md bg-[#003A8F] py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] disabled:opacity-60 transition-all">
              {loading ? "Creating…" : `Create team${selectedMembers.length > 0 ? ` · ${selectedMembers.length + 1} members` : ""}`}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function TeamsPage() {
  const { data: session } = useSession();
  const role    = session?.user.role ?? "student";
  const { toast } = useToast();

  const [data,      setData]      = useState<TeamsData>({ myTeams: [], directory: [] });
  const [loading,   setLoading]   = useState(true);
  const [query,     setQuery]     = useState("");
  const [showModal, setShowModal] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teams");
      if (!res.ok) { setData({ myTeams: [], directory: [] }); return; }
      const json = await res.json() as TeamsData;
      setData({ myTeams: Array.isArray(json.myTeams) ? json.myTeams : [], directory: Array.isArray(json.directory) ? json.directory : [] });
    } catch { setData({ myTeams: [], directory: [] }); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filteredDirectory = data.directory.filter(t => {
    const q = query.trim().toLowerCase();
    return !q || t.name.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q);
  });

  const myTeam = data.myTeams[0] ?? null;

  return (
    <>
      <AnimatePresence>
        {showModal && (
          <CreateModal onClose={() => setShowModal(false)}
            onCreated={t => { setData(prev => ({ myTeams: [t, ...prev.myTeams], directory: [t, ...prev.directory] })); setShowModal(false); toast({ title: "Team created", description: t.name }); }} />
        )}
      </AnimatePresence>

      <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">
        {/* Header */}
        <motion.div variants={fadeUp} className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Teams</h1>
            <p className="mt-1 text-sm text-gray-400">Create teams, assign roles, and collaborate on projects.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search teams…"
                className="h-9 w-full rounded-md border border-[#E5E7EB] bg-white pl-9 pr-4 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 transition-all" />
            </div>
            <button type="button" onClick={() => setShowModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-md bg-[#003A8F] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0056D2] transition-colors">
              <Plus className="h-4 w-4" />Create team
            </button>
          </div>
        </motion.div>

        {/* Your team */}
        <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
          <h2 className="text-sm font-semibold text-[#1F2937] mb-1">Your team</h2>
          <p className="text-xs text-[#9CA3AF] mb-5">Your current membership and key details.</p>

          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1,2,3,4].map(i => (
                <div key={i} className="rounded-lg p-4 animate-pulse bg-[#F9FAFB] border border-[#F3F6FB]">
                  <div className="h-3 w-1/2 rounded bg-[#E5E7EB] mb-2" />
                  <div className="h-5 w-3/4 rounded bg-[#E5E7EB]" />
                </div>
              ))}
            </div>
          ) : myTeam ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Team",      value: myTeam.name },
                { label: "Members",   value: `${myTeam._count?.members ?? 1} member${(myTeam._count?.members ?? 1) !== 1 ? "s" : ""}` },
                { label: "Your role", value: role === "staff" ? "Teacher Guide" : "Team Leader" },
                { label: "Created",   value: timeAgo(myTeam.createdAt) },
              ].map((item, i) => (
                <div key={item.label} className="rounded-lg p-4 bg-[#F9FAFB] border border-[#F3F6FB]">
                  <p className="text-xs font-medium text-[#9CA3AF]">{item.label}</p>
                  <p className="mt-2 text-sm font-semibold text-[#1F2937]">{item.value}</p>
                  {i === 0 && myTeam.members && myTeam.members.length > 0 && (
                    <div className="mt-3 flex gap-1">
                      {myTeam.members.slice(0, 4).map((m, idx) => (
                        <div key={m.userId} title={m.userName ?? m.userId}
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                          style={{ backgroundColor: AVATAR_COLORS[idx % AVATAR_COLORS.length] }}>
                          {initials(m.userName)}
                        </div>
                      ))}
                      {(myTeam._count?.members ?? 0) > 4 && (
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#E5E7EB] text-[9px] text-[#6B7280]">
                          +{(myTeam._count?.members ?? 0) - 4}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Users className="h-8 w-8 text-[#D1D5DB] mb-3" />
              <p className="text-sm text-[#6B7280]">You are not in any team yet.</p>
              <button type="button" onClick={() => setShowModal(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#003A8F] px-4 py-2 text-sm font-medium text-white hover:bg-[#0056D2] transition-colors">
                <Plus className="h-4 w-4" />Create a team
              </button>
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2 text-xs font-medium text-[#6B7280]">
              <ShieldCheck className="h-4 w-4 text-[#003A8F]" />
              Only Team Leader and Teacher Guide can manage members.
            </span>
          </div>
        </motion.section>

        {/* All my teams */}
        {!loading && data.myTeams.length > 1 && (
          <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
            <h2 className="text-sm font-semibold text-[#1F2937] mb-4">All your teams ({data.myTeams.length})</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.myTeams.map((team, i) => (
                <div key={team.id} className="rounded-lg p-4 bg-[#F9FAFB] border border-[#F3F6FB] hover:bg-[#F3F6FB] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
                      style={{ backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                      {team.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1F2937] truncate">{team.name}</p>
                      <p className="text-xs text-[#9CA3AF]">
                        {team._count?.members ?? 1} member{(team._count?.members ?? 1) !== 1 ? "s" : ""} · {timeAgo(team.createdAt)}
                      </p>
                    </div>
                  </div>
                  {team.description && <p className="mt-2 text-xs text-[#6B7280] line-clamp-1">{team.description}</p>}
                </div>
              ))}
            </div>
          </motion.section>
        )}

        {/* Directory */}
        <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-sm font-semibold text-[#1F2937]">Team directory</h2>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">All teams in the workspace.</p>
            </div>
            <span className="text-xs text-[#9CA3AF]">{filteredDirectory.length} team{filteredDirectory.length !== 1 ? "s" : ""}</span>
          </div>

          {loading ? (
            <div className="space-y-2">{[1,2,3].map(i => <div key={i} className="h-14 rounded-lg animate-pulse bg-[#F9FAFB]" />)}</div>
          ) : filteredDirectory.length === 0 ? (
            <div className="py-8 text-center">
              {query
                ? <p className="text-sm text-[#9CA3AF]">No teams match &ldquo;{query}&rdquo;</p>
                : <><Users className="mx-auto h-8 w-8 text-[#D1D5DB] mb-3" /><p className="text-sm text-[#6B7280]">No teams yet. Be the first to create one!</p></>
              }
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#F3F6FB]">
              <div className="grid grid-cols-12 gap-3 border-b border-[#F3F6FB] bg-[#F9FAFB] px-5 py-3 text-xs font-semibold text-[#9CA3AF] uppercase tracking-wide">
                <div className="col-span-4">Team</div>
                <div className="col-span-3">Members</div>
                <div className="col-span-3">Description</div>
                <div className="col-span-2 text-right">Created</div>
              </div>
              {filteredDirectory.map((t, i) => (
                <div key={t.id} className={cn("grid w-full grid-cols-12 items-center gap-3 px-5 py-4 text-sm hover:bg-[#F9FAFB] transition-colors", i > 0 && "border-t border-[#F9FAFB]")}>
                  <div className="col-span-4 flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length] }}>
                      {t.name.charAt(0)}
                    </div>
                    <span className="font-medium text-[#1F2937] truncate">{t.name}</span>
                  </div>
                  <div className="col-span-3 flex items-center gap-1">
                    {t.members && t.members.length > 0 ? (
                      <>
                        {t.members.slice(0, 4).map((m, idx) => (
                          <div key={m.userId} title={m.userName ?? m.userId}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white ring-1 ring-white"
                            style={{ backgroundColor: AVATAR_COLORS[idx % AVATAR_COLORS.length] }}>
                            {initials(m.userName)}
                          </div>
                        ))}
                        {(t._count?.members ?? 0) > 4 && <span className="ml-1 text-[11px] text-[#9CA3AF]">+{(t._count?.members ?? 0) - 4}</span>}
                      </>
                    ) : (
                      <span className="text-xs text-[#9CA3AF]">{t._count?.members ?? 1} member{(t._count?.members ?? 1) !== 1 ? "s" : ""}</span>
                    )}
                  </div>
                  <div className="col-span-3 text-[#9CA3AF] text-xs truncate">{t.description ?? "—"}</div>
                  <div className="col-span-2 text-right text-[#9CA3AF] text-xs">{timeAgo(t.createdAt)}</div>
                </div>
              ))}
            </div>
          )}
        </motion.section>
      </motion.div>
    </>
  );
}
