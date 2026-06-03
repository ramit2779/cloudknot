"use client";

// ─────────────────────────────────────────────────────────────
//  useStats
//  Fetches dashboard statistics once on mount.
//  Returns typed StatsResponse + loading/error states.
// ─────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";
import type { StatsResponse } from "@/types";

interface UseStatsReturn {
  stats:   StatsResponse | null;
  loading: boolean;
  error:   string | null;
}

export function useStats(): UseStatsReturn {
  const [stats,   setStats]   = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchStats() {
      setLoading(true);
      setError(null);
      try {
        const res  = await fetch("/api/stats");
        const data = await res.json() as StatsResponse | { error: string };
        if (!res.ok) throw new Error((data as { error: string }).error ?? "Failed to load stats");
        if (!cancelled) setStats(data as StatsResponse);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchStats();
    return () => { cancelled = true; };
  }, []);

  return { stats, loading, error };
}
