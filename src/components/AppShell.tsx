import { useEffect, useState, type ReactNode } from "react";
import { applyTextSize, getStoredTextSize, saveTextSize, TEXT_SIZE_LABELS, TEXT_SIZES, type TextSize } from "@/lib/text-size";

/** Phone-width app frame with automatic theme and app-wide text sizing. */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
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
      <div className={`app-shell sm:border-x sm:border-border ${wide ? "lg:max-w-none lg:border-0" : ""}`}>{children}</div>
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

