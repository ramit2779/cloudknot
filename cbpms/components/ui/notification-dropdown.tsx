"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, GitCommit, UserPlus, FolderPlus, AlertCircle, MessageSquare, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

type NotifType = "task" | "project" | "team" | "alert" | "comment" | "system";

interface Notification {
  id: string; type: NotifType; message: string; sub?: string; time: string; read: boolean;
}

const INITIAL: Notification[] = [
  { id: "1", type: "task",    message: "New task assigned to you",         sub: "API Documentation · Sprint 3",          time: "2 min ago",  read: false },
  { id: "2", type: "project", message: "Project created successfully",     sub: "AI Dashboard System",                   time: "18 min ago", read: false },
  { id: "3", type: "task",    message: "Task marked as complete",          sub: "Security Audit · by Darshit K.",        time: "1 hr ago",   read: false },
  { id: "4", type: "team",    message: "Meera I. joined Team Orion",       sub: "3 members now",                         time: "3 hrs ago",  read: false },
  { id: "5", type: "comment", message: "Jashanveer commented on a task",   sub: "Mobile App Redesign · 'Looks good!'",  time: "5 hrs ago",  read: true  },
  { id: "6", type: "alert",   message: "Sprint deadline approaching",      sub: "Cloud Migration · 2 days left",         time: "Yesterday",  read: true  },
  { id: "7", type: "system",  message: "Weekly summary ready",             sub: "4 projects · 12 tasks completed",      time: "Yesterday",  read: true  },
  { id: "8", type: "task",    message: "Aarav S. moved a task to Done",   sub: "Database Optimization",                 time: "2 days ago", read: true  },
];

const TYPE_CFG: Record<NotifType, { icon: React.ElementType; color: string; bg: string }> = {
  task:    { icon: CheckCheck,    color: "#059669", bg: "#D1FAE5" },
  project: { icon: FolderPlus,    color: "#003A8F", bg: "#E6F0FF" },
  team:    { icon: UserPlus,      color: "#0056D2", bg: "#DBEAFE" },
  alert:   { icon: AlertCircle,   color: "#D97706", bg: "#FEF3C7" },
  comment: { icon: MessageSquare, color: "#0891B2", bg: "#CFFAFE" },
  system:  { icon: Zap,           color: "#7C3AED", bg: "#EDE9FE" },
};

export function NotificationDropdown() {
  const [open,   setOpen]   = useState(false);
  const [notifs, setNotifs] = useState<Notification[]>(INITIAL);
  const containerRef        = useRef<HTMLDivElement>(null);
  const unreadCount         = notifs.filter(n => !n.read).length;

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === "Escape") setOpen(false); }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function toggleOpen() {
    setOpen(prev => !prev);
    if (!open) setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  }

  return (
    <div ref={containerRef} className="relative">
      <button type="button" onClick={toggleOpen} aria-label="Notifications"
        className={cn("relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors",
          open ? "border-[#003A8F]/30 bg-[#E6F0FF] text-[#003A8F]" : "border-[#E5E7EB] bg-white text-[#6B7280] hover:border-[#003A8F]/30 hover:bg-[#E6F0FF] hover:text-[#003A8F]")}>
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute right-1.5 top-1.5 flex h-2 w-2 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#003A8F] opacity-40" />
            <span className="relative h-2 w-2 rounded-full bg-[#003A8F]" />
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[340px] overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#F3F6FB] px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[#1F2937]">Notifications</h3>
              {notifs.length > 0 && (
                <span className="rounded-full bg-[#E6F0FF] px-2 py-0.5 text-[10px] font-semibold text-[#003A8F]">
                  {notifs.length}
                </span>
              )}
            </div>
            {notifs.length > 0 && (
              <button type="button" onClick={() => setNotifs([])}
                className="text-[11px] text-[#9CA3AF] hover:text-[#374151] transition-colors">
                Clear all
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[400px] overflow-y-auto">
            {notifs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#F3F6FB]">
                  <Bell className="h-5 w-5 text-[#D1D5DB]" />
                </div>
                <p className="text-sm font-medium text-[#6B7280]">No notifications</p>
                <p className="mt-1 text-xs text-[#9CA3AF]">You&apos;re all caught up!</p>
              </div>
            ) : (
              <div className="divide-y divide-[#F9FAFB]">
                {notifs.map(n => {
                  const cfg  = TYPE_CFG[n.type];
                  const Icon = cfg.icon;
                  return (
                    <button key={n.id} type="button"
                      className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[#F9FAFB] transition-colors"
                      onClick={() => setNotifs(prev => prev.filter(x => x.id !== n.id))}>
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                        style={{ background: cfg.bg, color: cfg.color }}>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#1F2937] leading-snug">{n.message}</p>
                        {n.sub && <p className="mt-0.5 truncate text-[11px] text-[#6B7280]">{n.sub}</p>}
                        <p className="mt-1 text-[10px] text-[#9CA3AF]">{n.time}</p>
                      </div>
                      {!n.read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#003A8F]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifs.length > 0 && (
            <div className="border-t border-[#F3F6FB] px-4 py-2.5">
              <button type="button"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-[#6B7280] hover:bg-[#F3F6FB] hover:text-[#003A8F] transition-colors">
                <GitCommit className="h-3.5 w-3.5" />View all activity
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
