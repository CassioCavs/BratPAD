import { z } from "zod";

export const taskFields = z.object({
  title: z.string().trim().min(1, "Enter a title.").max(120, "Use 120 characters or fewer."),
  description: z.string().trim().max(2000, "Use 2,000 characters or fewer.").optional()
    .transform((value) => value || undefined),
});

export function isTaskMissing(error: unknown) {
  return error instanceof Error && "data" in error &&
    (error.data as { code?: string } | undefined)?.code === "NOT_FOUND";
}

export function operationError(error: unknown, fallback: string) {
  return isTaskMissing(error)
    ? "This task no longer exists."
    : fallback;
}