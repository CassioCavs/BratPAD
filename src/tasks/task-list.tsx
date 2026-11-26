"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "./client";
import { isTaskMissing, operationError } from "./fields";
import type { AppRouter } from "../server/tasks";
import type { inferRouterOutputs } from "@trpc/server";

type TaskPage = inferRouterOutputs<AppRouter>["list"];
type Task = TaskPage["items"][number];

export function TaskList({ initialPage }: { initialPage: TaskPage }) {
  const [tasks, setTasks] = useState(initialPage.items);
  const [cursor, setCursor] = useState(initialPage.nextCursor);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const sentinel = useRef<HTMLDivElement>(null);
  const pageRequest = useRef(false);
  const deletedIds = useRef(new Set<string>());
  const [deletingId, setDeletingId] = useState<string>();
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const busy = useRef(false);
  const focusTarget = useRef<HTMLElement>(null);
  const saved = useSearchParams().get("saved");
  const saveMessage = saved === "created" ? "Task created." : saved === "updated" ? "Task updated." : "";

  const loadMore = useCallback(async () => {
    if (cursor === null || pageRequest.current) return;
    pageRequest.current = true;
    setLoading(true);
    setLoadError("");
    try {
      const page = await api.list.query({ cursor });
      setTasks((current) => {
        const existing = new Set(current.map(({ id }) => id));
        return [...current, ...page.items.filter(({ id }) => !existing.has(id) && !deletedIds.current.has(id))];
      });
      setCursor(page.nextCursor);
    } catch {
      setLoadError("Could not load more tasks. Try again.");
    } finally {
      pageRequest.current = false;
      setLoading(false);
    }
  }, [cursor]);

  useEffect(() => {
    const target = sentinel.current;
    if (!target || loading || loadError || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void loadMore();
    }, { rootMargin: "0px 0px 120px 0px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [loadMore, loadError, loading]);

  async function deleteTask(task: Task) {
    if (busy.current || !window.confirm(`Delete “${task.title}”?`)) return;
    busy.current = true;
    setDeletingId(task.id);
    setSuccess("");
    setError("");
    try {
      await api.delete.mutate({ id: task.id });
      deletedIds.current.add(task.id);
      setTasks((current) => current.filter(({ id }) => id !== task.id));
      setSuccess("Task deleted.");
      focusTarget.current?.focus();
    } catch (error) {
      if (isTaskMissing(error)) {
        deletedIds.current.add(task.id);
        setTasks((current) => current.filter(({ id }) => id !== task.id));
        focusTarget.current?.focus();
      }
      setError(operationError(error, "Could not delete the task. Try again."));
    } finally {
      setDeletingId(undefined);
      busy.current = false;
    }
  }

  return (
    <section ref={focusTarget} tabIndex={-1} aria-labelledby="task-heading">
      <p role="status" className="empty:hidden mb-4 text-sm font-medium text-accent">{success || (!error && !deletingId && saveMessage) || ""}</p>
      {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
      {tasks.length === 0 && cursor === null ? (
        <div className="rounded border border-line bg-white px-6 py-12">
          <h2 className="text-xl font-semibold">No tasks yet</h2>
          <p className="mt-2 text-muted">Select New task to add your first task.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line rounded border border-line bg-white">
          {tasks.map((task) => (
            <li key={task.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:justify-between sm:gap-6">
              <div className="min-w-0 wrap-anywhere">
                <h2 className="font-semibold">{task.title}</h2>
                {task.description && <p className="mt-1 whitespace-pre-wrap text-muted">{task.description}</p>}
                <time dateTime={task.createdAt} className="mt-2 block text-sm text-muted">Created {task.createdAt.slice(0, 10)} UTC</time>
              </div>
              <div className="flex shrink-0 items-start gap-1">
                <Link className="button text-button" href={`/tasks/${task.id}/edit`} aria-label={`Edit ${task.title}`}>Edit</Link>
                <button className="button text-button text-danger" type="button" disabled={!!deletingId} aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task)}>
                  {deletingId === task.id ? "Deleting…" : "Delete"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {cursor !== null && (
        <div ref={sentinel} className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="button secondary" disabled={loading} onClick={loadMore}>
            {loading ? "Loading more…" : "Load more"}
          </button>
          {loadError && <p role="alert" className="text-sm text-danger">{loadError}</p>}
        </div>
      )}
    </section>
  );
}
