import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { applyTextSize, getStoredTextSize, saveTextSize, TEXT_SIZE_LABELS, TEXT_SIZES, type TextSize } from "@/lib/text-size";

/** Phone-width app frame with automatic theme and app-wide text sizing. */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const pathname = useLocation({ select: location => location.pathname });
  const showNavigation = !wide && !["/login", "/signup", "/reset-password", "/setup"].includes(pathname);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const syncTheme = () => document.documentElement.classList.toggle("dark", media.matches);
    syncTheme();
    media.addEventListener("change", syncTheme);
    applyTextSize(getStoredTextSize());
    return () => media.removeEventListener("change", syncTheme);
  }, []);

  return (
    <div className="min-h-dvh bg-muted/40 text-foreground transition-colors duration-200">
      <div className={`app-shell sm:border-x sm:border-border ${wide ? "md:max-w-none md:border-0" : showNavigation ? "md:max-w-none md:border-0 md:flex-row" : "md:max-w-2xl"}`}>
        {showNavigation && <aside className="hidden md:flex w-52 lg:w-64 shrink-0 flex-col gap-3 border-r bg-card p-5">
          <Link to="/" className="mb-4 flex items-center gap-3 font-semibold"><img src="/old-touch-mark.svg" alt="" width={40} height={40} />Old Touch</Link>
          <Link to="/emergency" className="rounded-xl bg-emergency p-4 text-center font-bold text-white">Emergency help</Link>
          <nav aria-label="Main navigation" className="grid gap-2">
            <Link to="/" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Home</Link>
            <Link to="/social" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Friends & chats</Link>
            <Link to="/community" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Community</Link>
            <Link to="/near-me" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Map & nearby</Link>
            <Link to="/profile" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Settings</Link>
          </nav>
        </aside>}
        {showNavigation ? <div className="flex min-w-0 flex-1 flex-col">{children}</div> : children}
      </div>
    </div>
  );
}

export function QuickTextSize() {
  const [size, setSize] = useState<TextSize>("default");
  useEffect(() => setSize(getStoredTextSize()), []);

  return (
    <details className="rounded-xl border border-border bg-card">
      <summary className="min-h-12 cursor-pointer px-3 py-3 text-base font-semibold">
        Text size
      </summary>
      <div className="px-3 pb-3">
        <div role="group" aria-label="Text size" className="relative isolate grid auto-rows-fr">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 rounded-xl border-2 border-primary/65 bg-primary/20 motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out"
            style={{ height: `${100 / TEXT_SIZES.length}%`, transform: `translateY(${TEXT_SIZES.indexOf(size) * 100}%)` }}
          />
          {TEXT_SIZES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={size === option}
              onClick={() => { saveTextSize(option); setSize(option); }}
              className={`min-h-12 rounded-xl border-2 border-transparent px-3 py-2 text-left font-semibold ${size === option ? "text-foreground" : "hover:bg-accent"}`}
            >
              {TEXT_SIZE_LABELS[option]}
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}

