"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <>
      <h1>Something went wrong</h1>
      <p className="my-4 text-muted">The page could not load.</p>
      <button className="button primary" onClick={reset}>Try again</button>
    </>
  );
}