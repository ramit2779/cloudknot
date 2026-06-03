"use client";

import { motion } from "framer-motion";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { CheckCircle2, TrendingUp, Zap, Users, ChevronDown } from "lucide-react";

const fadeUp  = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 } };
const stagger = { animate: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };

const monthlyData = [
  { month: "Jan", created: 45, completed: 38 },
  { month: "Feb", created: 62, completed: 55 },
  { month: "Mar", created: 58, completed: 48 },
  { month: "Apr", created: 74, completed: 68 },
  { month: "May", created: 55, completed: 50 },
  { month: "Jun", created: 88, completed: 79 },
  { month: "Jul", created: 71, completed: 65 },
  { month: "Aug", created: 95, completed: 88 },
  { month: "Sep", created: 82, completed: 76 },
  { month: "Oct", created: 78, completed: 70 },
  { month: "Nov", created: 91, completed: 84 },
  { month: "Dec", created: 68, completed: 62 },
];

const categoryData = [
  { name: "Web Dev", value: 35, color: "#003A8F" },
  { name: "Mobile",  value: 25, color: "#0056D2" },
  { name: "API",     value: 20, color: "#0891B2" },
  { name: "Design",  value: 12, color: "#059669" },
  { name: "Other",   value:  8, color: "#D97706" },
];

const topProjects = [
  { name: "Platform API v2",      status: "On track",    statusColor: "#059669", statusBg: "#D1FAE5", progress: 72, progressColor: "#059669", tasks: 34, team: 5 },
  { name: "Mobile App Redesign",  status: "In progress", statusColor: "#0056D2", statusBg: "#DBEAFE", progress: 45, progressColor: "#0056D2", tasks: 28, team: 3 },
  { name: "Q4 Marketing",         status: "Almost done", statusColor: "#003A8F", statusBg: "#E6F0FF", progress: 90, progressColor: "#003A8F", tasks: 18, team: 4 },
  { name: "Infra Migration",      status: "Just started",statusColor: "#D97706", statusBg: "#FEF3C7", progress: 28, progressColor: "#D97706", tasks: 42, team: 6 },
];

