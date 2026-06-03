"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Eye, EyeOff, GraduationCap, BookOpen, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Role = "student" | "staff";

const ROLE_TABS: { role: Role; label: string; icon: React.ElementType }[] = [
  { role: "student", label: "Student",        icon: GraduationCap },
  { role: "staff",   label: "Teaching Staff", icon: BookOpen      },
];

const inputBase =
  "w-full rounded-md border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none transition-all focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 disabled:opacity-60";

const inputError =
  "border-red-300 focus:border-red-500 focus:ring-red-500/15";

export default function RegisterPage() {
  const router = useRouter();

  const [activeRole, setActiveRole] = useState<Role>("student");
  const [name,       setName]       = useState("");
  const [email,      setEmail]      = useState("");
  const [password,   setPassword]   = useState("");
  const [confirm,    setConfirm]    = useState("");
  const [regNo,      setRegNo]      = useState("");
  const [staffId,    setStaffId]    = useState("");
  const [showPw,     setShowPw]     = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErr,  setFieldErr]  = useState<string | null>(null);
  const [success,   setSuccess]   = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function clearErrors() { setFormError(null); setFieldErr(null); }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearErrors();
    setSuccess(null);

    if (!name.trim())      { setFormError("Please enter your name");       setFieldErr("name");     return; }
    if (!email.trim())     { setFormError("Please enter your SRM email");  setFieldErr("email");    return; }
    if (!email.trim().toLowerCase().endsWith("@srmist.edu.in")) {
      setFormError("Email must end with @srmist.edu.in");                 setFieldErr("email");    return;
    }
    if (password.length < 6) { setFormError("Password must be at least 6 characters"); setFieldErr("password"); return; }
    if (password !== confirm) { setFormError("Passwords do not match");    setFieldErr("confirm");  return; }
    if (activeRole === "student" && !regNo.trim()) {
      setFormError("Registration number is required"); setFieldErr("regNo"); return;
    }
    if (activeRole === "staff" && !staffId.trim()) {
      setFormError("Staff ID is required"); setFieldErr("staffId"); return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/register", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          name:    name.trim(),
          email:   email.trim().toLowerCase(),
          password,
          role:    activeRole,
          regNo:   activeRole === "student" ? regNo.trim()   : undefined,
          staffId: activeRole === "staff"   ? staffId.trim() : undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFormError(data?.error ?? "Failed to create account");
        if (data?.field) setFieldErr(data.field);
        return;
      }

      setSuccess("Account created. Redirecting to sign in…");
      setTimeout(() => router.push("/login"), 1200);
    } catch {
      setFormError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full">
      <div className="rounded-xl bg-white border border-[#E5E7EB] shadow-lg p-8">

        {/* Brand */}
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#003A8F]">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#003A8F] leading-tight">SRM IST KTR</h1>
            <p className="text-xs text-[#6B7280]">CloudKnot — Create your account</p>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-[#1F2937]">Register</h2>
          <p className="mt-1 text-sm text-[#6B7280]">Students and teaching staff can sign up here.</p>
        </div>

        {/* Role tabs */}
        <div className="mb-6 flex gap-1 rounded-lg bg-[#F3F6FB] p-1 border border-[#E5E7EB]">
          {ROLE_TABS.map(({ role, label, icon: Icon }) => (
            <button
              key={role}
              type="button"
              onClick={() => { setActiveRole(role); clearErrors(); }}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-all duration-150",
                activeRole === role
                  ? "bg-[#003A8F] text-white shadow-sm"
                  : "text-[#6B7280] hover:text-[#1F2937]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>

          {formError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {formError}
            </div>
          )}

          {success && (
            <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">Full Name</label>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={e => { setName(e.target.value); if (fieldErr === "name") clearErrors(); }}
              disabled={isLoading}
              className={cn(inputBase, fieldErr === "name" && inputError)}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">SRM Email</label>
            <input
              type="email"
              placeholder="yourname@srmist.edu.in"
              value={email}
              onChange={e => { setEmail(e.target.value); if (fieldErr === "email") clearErrors(); }}
              disabled={isLoading}
              autoComplete="email"
              className={cn(inputBase, fieldErr === "email" && inputError)}
            />
          </div>

          {activeRole === "student" ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">Registration Number</label>
              <input
                type="text"
                placeholder="RA2311003xxxxxx"
                value={regNo}
                onChange={e => { setRegNo(e.target.value); if (fieldErr === "regNo") clearErrors(); }}
                disabled={isLoading}
                className={cn(inputBase, fieldErr === "regNo" && inputError)}
              />
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">Staff ID</label>
              <input
                type="text"
                placeholder="ST0001"
                value={staffId}
                onChange={e => { setStaffId(e.target.value); if (fieldErr === "staffId") clearErrors(); }}
                disabled={isLoading}
                className={cn(inputBase, fieldErr === "staffId" && inputError)}
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">Password</label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                placeholder="At least 6 characters"
                value={password}
                onChange={e => { setPassword(e.target.value); if (fieldErr === "password") clearErrors(); }}
                disabled={isLoading}
                autoComplete="new-password"
                className={cn(inputBase, "pr-12", fieldErr === "password" && inputError)}
              />
              <button
                type="button"
                onClick={() => setShowPw(p => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280] transition-colors"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">Confirm Password</label>
            <input
              type={showPw ? "text" : "password"}
              placeholder="Re-enter password"
              value={confirm}
              onChange={e => { setConfirm(e.target.value); if (fieldErr === "confirm") clearErrors(); }}
              disabled={isLoading}
              autoComplete="new-password"
              className={cn(inputBase, fieldErr === "confirm" && inputError)}
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-md bg-[#003A8F] py-3 text-sm font-semibold text-white transition-all hover:bg-[#0056D2] disabled:opacity-60 disabled:pointer-events-none active:scale-[0.99]"
            >
              {isLoading ? "Creating account…" : "Create account"}
            </button>
          </div>
        </form>

        <p className="mt-5 text-center text-xs text-[#6B7280]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[#003A8F] hover:underline">Sign in</Link>
        </p>

        <div className="mt-5 rounded-md bg-[#F0F4FA] border border-[#E5E7EB] p-3">
          <p className="text-[11px] text-[#6B7280] leading-relaxed">
            <span className="font-semibold text-[#374151]">SRM Institute of Science and Technology</span>
            {" "}· Kattankulathur Campus · All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
