"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function MarketingHomePage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-24 sm:py-32">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-10"
      >
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          {siteConfig.name}
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          {siteConfig.description}. Manage projects, teams, and deliverables in
          one place.
        </p>
        <div className="flex gap-4">
          <Link
            href={`${siteConfig.links.login}?callbackUrl=${encodeURIComponent(
              siteConfig.links.dashboard
            )}`}
            className="rounded-2xl bg-foreground px-6 py-3 text-sm font-medium text-primary-foreground shadow-soft transition-shadow hover:shadow-soft-lg"
          >
            Go to Dashboard
          </Link>
          <Link
            href={siteConfig.links.login}
            className="rounded-2xl border border-border bg-card px-6 py-3 text-sm font-medium text-foreground shadow-soft transition-shadow hover:shadow-soft-lg"
          >
            Sign in
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

