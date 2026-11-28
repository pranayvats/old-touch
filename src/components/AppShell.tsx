import { useEffect, useState, type ReactNode } from "react";
import { applyTextSize, getStoredTextSize, saveTextSize, TEXT_SIZE_LABELS, TEXT_SIZES, type TextSize } from "@/lib/text-size";

/** Phone-width app frame with automatic theme and app-wide text sizing. */
export function AppShell({ children }: { children: ReactNode }) {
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
      <div className="app-shell shadow-xl">{children}</div>
    </div>
  );
}

export function QuickTextSize() {
  const [size, setSize] = useState<TextSize>("default");
  useEffect(() => setSize(getStoredTextSize()), []);

  return (
    <details className="rounded-2xl border-2 border-border bg-card">
      <summary className="min-h-12 cursor-pointer px-4 py-3 text-base font-bold">
        Change text size
      </summary>
      <div role="group" aria-label="Text size" className="grid gap-2 px-3 pb-3">
        {TEXT_SIZES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={size === option}
            onClick={() => { saveTextSize(option); setSize(option); }}
            className={`min-h-12 rounded-xl border-2 px-3 py-2 text-left font-bold ${size === option ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}
          >
            {TEXT_SIZE_LABELS[option]}
          </button>
        ))}
      </div>
    </details>
  );
}
