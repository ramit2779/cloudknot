"use client";

import { motion } from "framer-motion";
import { Sun, Moon, LogOut, Users, ClipboardList, Info } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { useToast } from "@/components/ui/toast";
import { useTheme } from "@/components/providers/ThemeProvider";
import { cn } from "@/lib/utils";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };

export default function SettingsPage() {
  const { data: session } = useSession();
  const { toast } = useToast();
  const role  = session?.user.role  ?? "student";
  const email = session?.user.email ?? "—";
  const id    = session?.user.id    ?? "—";

  const { theme, setTheme, mounted } = useTheme();
  const isDark = mounted && theme === "dark";

  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">

      {/* Header */}
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-gray-400">Manage your account and workspace preferences.</p>
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* About you */}
        <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F0FF]">
              <Info className="h-4 w-4 text-[#003A8F]" />
            </div>
            <h2 className="text-sm font-semibold text-[#1F2937]">About you</h2>
          </div>
          <div className="space-y-1">
            {[
              { label: "Role",   value: role === "admin" ? "Admin" : role === "staff" ? "Teaching Staff" : "Student" },
              { label: role === "staff" ? "Staff ID" : "Reg No.", value: id },
              { label: "SRM Mail", value: email },
            ].map(item => (
              <div key={item.label}
                className="flex items-center justify-between py-2.5 border-b border-[#F3F6FB] last:border-0">
                <p className="text-xs text-[#9CA3AF]">{item.label}</p>
                <p className="text-sm font-medium text-[#1F2937]">{item.value}</p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Appearance */}
        <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#CFFAFE] dark:bg-cyan-500/15">
              {isDark
                ? <Moon className="h-4 w-4 text-cyan-300" />
                : <Sun  className="h-4 w-4 text-[#0891B2]" />}
            </div>
            <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Appearance</h2>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400 mb-4" suppressHydrationWarning>
            {isDark ? "Dark" : "Light"} mode is{" "}
            <span className="text-emerald-600 dark:text-emerald-400 font-medium">active</span>.
          </p>
          <div
            role="radiogroup"
            aria-label="Theme"
            className="flex items-center justify-between rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 p-4"
          >
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Theme</p>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Light / Dark toggle</p>
            </div>
            <div className="flex gap-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-1">
              <button
                type="button"
                role="radio"
                aria-checked={!isDark}
                onClick={() => setTheme("light")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                  !isDark
                    ? "bg-[#E6F0FF] text-[#003A8F]"
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                )}
              >
                <Sun className="h-3.5 w-3.5" /> Light
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isDark}
                onClick={() => setTheme("dark")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                  isDark
                    ? "bg-blue-500/15 text-blue-300"
                    : "text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
                )}
              >
                <Moon className="h-3.5 w-3.5" /> Dark
              </button>
            </div>
          </div>
        </motion.section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Team info */}
        <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#D1FAE5]">
              <Users className="h-4 w-4 text-[#059669]" />
            </div>
            <h2 className="text-sm font-semibold text-[#1F2937]">Team information</h2>
          </div>
          <div className="space-y-1">
            {[
              { label: "Team",       value: "CloudKnot Alpha" },
              { label: "Your team role", value: role === "staff" ? "Teacher Guide" : "Team Leader" },
              { label: "Created",    value: "Feb 16, 2026" },
              { label: "Project",    value: "Capstone Planning" },
            ].map(item => (
              <div key={item.label}
                className="flex items-center justify-between py-2.5 border-b border-[#F3F6FB] last:border-0">
                <p className="text-xs text-[#9CA3AF]">{item.label}</p>
                <p className="text-sm font-medium text-[#1F2937]">{item.value}</p>
              </div>
            ))}
          </div>
          <button type="button"
            onClick={() => toast({ title: "Coming soon", description: "Team management will be available in Teams." })}
            className="mt-5 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#6B7280] transition-all hover:border-[#003A8F]/40 hover:text-[#003A8F] hover:bg-[#E6F0FF]">
            Manage team
          </button>
        </motion.section>

        {/* Task info */}
        <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEF3C7]">
              <ClipboardList className="h-4 w-4 text-[#D97706]" />
            </div>
            <h2 className="text-sm font-semibold text-[#1F2937]">Task information</h2>
          </div>
          <p className="text-xs text-[#9CA3AF] mb-4">
            Tasks are <span className="font-medium text-[#6B7280]">available</span>.
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Assigned",  value: "9", color: "#003A8F", bg: "#E6F0FF" },
              { label: "Completed", value: "3", color: "#059669", bg: "#D1FAE5" },
              { label: "Overdue",   value: "1", color: "#DC2626", bg: "#FEE2E2" },
            ].map(item => (
              <div key={item.label} className="rounded-xl border p-4"
                style={{ background: item.bg, borderColor: item.color + "33" }}>
                <p className="text-xs font-medium text-[#6B7280]">{item.label}</p>
                <p className="mt-2 text-2xl font-bold" style={{ color: item.color }}>{item.value}</p>
              </div>
            ))}
          </div>
          <button type="button"
            onClick={() => toast({ title: "Coming soon" })}
            className="mt-5 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#6B7280] transition-all hover:border-[#003A8F]/40 hover:text-[#003A8F] hover:bg-[#E6F0FF]">
            View tasks
          </button>
        </motion.section>
      </div>

      {/* Account actions */}
      <motion.section variants={fadeUp} className="card-dark rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FEE2E2]">
              <LogOut className="h-4 w-4 text-[#DC2626]" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#1F2937]">Account</h2>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">Sign out of your workspace.</p>
            </div>
          </div>
          <button type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-all",
              "bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] hover:bg-[#FCA5A5]/30 hover:border-[#DC2626]/40"
            )}>
            <LogOut className="h-4 w-4" />Log out
          </button>
        </div>
      </motion.section>

    </motion.div>
  );
}
