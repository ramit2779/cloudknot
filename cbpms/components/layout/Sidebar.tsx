"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutDashboard, FolderKanban, Users, MessageSquare,
  CheckSquare, BarChart3, Settings, LogOut, ShieldCheck,
  Building2,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { signOut } from "next-auth/react";

const NAV_ITEMS = [
  { label: "Overview",   href: siteConfig.links.overview,  icon: LayoutDashboard },
  { label: "Projects",   href: siteConfig.links.projects,  icon: FolderKanban    },
  { label: "Teams",      href: siteConfig.links.teams,     icon: Users           },
  { label: "Messenger",  href: siteConfig.links.messenger, icon: MessageSquare   },
  { label: "Tasks",      href: siteConfig.links.tasks,     icon: CheckSquare     },
  { label: "Analytics",  href: siteConfig.links.analytics, icon: BarChart3       },
  { label: "Settings",   href: siteConfig.links.settings,  icon: Settings        },
];

const ADMIN_ITEM = { label: "Admin Panel", href: "/dashboard/admin", icon: ShieldCheck };

export function Sidebar({ className }: { className?: string }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const items = isAdmin ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;

  return (
    <aside className={cn(
      "fixed left-0 top-0 z-40 hidden md:flex h-screen w-60 flex-col",
      "bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700",
      className
    )}>
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-gray-200 dark:border-gray-700 px-5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#003A8F]">
          <Building2 className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#003A8F] dark:text-blue-400 leading-tight">SRM IST KTR</p>
          <p className="text-[10px] text-gray-600 dark:text-gray-400 leading-tight truncate">CloudKnot Portal</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex flex-1 flex-col overflow-y-auto py-4 px-3 gap-0.5">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">
          Navigation
        </p>

        {items.map(item => {
          const isActive =
            pathname === item.href ||
            (item.href !== siteConfig.links.overview && pathname.startsWith(item.href));
          const Icon = item.icon;
          const isAdminItem = item.href === "/dashboard/admin";

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                isActive
                  ? isAdminItem
                    ? "bg-[#EDE9FE] text-[#5B21B6] dark:bg-violet-500/15 dark:text-violet-300"
                    : "bg-[#E6F0FF] text-[#003A8F] dark:bg-blue-500/15 dark:text-blue-300"
                  : isAdminItem
                    ? "text-gray-600 dark:text-gray-300 hover:bg-[#F5F3FF] dark:hover:bg-violet-500/10 hover:text-[#5B21B6] dark:hover:text-violet-300"
                    : "text-gray-700 dark:text-gray-300 hover:bg-[#F0F4FA] dark:hover:bg-gray-800 hover:text-[#003A8F] dark:hover:text-blue-300"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              {isActive && (
                <span className={cn(
                  "ml-auto h-1.5 w-1.5 rounded-full shrink-0",
                  isAdminItem ? "bg-[#5B21B6] dark:bg-violet-400" : "bg-[#003A8F] dark:bg-blue-400"
                )} />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="shrink-0 border-t border-gray-200 dark:border-gray-700 p-3">
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 dark:text-gray-300 transition-all hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-600 dark:hover:text-red-400"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
