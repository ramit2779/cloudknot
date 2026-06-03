"use client";

// ─────────────────────────────────────────────────────────────
//  useProjects
//  Encapsulates all project data-fetching and mutation logic.
// ─────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import type { Project, CreateProjectInput, UpdateProjectInput } from "@/types";

interface UseProjectsReturn {
  projects:      Project[];
  loading:       boolean;
  error:         string | null;
  createProject: (input: CreateProjectInput) => Promise<Project>;
  updateProject: (id: string, input: UpdateProjectInput) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  refresh:       () => void;
}

export function useProjects(): UseProjectsReturn {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);

  // ── Fetch ────────────────────────────────────────────────────
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res  = await fetch("/api/projects");
      const data = await res.json() as Project[] | { error: string };
      if (!res.ok) throw new Error((data as { error: string }).error ?? "Failed to load projects");
      setProjects(data as Project[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchProjects(); }, [fetchProjects]);

  // ── Create ───────────────────────────────────────────────────
  const createProject = useCallback(async (input: CreateProjectInput): Promise<Project> => {
    const res  = await fetch("/api/projects", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(input),
    });
    const data = await res.json() as Project | { error: string };
    if (!res.ok) throw new Error((data as { error: string }).error ?? "Failed to create project");
    const created = data as Project;
    setProjects(prev => [created, ...prev]);
    return created;
  }, []);

  // ── Update ───────────────────────────────────────────────────
  const updateProject = useCallback(async (id: string, input: UpdateProjectInput): Promise<Project> => {
    const res  = await fetch(`/api/projects/${id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(input),
    });
    const data = await res.json() as Project | { error: string };
    if (!res.ok) throw new Error((data as { error: string }).error ?? "Failed to update project");
    const updated = data as Project;
    setProjects(prev => prev.map(p => (p.id === id ? updated : p)));
    return updated;
  }, []);

  // ── Delete ───────────────────────────────────────────────────
  const deleteProject = useCallback(async (id: string): Promise<void> => {
    const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json() as { error: string };
      throw new Error(data.error ?? "Failed to delete project");
    }
    setProjects(prev => prev.filter(p => p.id !== id));
  }, []);

  return { projects, loading, error, createProject, updateProject, deleteProject, refresh: fetchProjects };
}
