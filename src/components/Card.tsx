import type { ReactNode } from "react";

/** Simple high-contrast content card used for posts, places, and lists. */
export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-sm">
      {children}
    </div>
  );
}
