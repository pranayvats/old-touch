import { Link } from "@tanstack/react-router";

/** Skeleton keeps the shell and navigation mounted while content loads. */
export function LoadingScreen({
  message,
  emergency = false,
}: {
  message: string;
  emergency?: boolean;
}) {
  return (
    <main
      className="workspace-page grid flex-1 content-start gap-5 p-4"
      role="status"
      aria-label={message}
      aria-busy="true"
    >
      <div className="flex items-center gap-3" aria-hidden="true">
        <div className="skeleton-block size-10 rounded-full" />
        <div className="skeleton-block h-6 w-40 rounded-lg" />
      </div>
      <div className="skeleton-block h-8 w-3/5 rounded-xl" aria-hidden="true" />
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="grid gap-3 rounded-2xl border bg-card p-4"
        >
          <div className="skeleton-block h-5 w-2/5 rounded" />
          <div className="skeleton-block h-4 w-full rounded" />
          <div className="skeleton-block h-4 w-4/5 rounded" />
        </div>
      ))}
      <span className="sr-only">{message}</span>
      {emergency && (
        <Link
          to="/emergency"
          className="flex min-h-12 items-center justify-center rounded-xl border-2 border-emergency px-4 py-3 font-bold text-destructive"
        >
          Emergency help
        </Link>
      )}
    </main>
  );
}
