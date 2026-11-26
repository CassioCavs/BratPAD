# BratPAD

BratPAD is a task manager built with the Next.js 15 App Router, React 19, TypeScript, tRPC v11, Zod, and Tailwind CSS. It supports creating, browsing, editing, and deleting tasks. The first page is rendered on the server, and older tasks load as you scroll.

## Getting started

Use Node.js 22.12 or later and npm. From the project root, run:

```sh
npm ci --ignore-scripts
npm run dev
```

Open `http://127.0.0.1:3000`. The task list starts empty.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build locally |
| `npm test` | Run the Vitest suite |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate route types and check TypeScript |

To run in production mode locally, run `npm run build` and then `npm start`.

## Architecture

- `src/app/` contains pages, styles, and the tRPC HTTP route.
- `src/server/tasks.ts` contains the router and in-memory store. `src/server/tasks.test.ts` tests procedures with a fresh store for each test.
- `src/tasks/` contains the typed tRPC client, the shared Zod schema, and interactive components.

The list page calls the tRPC router directly on each request and renders up to ten tasks into the initial HTML. The edit page also loads its task on the server. The browser uses `/api/trpc` for mutations and later pages. Zod validates form fields in the browser and validates requests at the API boundary.

After a create or edit, the browser requests the list again. Deletion prompts for confirmation and updates the visible list. Pagination uses insertion order as an exclusive cursor, so deleting the task at a page boundary leaves the cursor valid. The **Load more** button supports manual loading and retries.

## Storage limitations

The page and API share a map within one Node.js process. Restarting the process clears all tasks. Separate instances and isolated runtimes maintain separate lists. The demo is intended for one process and fictional data. Anyone who can reach the server can change the list. Concurrent edits use the last accepted write, and open tabs do not receive live updates. Each page scans the map. A larger deployment would need durable storage, access control, and indexed pagination.
