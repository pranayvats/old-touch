import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Home, MessageCircle, Users, MapPin, Settings, Bell, MessagesSquare, CalendarPlus } from "lucide-react";
import { applyTextSize, getStoredTextSize, saveTextSize, TEXT_SIZE_LABELS, TEXT_SIZES, type TextSize } from "@/lib/text-size";

/** Responsive app frame with automatic theme and app-wide text sizing. */
export function AppShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const pathname = useLocation({ select: location => location.pathname });
  const showNavigation = !wide && !["/login", "/signup", "/reset-password", "/setup"].includes(pathname);
  const navigation = [
    { to: "/", label: "Home", icon: Home },
    { to: "/social", label: "Friends", icon: MessageCircle },
    { to: "/social-messages", label: "Messages", icon: MessagesSquare },
    { to: "/community", label: "Community", icon: Users },
    { to: "/host-event", label: "Host an event", icon: CalendarPlus },
    { to: "/near-me", label: "Map & nearby", icon: MapPin },
    { to: "/notifications", label: "Alerts", icon: Bell },
    { to: "/profile", label: "Settings", icon: Settings },
  ] as const;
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
        {showNavigation && <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh w-52 lg:w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r bg-sidebar px-3 py-5 lg:px-4">
          <Link to="/" className="mb-4 ml-2 flex items-center gap-3 text-xl font-semibold"><img src="/old-touch-mark.svg" alt="" width={40} height={40} />Old Touch</Link>
          <nav aria-label="Main navigation" className="grid gap-1">
            {navigation.map(({ to, label, icon: Icon }) => {
              const active = to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(to + "/") || (to === "/social" && pathname === "/social-profile") || (to === "/near-me" && ["/healthy-food", "/book-a-cab"].includes(pathname));
              return <Link key={to} to={to} aria-current={active ? "page" : undefined} className={`relative flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 font-semibold ${active ? "bg-secondary text-secondary-foreground before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r before:bg-primary" : "hover:bg-accent"} ${to === "/near-me" || to === "/profile" ? "mt-2" : ""}`}><Icon className="size-5 shrink-0" aria-hidden="true" />{label}</Link>;
            })}
          </nav>
          <div className="mt-auto"><QuickTextSize /></div>
        </aside>}
        {showNavigation ? <div className="workspace-content flex min-w-0 flex-1 flex-col">{children}</div> : children}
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
        <div role="group" aria-label="Text size" className="grid gap-1">
          {TEXT_SIZES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={size === option}
              onClick={() => { saveTextSize(option); setSize(option); }}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left font-semibold ${size === option ? "border-primary bg-secondary text-secondary-foreground" : "border-transparent hover:bg-accent"}`}
            >
              {TEXT_SIZE_LABELS[option]}{size === option && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}

