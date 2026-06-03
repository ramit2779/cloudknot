"use client";

import { useEffect, useState } from "react";
import type { UserProfile } from "@/types";

interface UseUsersReturn {
  users:   UserProfile[];
  loading: boolean;
  error:   string | null;
}

export function useUsers(query?: string): UseUsersReturn {
  const [all,     setAll]     = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/users")
      .then(async (res) => {
        const data: unknown = await res.json();

        if (!cancelled) {
          if (!res.ok) {
            // API returned an error — log it and set empty
            const msg = (data as { error?: string })?.error ?? `HTTP ${res.status}`;
            console.error("[useUsers] API error:", msg);
            setError(msg);
            setAll([]);
          } else if (Array.isArray(data)) {
            setAll(data as UserProfile[]);
          } else {
            console.error("[useUsers] unexpected response shape:", data);
            setAll([]);
          }
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          console.error("[useUsers] fetch failed:", err);
          setError("Failed to load users");
          setAll([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, []); // fetch once on mount

  // Filter client-side — avoids a server round-trip per keystroke
  const q = query?.trim().toLowerCase() ?? "";
  const users = q
    ? all.filter(
        (u) =>
          (u.name ?? "").toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      )
    : all;

  return { users, loading, error };
}
