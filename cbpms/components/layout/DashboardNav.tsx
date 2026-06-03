"use client";

import { Search, Users, FolderKanban, CheckSquare, Loader2, Building2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { NotificationDropdown } from "@/components/ui/notification-dropdown";

const PAGE_TITLES: Record<string, string> = {
  "/dashboard":             "Dashboard Overview",
  "/dashboard/projects":    "Projects",
  "/dashboard/teams":       "Teams",
  "/dashboard/messenger":   "Messenger",
  "/dashboard/tasks":       "Tasks",
  "/dashboard/analytics":   "Analytics",
  "/dashboard/settings":    "Settings",
  "/dashboard/admin":       "Admin Dashboard",
  "/dashboard/admin/users": "User Management",
  "/dashboard/admin/logs":  "System Logs",
  "/dashboard/search":      "Search Results",
};

interface SearchUser    { id: string; name: string | null; email: string; role: string; regNo: string | null; staffId: string | null }
interface SearchProject { id: string; name: string; status: string; progress: number; visibility: string; createdById: string }
interface SearchTask    { id: string; title: string; status: string; priority: string; projectId: string | null }

interface SearchResults {
  users: SearchUser[];
  projects: SearchProject[];
  tasks: SearchTask[];
}

const EMPTY: SearchResults = { users: [], projects: [], tasks: [] };

export function DashboardNav({ className }: { className?: string }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const router   = useRouter();

  const [searchVal, setSearchVal] = useState("");
  const [results,   setResults]   = useState<SearchResults>(EMPTY);
  const [loading,   setLoading]   = useState(false);
  const [open,      setOpen]      = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);

  const userEmail = session?.user?.email ?? "";
  const userName  = session?.user?.name ?? userEmail.split("@")[0];
  const initials  = userName
    ? userName.trim().split(/\s+/).map((s: string) => s[0]?.toUpperCase() ?? "").slice(0, 2).join("")
    : "U";

  const pageTitle = PAGE_TITLES[pathname] ?? "Dashboard";

  // ── Debounced live search (300ms) ──────────────────────────────
  useEffect(() => {
    const term = searchVal.trim();
    if (!term) {
      setResults(EMPTY);
      setLoading(false);
      return;
    }
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (res.ok) {
          const data = await res.json() as SearchResults;
          setResults({
            users:    data.users    ?? [],
            projects: data.projects ?? [],
            tasks:    data.tasks    ?? [],
          });
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") console.error("[nav search]", err);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [searchVal]);

  // ── Close dropdown on outside click ────────────────────────────
  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  // ── Close dropdown after navigating ────────────────────────────
  useEffect(() => { setOpen(false); }, [pathname]);

  function submitSearch() {
    const term = searchVal.trim();
    if (!term) return;
    setOpen(false);
    router.push(`/dashboard/search?q=${encodeURIComponent(term)}`);
  }

  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      submitSearch();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  function go(href: string) {
    setOpen(false);
    setSearchVal("");
    router.push(href);
  }

  const term       = searchVal.trim();
  const totalHits  = results.users.length + results.projects.length + results.tasks.length;
  const showDrop   = open && term.length > 0;
  const topUsers   = results.users.slice(0, 3);
  const topProjs   = results.projects.slice(0, 3);
  const topTasks   = results.tasks.slice(0, 3);

  return (
    <header className={cn(
      "sticky top-0 z-30 flex h-16 items-center justify-between px-6",
      "bg-white/90 dark:bg-gray-900/80 backdrop-blur-md",
      "border-b border-gray-200 dark:border-gray-700",
      className
    )}>
      {/* Left: mobile brand + desktop page title */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex md:hidden items-center gap-2.5 shrink-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#003A8F]">
            <Building2 className="h-4 w-4 text-white" />
          </div>
          <span className="text-sm font-bold text-[#003A8F] dark:text-blue-400">SRM IST</span>
        </div>
        <div className="hidden md:block">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{pageTitle}</h2>
        </div>
      </div>

      {/* Center: search */}
      <div ref={wrapRef} className="relative flex flex-1 max-w-sm mx-4 md:mx-6">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
          {loading && (
            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-gray-500 dark:text-gray-400" />
          )}
          <input
            type="text"
            value={searchVal}
            onChange={e => { setSearchVal(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search projects, tasks, users…"
            className="h-9 w-full rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 pl-9 pr-9 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 outline-none transition-all focus:border-[#003A8F] dark:focus:border-blue-500 focus:ring-2 focus:ring-[#003A8F]/15 dark:focus:ring-blue-500/25"
          />
        </div>

        {/* ── Live results dropdown ─────────────────────────────── */}
        {showDrop && (
          <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-lg overflow-hidden">
            {loading && totalHits === 0 && (
              <div className="p-4 text-center text-xs text-gray-500 dark:text-gray-400">Searching…</div>
            )}

            {!loading && totalHits === 0 && (
              <div className="p-6 text-center">
                <Search className="mx-auto h-6 w-6 text-gray-300 dark:text-gray-600 mb-2" />
                <p className="text-xs font-medium text-gray-600 dark:text-gray-300">No results for &ldquo;{term}&rdquo;</p>
                <p className="mt-0.5 text-[10px] text-gray-500 dark:text-gray-400">Try a different name, email, or ID</p>
              </div>
            )}

            {totalHits > 0 && (
              <div className="max-h-[60vh] overflow-y-auto">
                {topUsers.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <Users className="h-3 w-3" /> Users
                    </div>
                    {topUsers.map(u => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => go(`/dashboard/search?q=${encodeURIComponent(term)}`)}
                        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#003A8F] text-[10px] font-bold text-white">
                          {(u.name ?? u.email).slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">{u.name ?? u.email}</p>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{u.email}</p>
                        </div>
                        <span className="text-[9px] font-semibold uppercase text-gray-600 dark:text-gray-300">{u.role}</span>
                      </button>
                    ))}
                  </div>
                )}

                {topProjs.length > 0 && (
                  <div className="border-t border-gray-200 dark:border-gray-700 p-2">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <FolderKanban className="h-3 w-3" /> Projects
                    </div>
                    {topProjs.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => go(`/dashboard/projects`)}
                        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E6F0FF] dark:bg-blue-900/40 text-[10px] font-bold text-[#003A8F] dark:text-blue-300">
                          {p.name.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">{p.name}</p>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400">{p.status} · {p.progress}%</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {topTasks.length > 0 && (
                  <div className="border-t border-gray-200 dark:border-gray-700 p-2">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                      <CheckSquare className="h-3 w-3" /> Tasks
                    </div>
                    {topTasks.map(t => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => go(`/dashboard/tasks`)}
                        className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
                      >
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
                          <CheckSquare className="h-3.5 w-3.5 text-gray-600 dark:text-gray-300" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">{t.title}</p>
                          <p className="text-[10px] text-gray-500 dark:text-gray-400">{t.status} · {t.priority}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={submitSearch}
                  className="w-full border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-4 py-2.5 text-center text-[11px] font-semibold text-[#003A8F] dark:text-blue-400 hover:bg-[#E6F0FF] dark:hover:bg-blue-900/30"
                >
                  View all {totalHits} result{totalHits !== 1 ? "s" : ""} →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: notifications + user */}
      <div className="flex items-center gap-3 shrink-0">
        <NotificationDropdown />
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#003A8F] text-xs font-bold text-white">
            {initials}
          </div>
          <div className="hidden lg:block min-w-0">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100 max-w-[9rem] truncate leading-tight">
              {userName || "Account"}
            </p>
            <p className="text-[10px] text-gray-600 dark:text-gray-400 max-w-[9rem] truncate">{userEmail}</p>
          </div>
        </div>
      </div>
    </header>
  );
}