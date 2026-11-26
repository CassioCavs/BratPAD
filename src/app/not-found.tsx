import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p className="my-4 text-muted">The page or task may have been removed.</p>
      <Link className="button primary" href="/">Back to tasks</Link>
    </>
  );
}