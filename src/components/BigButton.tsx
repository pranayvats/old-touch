import { Link } from "@tanstack/react-router";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface BigButtonProps {
  icon: LucideIcon;
  label: string;
  description?: string;
  /** Internal navigation target (TanStack route path). */
  to?: string;
  /** Render as a plain button instead of a link. */
  onClick?: () => void;
  variant?: "default" | "emergency";
  grouped?: boolean;
}

const base =
  "grid w-full grid-cols-[2.25rem_minmax(0,1fr)_1rem] items-center min-h-[52px] gap-3 px-3 py-2 text-left transition-colors focus-visible:ring-4 focus-visible:ring-ring/30";
const variants = {
  default:
    "border-border bg-card text-card-foreground hover:bg-accent active:bg-accent",
  emergency:
    "border-emergency bg-emergency text-emergency-foreground hover:brightness-105 active:opacity-90",
};

function Content({
  icon: Icon,
  label,
  description,
  variant = "default",
}: Pick<BigButtonProps, "icon" | "label" | "description" | "variant">): ReactNode {
  const emergency = variant === "emergency";
  return (
    <>
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
          emergency
            ? "border-emergency-foreground/30 bg-emergency-foreground/15 text-emergency-foreground"
            : "border-transparent bg-transparent text-primary"
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span
          className={`block break-words font-semibold leading-tight ${
            emergency ? "text-xl" : "text-lg"
          }`}
        >
          {label}
        </span>
        {description ? (
          <span
            className={`mt-0.5 block text-base font-normal ${
              emergency ? "text-emergency-foreground" : "text-muted-foreground"
            }`}
          >
            {description}
          </span>
        ) : null}
      </span>
      <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
    </>
  );
}

/** Extra-large, high-contrast tap target used across the whole app. */
export function BigButton({
  variant = "default",
  grouped = false,
  ...props
}: BigButtonProps) {
  const className = `${base} ${variants[variant]} ${grouped ? "rounded-none" : "rounded-xl border"} ${variant === "emergency" ? "min-h-14" : ""}`;
  if (props.to) {
    return (
      <Link to={props.to} className={className}>
        <Content {...props} variant={variant} />
      </Link>
    );
  }
  return (
    <button type="button" onClick={props.onClick} className={className}>
      <Content {...props} variant={variant} />
    </button>
  );
}

