import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

interface PageHeaderProps {
  title: string;
  /** Where the Back button goes. Defaults to home. */
  backTo?: string;
  /** Optional short helper line shown under the title. */
  subtitle?: string | undefined;
}

/** Large, obvious header with a big Back button — used on every inner screen. */
export function PageHeader({ title, backTo = "/", subtitle }: PageHeaderProps) {
  return (
    <header className="flex flex-col items-start gap-3 border-b border-border bg-card px-5 py-4">
      <Link
        to={backTo}
        className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-border bg-background px-3 font-bold text-foreground active:bg-accent"
      >
        <ArrowLeft className="size-5" strokeWidth={2.5} aria-hidden="true" />
        {backTo === "/" ? "Home" : "Back"}
      </Link>
      <div className="min-w-0">
        <h1 className="break-words text-3xl font-black leading-tight text-foreground">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-base font-semibold text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
    </header>
  );
}

