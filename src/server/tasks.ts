import { randomUUID } from "node:crypto";
import { initTRPC, TRPCError } from "@trpc/server";
import { z } from "zod";
import { taskFields } from "../tasks/fields";

type Task = {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
};

export function createTaskStore() {
  return { entries: new Map<string, { task: Task; sequence: number }>(), sequence: 0 };
}

const processState = globalThis as typeof globalThis & {
  bratpadTasks?: ReturnType<typeof createTaskStore>;
};

// Next.js can bundle the page and API separately within one Node.js process.
export const tasks = (processState.bratpadTasks ??= createTaskStore());

const t = initTRPC.context<{ tasks: ReturnType<typeof createTaskStore> }>().create({
  isDev: false,
});
const taskId = z.object({ id: z.uuid() });

function requireTask(store: ReturnType<typeof createTaskStore>, id: string) {
  const entry = store.entries.get(id);
  if (!entry) throw new TRPCError({ code: "NOT_FOUND", message: "Task not found." });
  return entry;
}

export const appRouter = t.router({
  list: t.procedure.input(z.object({ cursor: z.int().positive().optional() }).optional())
    .query(({ ctx, input }) => {
      const pageSize = 10;
      const cursor = input?.cursor ?? Infinity;
      // The sequence stays valid even if a task at the page boundary is deleted.
      const page = Array.from(ctx.tasks.entries.values()).reverse()
        .filter(({ sequence }) => sequence < cursor)
        .slice(0, pageSize + 1);
      const visible = page.slice(0, pageSize);
      return {
        items: visible.map(({ task }) => task),
        nextCursor: page.length > pageSize ? visible[pageSize - 1].sequence : null,
      };
    }),
  get: t.procedure.input(taskId).query(({ ctx, input }) => requireTask(ctx.tasks, input.id).task),
  create: t.procedure.input(taskFields).mutation(({ ctx, input }) => {
    const task = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
    ctx.tasks.entries.set(task.id, { task, sequence: ++ctx.tasks.sequence });
    return task;
  }),
  update: t.procedure.input(taskId.extend(taskFields.shape)).mutation(({ ctx, input }) => {
    const { id, title, description } = input;
    const entry = requireTask(ctx.tasks, id);
    const task = { ...entry.task, title, description };
    ctx.tasks.entries.set(id, { ...entry, task });
    return task;
  }),
  delete: t.procedure.input(taskId).mutation(({ ctx, input }) => {
    requireTask(ctx.tasks, input.id);
    ctx.tasks.entries.delete(input.id);
  }),
});

export type AppRouter = typeof appRouter;
export const taskCaller = appRouter.createCaller({ tasks });