const kpiCards = [
  { label: "Total Tasks",      value: "284",    change: "+12%",  positive: true,  icon: CheckCircle2, iconColor: "#003A8F", iconBg: "#E6F0FF" },
  { label: "Completion Rate",  value: "78%",    change: "+5%",   positive: true,  icon: TrendingUp,   iconColor: "#059669", iconBg: "#D1FAE5" },
  { label: "Avg Velocity",     value: "32 pts", change: "+8%",   positive: true,  icon: Zap,          iconColor: "#0891B2", iconBg: "#CFFAFE" },
  { label: "Active Members",   value: "28",     change: "Stable",positive: null,  icon: Users,        iconColor: "#D97706", iconBg: "#FEF3C7" },
];

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 shadow-md">
      <p className="text-xs text-[#6B7280] mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.name} className="text-xs font-medium" style={{ color: p.color }}>
          {p.name}: <span className="text-[#1F2937]">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <motion.div variants={stagger} initial="initial" animate="animate" className="space-y-6">

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Analytics</h1>
          <p className="mt-1 text-sm text-gray-400">Advanced insights across all projects</p>
        </div>
        <div className="flex items-center gap-2">
          {["This Year", "All Projects", "All Teams"].map(label => (
            <button key={label} type="button"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#6B7280] hover:border-[#003A8F]/40 hover:text-[#003A8F] hover:bg-[#E6F0FF] transition-all">
              {label}<ChevronDown className="h-3 w-3" />
            </button>
          ))}
        </div>
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map(card => {
          const Icon = card.icon;
          return (
            <motion.div key={card.label} variants={fadeUp} className="card-dark rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: card.iconBg }}>
                  <Icon className="h-4 w-4" style={{ color: card.iconColor }} />
                </div>
                <span className="rounded-md px-2 py-0.5 text-xs font-semibold"
                  style={{
                    color:       card.positive === true ? "#059669" : card.positive === false ? "#DC2626" : "#6B7280",
                    background:  card.positive === true ? "#D1FAE5" : card.positive === false ? "#FEE2E2" : "#F3F4F6",
                  }}>
                  {card.change}
                </span>
              </div>
              <p className="text-2xl font-bold text-[#1F2937]">{card.value}</p>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">{card.label}</p>
            </motion.div>
          );
        })}
      </div>

      {/* Bar Chart + Pie */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#374151]">Monthly Trends</h3>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">Tasks created vs completed</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#003A8F]" /><span className="text-xs text-[#6B7280]">Created</span></div>
              <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#059669]" /><span className="text-xs text-[#6B7280]">Completed</span></div>
            </div>
          </div>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 5, right: 5, bottom: 0, left: -20 }} barGap={2} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: "#9CA3AF", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#9CA3AF", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,58,143,0.04)" }} />
                <Bar dataKey="created"   name="Created"   fill="#003A8F" radius={[4,4,0,0]} fillOpacity={0.85} />
                <Bar dataKey="completed" name="Completed" fill="#059669" radius={[4,4,0,0]} fillOpacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#374151]">Category Breakdown</h3>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">Projects by type</p>
          </div>
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value" strokeWidth={0}>
                  {categoryData.map(entry => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const p = payload[0];
                  return (
                    <div className="rounded-lg bg-white border border-[#E5E7EB] px-3 py-2 shadow-md">
                      <p className="text-xs font-medium text-[#1F2937]">{p.name}: {p.value}%</p>
                    </div>
                  );
                }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 space-y-2">
            {categoryData.map(item => (
              <div key={item.name} className="flex items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="flex-1 text-xs text-[#6B7280]">{item.name}</span>
                <span className="text-xs font-medium text-[#1F2937]">{item.value}%</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Heatmap + Top Projects */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6 lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-[#374151]">Activity Heatmap</h3>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">Commits &amp; tasks per week</p>
          </div>
          <div className="flex gap-1 flex-wrap">
            {Array.from({ length: 52 }).map((_, week) => (
              <div key={week} className="flex flex-col gap-1">
                {Array.from({ length: 7 }).map((_, day) => {
                  const intensity = Math.random();
                  let bg = "#F3F6FB";
                  if (intensity > 0.8) bg = "#003A8F";
                  else if (intensity > 0.6) bg = "#0056D2";
                  else if (intensity > 0.4) bg = "#93C5FD";
                  else if (intensity > 0.2) bg = "#DBEAFE";
                  return <div key={day} className="h-2.5 w-2.5 rounded-sm" style={{ background: bg }} />;
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs text-[#9CA3AF]">Less</span>
            {["#DBEAFE","#93C5FD","#0056D2","#003A8F"].map((color, i) => (
              <div key={i} className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />
            ))}
            <span className="text-xs text-[#9CA3AF]">More</span>
          </div>
        </motion.div>

        <motion.div variants={fadeUp} className="card-dark rounded-xl p-6 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#374151]">Top Projects</h3>
            <button type="button" className="text-xs font-medium text-[#003A8F] hover:text-[#0056D2] transition-colors">View all →</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#F3F6FB]">
                  <th className="pb-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wide">Project</th>
                  <th className="pb-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="pb-3 text-left text-xs font-semibold text-[#9CA3AF] uppercase tracking-wide">Progress</th>
                  <th className="pb-3 text-right text-xs font-semibold text-[#9CA3AF] uppercase tracking-wide">Tasks</th>
                  <th className="pb-3 text-right text-xs font-semibold text-[#9CA3AF] uppercase tracking-wide">Team</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F9FAFB]">
                {topProjects.map(project => (
                  <tr key={project.name}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-[#1F2937] text-sm">{project.name}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-md px-2 py-1 text-xs font-semibold" style={{ color: project.statusColor, background: project.statusBg }}>
                        {project.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 rounded-full bg-[#E5E7EB]">
                          <div className="h-full rounded-full" style={{ width: `${project.progress}%`, backgroundColor: project.progressColor }} />
                        </div>
                        <span className="text-xs font-medium text-[#6B7280]">{project.progress}%</span>
                      </div>
                    </td>
                    <td className="py-3 text-right text-sm font-medium text-[#1F2937]">{project.tasks}</td>
                    <td className="py-3 text-right">
                      <div className="flex items-center justify-end gap-0.5">
                        {Array.from({ length: Math.min(project.team, 4) }).map((_, i) => (
                          <div key={i} className="flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                            style={{ backgroundColor: `hsl(${210 + i * 20}, 70%, 45%)`, marginLeft: i > 0 ? "-4px" : "0" }}>
                            {String.fromCharCode(65 + i)}
                          </div>
                        ))}
                        {project.team > 4 && <span className="ml-1 text-xs text-[#9CA3AF]">+{project.team - 4}</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

    </motion.div>
  );
}
