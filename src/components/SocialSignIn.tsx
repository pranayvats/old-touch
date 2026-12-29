import { useRef, useState } from "react";
import { signInWithSocial, type SocialProvider } from "@/lib/social-auth";

const providers = [
  { id: "google", label: "Google" },
  { id: "x", label: "X" },
] as const;

function ProviderLogo({ provider }: { provider: SocialProvider }) {
  if (provider === "x") {
    // X mark from Simple Icons (X brand marks remain subject to brand guidelines).
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-5 shrink-0"
        fill="currentColor"
      >
        <path d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 shrink-0">
      <path
        fill="#4285F4"
        d="M21.35 12.27c0-.79-.07-1.55-.22-2.27H12v4.3h5.24a4.48 4.48 0 0 1-1.94 2.94v2.44h3.14c1.84-1.7 2.91-4.2 2.91-7.41Z"
      />
      <path
        fill="#34A853"
        d="M12 21.8c2.64 0 4.86-.87 6.47-2.36l-3.14-2.44c-.87.58-1.98.92-3.33.92-2.56 0-4.72-1.73-5.5-4.05H3.26v2.52A9.77 9.77 0 0 0 12 21.8Z"
      />
      <path
        fill="#FBBC05"
        d="M6.5 13.87a5.87 5.87 0 0 1 0-3.74V7.61H3.26a9.8 9.8 0 0 0 0 8.78l3.24-2.52Z"
      />
      <path
        fill="#EA4335"
        d="M12 6.08c1.44 0 2.74.5 3.76 1.49l2.82-2.82C16.85 3.17 14.64 2.2 12 2.2a9.77 9.77 0 0 0-8.74 5.41l3.24 2.52C7.28 7.81 9.44 6.08 12 6.08Z"
      />
    </svg>
  );
}

export function SocialSignIn({
  disabled = false,
  onError,
}: {
  disabled?: boolean;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState<SocialProvider | null>(null);
  const busy = useRef(false);
  async function open(id: SocialProvider, label: string) {
    if (busy.current || disabled) return;
    busy.current = true;
    setPending(id);
    onError("");
    try {
      await signInWithSocial(id);
    } catch {
      onError(`Could not open ${label} sign-in. Try again or use email.`);
    } finally {
      busy.current = false;
      setPending(null);
    }
  }
  return (
    <div
      className="flex flex-col items-center gap-1"
      role="group"
      aria-label="Sign in with another account"
    >
      <p className="text-base font-semibold text-muted-foreground">
        Continue with
      </p>
      <div className="flex items-center justify-center gap-5">
        {providers.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => void open(id, label)}
            disabled={disabled || pending !== null}
            aria-busy={pending === id}
            aria-label={`Continue with ${label}`}
            title={`Continue with ${label}`}
            className="group flex min-h-12 min-w-12 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1 disabled:opacity-60"
          >
            <span
              className={`inline-flex size-12 items-center justify-center rounded-full border transition-colors ${id === "x" ? "border-neutral-700 bg-neutral-950 text-white group-hover:bg-neutral-800" : "border-input bg-card text-foreground group-hover:bg-accent"}`}
            >
              {pending === id ? (
                <span
                  className="size-5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
                  aria-hidden="true"
                />
              ) : (
                <ProviderLogo provider={id} />
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
