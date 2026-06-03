"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { Building2, Eye, EyeOff, GraduationCap, BookOpen, ShieldCheck } from "lucide-react";

type Role = "admin" | "student" | "staff";

const ROLE_TABS: { role: Role; label: string; icon: React.ElementType }[] = [
  { role: "admin",   label: "Admin",          icon: ShieldCheck  },
  { role: "student", label: "Student",        icon: GraduationCap },
  { role: "staff",   label: "Teaching Staff", icon: BookOpen     },
];

const inputBase =
  "w-full rounded-md border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none transition-all focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10 disabled:opacity-60";

function LoginForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl  = searchParams.get("callbackUrl") ?? siteConfig.links.dashboard;

  const [activeRole,    setActiveRole]    = useState<Role>("admin");
  const [adminName,     setAdminName]     = useState("");
  const [email,         setEmail]         = useState("");
  const [password,      setPassword]      = useState("");
  const [showPassword,  setShowPassword]  = useState(false);
  const [error,         setError]         = useState<string | null>(null);
  const [isLoading,     setIsLoading]     = useState(false);

  function switchRole(r: Role) {
    setActiveRole(r);
    setError(null);
    setPassword("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();

    if (activeRole === "admin") {
      if (!adminName || !trimmedEmail || !password) {
        setError("Please fill in all admin fields.");
        return;
      }
    } else {
      if (!trimmedEmail || !password) {
        setError("Please enter your email and password.");
        return;
      }
    }

    setIsLoading(true);
    try {
      const result = await signIn("credentials", {
        email:    trimmedEmail,
        password,
        role:     activeRole,
        redirect: false,
      });

      if (result?.error) {
        // NextAuth surfaces thrown errors from authorize() via result.error
        const msg = result.error === "CredentialsSignin"
          ? "Invalid credentials. Please check your details and try again."
          : result.error;
        setError(msg);
        return;
      }
      if (result?.ok) {
        router.push(callbackUrl);
        router.refresh();
        return;
      }
      setError("Something went wrong. Please try again.");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function renderFields() {
    if (activeRole === "admin") return (
      <>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">Name</label>
          <input type="text" placeholder="Enter your name" value={adminName} onChange={e => setAdminName(e.target.value)} disabled={isLoading} className={inputBase} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">SRM Email</label>
          <input type="email" placeholder="Enter your SRM email" value={email} onChange={e => setEmail(e.target.value)} disabled={isLoading} autoComplete="email" className={inputBase} />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#374151] uppercase tracking-wide">Password</label>
            <span className="text-[11px] font-medium text-[#003A8F]">Secured login</span>
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={isLoading}
              autoComplete="current-password"
              className={cn(inputBase, "pr-12")}
            />
            <button type="button" onClick={() => setShowPassword(p => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280] transition-colors">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </>
    );

    // Student / Staff — email + password (registered accounts only)
    const roleLabel = activeRole === "student" ? "Student" : "Teaching Staff";
    return (
      <>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#374151] uppercase tracking-wide">SRM Email</label>
          <input
            type="email"
            placeholder="Enter your SRM email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            disabled={isLoading}
            autoComplete="email"
            className={inputBase}
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold text-[#374151] uppercase tracking-wide">Password</label>
            <span className="text-[11px] font-medium text-[#003A8F]">{roleLabel} sign-in</span>
          </div>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={isLoading}
              autoComplete="current-password"
              className={cn(inputBase, "pr-12")}
            />
            <button type="button" onClick={() => setShowPassword(p => !p)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280] transition-colors">
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="w-full">
      <div className="rounded-xl bg-white border border-[#E5E7EB] shadow-lg p-8">

        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#003A8F]">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-[#003A8F] leading-tight">SRM IST KTR</h1>
            <p className="text-xs text-[#6B7280]">CloudKnot — Project Management Portal</p>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-xl font-semibold text-[#1F2937]">Sign in to your account</h2>
          <p className="mt-1 text-sm text-[#6B7280]">Select your role and enter your credentials</p>
        </div>

        <div className="mb-6 flex gap-1 rounded-lg bg-[#F3F6FB] p-1 border border-[#E5E7EB]">
          {ROLE_TABS.map(({ role, label, icon: Icon }) => (
            <button
              key={role}
              type="button"
              onClick={() => switchRole(role)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-semibold transition-all duration-150",
                activeRole === role
                  ? "bg-[#003A8F] text-white shadow-sm"
                  : "text-[#6B7280] hover:text-[#1F2937]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {renderFields()}

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-md bg-[#003A8F] py-3 text-sm font-semibold text-white transition-all hover:bg-[#0056D2] disabled:opacity-60 disabled:pointer-events-none active:scale-[0.99]"
            >
              {isLoading ? "Signing in…" : "Sign in"}
            </button>
          </div>
        </form>

        {activeRole !== "admin" && (
          <p className="mt-5 text-center text-xs text-[#6B7280]">
            New user?{" "}
            <Link href="/register" className="font-semibold text-[#003A8F] hover:underline">Create an account</Link>
          </p>
        )}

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

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="w-full rounded-xl bg-white border border-[#E5E7EB] p-8 animate-pulse">
        <div className="mb-7 h-11 w-52 rounded-lg bg-[#E5E7EB]" />
        <div className="mb-6 h-8 w-48 rounded-lg bg-[#E5E7EB]" />
        <div className="mb-6 h-11 w-full rounded-lg bg-[#E5E7EB]" />
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="h-12 w-full rounded-md bg-[#E5E7EB]" />)}
        </div>
        <div className="mt-4 h-12 w-full rounded-md bg-[#E5E7EB]" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
