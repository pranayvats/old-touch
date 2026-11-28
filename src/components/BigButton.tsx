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
}

const base =
  "flex w-full items-center gap-3 rounded-3xl border-2 px-3 py-3 text-left transition-colors active:scale-[0.99] focus-visible:ring-4 focus-visible:ring-ring/30";
const variants = {
  default:
    "border-border bg-card text-card-foreground shadow-sm hover:bg-accent active:bg-accent",
  emergency:
    "border-emergency bg-emergency text-emergency-foreground shadow-md hover:brightness-105 active:opacity-90",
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
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${
          emergency
            ? "border-emergency-foreground/30 bg-emergency-foreground/15 text-emergency-foreground"
            : "border-primary/25 bg-primary/15 text-primary"
        }`}
      >
        <Icon className="h-6 w-6" strokeWidth={2.25} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block font-extrabold leading-tight ${
            emergency ? "text-2xl tracking-wide" : "text-xl"
          }`}
        >
          {label}
        </span>
        {description ? (
          <span
            className={`mt-0.5 block text-base font-semibold ${
              emergency ? "text-emergency-foreground" : "text-muted-foreground"
            }`}
          >
            {description}
          </span>
        ) : null}
      </span>
      <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
    </>
  );
}

/** Extra-large, high-contrast tap target used across the whole app. */
export function BigButton({
  variant = "default",
  ...props
}: BigButtonProps) {
  const className = `${base} ${variants[variant]}`;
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
