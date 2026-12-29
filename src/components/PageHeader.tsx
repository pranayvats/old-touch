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
    <header className="flex flex-col items-start gap-2 border-b border-border bg-card px-4 py-3 md:flex-row md:items-center md:gap-4 md:px-7 md:py-5">
      <Link
        to={backTo}
        className={`inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-border bg-background px-3 font-semibold text-foreground active:bg-accent ${backTo === "/" ? "md:hidden" : ""}`}
      >
        <ArrowLeft className="size-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
        {backTo === "/" ? "Home" : "Back"}
      </Link>
      <div className="min-w-0">
        <h1 className="break-words text-2xl font-semibold leading-tight text-foreground">
          {title}
        </h1>
        {subtitle ? (
          <p className="text-base font-normal text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>
    </header>
  );
}

