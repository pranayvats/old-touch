import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

interface PageHeaderProps {
  title: string;
  /** Where the Back button goes. Defaults to home. */
  backTo?: string;
  /** Optional short helper line shown under the title. */
  subtitle?: string | undefined;
}

/** Compact route header; home shortcut stays available without app navigation. */
export function PageHeader({ title, backTo = "/", subtitle }: PageHeaderProps) {
  return (
    <header className="flex min-h-14 items-center gap-2 border-b border-border bg-background px-4 py-1.5 md:px-7 md:py-2">
      <Link
        to={backTo}
        aria-label={backTo === "/" ? "Home" : "Go back"}
        className={`inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-3 font-semibold hover:bg-accent text-foreground active:bg-accent ${backTo === "/" ? "page-header-home-link" : ""}`}
      >
        <ArrowLeft
          className="size-5 shrink-0"
          strokeWidth={2.5}
          aria-hidden="true"
        />
      </Link>
      <div className="min-w-0">
        <h1 className="break-words text-xl font-semibold leading-tight text-foreground">
          {title}
        </h1>
        {subtitle ? (
          <p className="hidden md:block text-sm font-normal text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </div>
    </header>
  );
}
