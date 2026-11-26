import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { appRouter, createTaskStore } from "./tasks";

describe("task procedures", () => {
  let caller: ReturnType<typeof appRouter.createCaller>;

  beforeEach(() => {
    caller = appRouter.createCaller({ tasks: createTaskStore() });
  });

  it("creates a task with a unique ID, normalized fields, and a timestamp", async () => {
    const task = await caller.create({ title: " Review notes ", description: " First draft " });
    expect(task).toMatchObject({ title: "Review notes", description: "First draft" });
    expect(new Date(task.createdAt).toISOString()).toBe(task.createdAt);
    expect((await caller.create({ title: task.title })).id).not.toBe(task.id);
  });

  it.each(["", "   "])("rejects a blank title (%j)", async (title) => {
    await expect(caller.create({ title })).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect((await caller.list()).items).toEqual([]);
  });

  it("allows a task without a description", async () => {
    expect((await caller.create({ title: "Read" })).description).toBeUndefined();
  });

  it("lists the newest task first", async () => {
    const first = await caller.create({ title: "First" });
    const second = await caller.create({ title: "Second" });
    expect((await caller.list()).items).toEqual([second, first]);
  });

  it("updates a task and preserves its creation timestamp", async () => {
    const task = await caller.create({ title: "Draft", description: "Old notes" });
    const updated = await caller.update({ id: task.id, title: "Final", description: " " });
    expect(updated).toEqual({ ...task, title: "Final", description: undefined });
    expect(await caller.get({ id: task.id })).toEqual(updated);
  });

  it("rejects an invalid update without changing the task", async () => {
    const task = await caller.create({ title: "Draft" });
    await expect(caller.update({ id: task.id, title: " " })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
    expect(await caller.get({ id: task.id })).toEqual(task);
  });

  it("deletes a task", async () => {
    const { id } = await caller.create({ title: "Draft" });
    await caller.delete({ id });
    expect((await caller.list()).items).toEqual([]);
    await expect(caller.get({ id })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("reports a missing task on update", async () => {
    await expect(caller.update({ id: randomUUID(), title: "Draft" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("reports a missing task on delete", async () => {
    await expect(caller.delete({ id: randomUUID() })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
  it("continues past a deleted cursor and ignores newly inserted tasks", async () => {
    const created = await Promise.all(
      Array.from({ length: 12 }, (_, index) => caller.create({ title: "Task " + index })),
    );
    const first = await caller.list();
    expect(first.items).toHaveLength(10);
    expect(first.nextCursor).not.toBeNull();

    const boundary = first.items[9];
    await caller.delete({ id: boundary.id });
    await caller.create({ title: "New task" });
    await caller.update({ id: created[0].id, title: "Updated oldest task" });

    const next = await caller.list({ cursor: first.nextCursor! });
    expect(next.items.map(({ id }) => id)).toEqual([created[1].id, created[0].id]);
    expect(next.items[1].title).toBe("Updated oldest task");
    expect(next.nextCursor).toBeNull();
    expect((await caller.list()).items[0].title).toBe("New task");
  });

});
