import Link from "next/link";
import { taskCaller } from "@/server/tasks";
import { TaskList } from "@/tasks/task-list";

export const dynamic = "force-dynamic";

export default async function Home() {
  const page = await taskCaller.list();

  return (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <h1 id="task-heading">Tasks</h1>
        <Link className="button primary" href="/tasks/new"><span aria-hidden="true" className="mr-2 text-lg">+</span> New task</Link>
      </div>
      <TaskList initialPage={page} />
    </>
  );
}
