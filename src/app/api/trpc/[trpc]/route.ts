import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter, tasks } from "@/server/tasks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function handler(request: Request) {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: () => ({ tasks }),
  });
}

export { handler as GET, handler as POST };