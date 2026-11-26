"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { z } from "zod";
import { api } from "./client";
import { operationError, taskFields } from "./fields";

export function TaskForm({ task }: { task?: { id: string; title: string; description?: string } }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [errors, setErrors] = useState<{ title?: string; description?: string; operation?: string }>({});
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const titleField = useRef<HTMLInputElement>(null);
  const descriptionField = useRef<HTMLTextAreaElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const parsed = taskFields.safeParse({ title, description });
    if (!parsed.success) {
      const fields = z.flattenError(parsed.error).fieldErrors;
      setErrors({ title: fields.title?.[0], description: fields.description?.[0] });
      (fields.title ? titleField : descriptionField).current?.focus();
      return;
    }
    busy.current = true;
    setPending(true);
    setErrors({});
    try {
      if (task) await api.update.mutate({ id: task.id, ...parsed.data });
      else await api.create.mutate(parsed.data);
      // Reload the list from SSR after a successful mutation.
      window.location.assign(task ? "/?saved=updated" : "/?saved=created");
    } catch (error) {
      setErrors({ operation: operationError(error, "Could not save the task. Try again.") });
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link className="mb-4 inline-flex min-h-11 items-center text-sm font-medium text-accent hover:underline" href="/">Back to tasks</Link>
      <h1 className="mb-7">{task ? "Edit task" : "New task"}</h1>
      <form method="post" noValidate onSubmit={submit} className="grid gap-5 rounded border border-line bg-white p-5 sm:p-7">
        <div>
          <label htmlFor="title" className="mb-2 block font-semibold">Title</label>
          <input ref={titleField} className="field" id="title" name="title" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} aria-invalid={!!errors.title} aria-describedby={errors.title ? "title-error" : undefined} />
          {errors.title && <p role="alert" id="title-error" className="mt-2 text-sm text-danger">{errors.title}</p>}
        </div>
        <div>
          <label htmlFor="description" className="mb-2 block font-semibold">Description <span className="text-sm font-normal text-muted">(optional)</span></label>
          <textarea ref={descriptionField} className="field min-h-32" id="description" name="description" maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} aria-invalid={!!errors.description} aria-describedby={errors.description ? "description-error" : undefined} />
          {errors.description && <p role="alert" id="description-error" className="mt-2 text-sm text-danger">{errors.description}</p>}
        </div>
        {errors.operation && <p role="alert" className="text-sm text-danger">{errors.operation}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="button primary" disabled={pending}>{pending ? "Saving..." : task ? "Save changes" : "Create task"}</button>
          <Link className="button secondary" href="/">Cancel</Link>
        </div>
      </form>
    </div>
  );
}