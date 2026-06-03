"use client";

// ─────────────────────────────────────────────────────────────
//  useTasks
//  Encapsulates all task data-fetching and mutation logic.
//  Components just call the hook — no raw fetch() in UI files.
// ─────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import type { Task, CreateTaskInput, UpdateTaskInput } from "@/types";

interface UseTasksReturn {
  tasks:       Task[];
  loading:     boolean;
  error:       string | null;
  createTask:  (input: CreateTaskInput) => Promise<Task>;
  updateTask:  (id: string, input: UpdateTaskInput) => Promise<Task>;
  deleteTask:  (id: string) => Promise<void>;
  refresh:     () => void;
}

export function useTasks(): UseTasksReturn {
  const [tasks,   setTasks]   = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState<string | null>(null);

  // ── Fetch ────────────────────────────────────────────────────
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res  = await fetch("/api/tasks");
      const data = await res.json() as Task[] | { error: string };
      if (!res.ok) throw new Error((data as { error: string }).error ?? "Failed to load tasks");
      setTasks(data as Task[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void fetchTasks(); }, [fetchTasks]);

  // ── Create ───────────────────────────────────────────────────
  const createTask = useCallback(async (input: CreateTaskInput): Promise<Task> => {
    const res  = await fetch("/api/tasks", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(input),
    });
    const data = await res.json() as Task | { error: string };
    if (!res.ok) throw new Error((data as { error: string }).error ?? "Failed to create task");
    const created = data as Task;
    setTasks(prev => [created, ...prev]);
    return created;
  }, []);

  // ── Update ───────────────────────────────────────────────────
  const updateTask = useCallback(async (id: string, input: UpdateTaskInput): Promise<Task> => {
    const res  = await fetch(`/api/tasks/${id}`, {
      method:  "PATCH",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(input),
    });
    const data = await res.json() as Task | { error: string };
    if (!res.ok) throw new Error((data as { error: string }).error ?? "Failed to update task");
    const updated = data as Task;
    setTasks(prev => prev.map(t => (t.id === id ? updated : t)));
    return updated;
  }, []);

  // ── Delete ───────────────────────────────────────────────────
  const deleteTask = useCallback(async (id: string): Promise<void> => {
    const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json() as { error: string };
      throw new Error(data.error ?? "Failed to delete task");
    }
    setTasks(prev => prev.filter(t => t.id !== id));
  }, []);

  return { tasks, loading, error, createTask, updateTask, deleteTask, refresh: fetchTasks };
}
