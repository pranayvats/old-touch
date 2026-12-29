import { useEffect, useState, type ReactNode } from "react";
import { LiquidNavigation } from "@/components/LiquidNavigation";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Home,
  MessageCircle,
  Users,
  MapPin,
  Settings,
  Bell,
  MessagesSquare,
  CalendarPlus,
  Map as MapIcon,
} from "lucide-react";
import {
  applyTextSize,
  getStoredTextSize,
  saveTextSize,
  TEXT_SIZE_LABELS,
  TEXT_SIZES,
  type TextSize,
} from "@/lib/text-size";

// The four destinations and their selected-state grouping come from the
// mobile Stitch design. Related routes remain under their parent tab.
const mobileTabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/community", label: "Community", icon: MessagesSquare },
  { to: "/near-me", label: "Map", icon: MapIcon },
  { to: "/profile", label: "Settings", icon: Settings },
] as const;

function activeMobileTab(pathname: string) {
  const route = pathname.replace(/\/+$/, "") || "/";
  if (route === "/") return "/";
  if (
    [
      "/community",
      "/social",
      "/social-messages",
      "/social-profile",
      "/notifications",
    ].includes(route) ||
    route.startsWith("/host-event")
  )
    return "/community";
  if (["/near-me", "/healthy-food", "/book-a-cab"].includes(route))
    return "/near-me";
  if (route === "/profile") return "/profile";
  return null;
}

function MobileNavigation({ pathname }: { pathname: string }) {
  const selected = activeMobileTab(pathname);
  return (
    <LiquidNavigation
      label="Primary navigation"
      layout="mobile"
      className="mobile-tabbar md:hidden"
    >
      <ul className="mobile-tabbar-list">
        {mobileTabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="min-w-0">
            <Link
              to={to}
              activeOptions={{ exact: true }}
              data-liquid-active={selected === to ? "" : undefined}
              aria-current={
                selected === to
                  ? pathname === to
                    ? "page"
                    : "location"
                  : undefined
              }
              className={`mobile-tab ${selected === to ? "mobile-tab-selected" : ""}`}
            >
              <Icon
                size={22}
                strokeWidth={selected === to ? 2.5 : 2}
                aria-hidden="true"
              />
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </LiquidNavigation>
  );
}

// Android can resize the layout viewport; iOS can resize only the visual
// viewport. Hide the bar while an on-screen keyboard is actually open.
function useMobileKeyboard(enabled: boolean) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!enabled) {
      setOpen(false);
      return;
    }
    let width = window.innerWidth;
    let restingHeight = window.innerHeight;
    const viewport = window.visualViewport;
    const check = () => {
      const input = document.activeElement;
      const editing =
        input instanceof HTMLTextAreaElement ||
        (input instanceof HTMLInputElement &&
          ![
            "checkbox",
            "radio",
            "button",
            "submit",
            "file",
            "range",
            "color",
          ].includes(input.type)) ||
        (input instanceof HTMLElement && input.isContentEditable);
      if (width !== window.innerWidth) {
        width = window.innerWidth;
        restingHeight = window.innerHeight;
      }
      if (!editing) {
        // A focus change between fields must not reset the pre-keyboard size.
        restingHeight = Math.max(restingHeight, window.innerHeight);
        setOpen(false);
        return;
      }
      const visualLoss =
        viewport && Math.abs(viewport.scale - 1) < 0.05
          ? window.innerHeight - viewport.height
          : 0;
      setOpen(
        width < 768 &&
          Math.max(restingHeight - window.innerHeight, visualLoss) > 140,
      );
    };
    window.addEventListener("resize", check);
    viewport?.addEventListener("resize", check);
    document.addEventListener("focusin", check);
    document.addEventListener("focusout", check);
    check();
    return () => {
      window.removeEventListener("resize", check);
      viewport?.removeEventListener("resize", check);
      document.removeEventListener("focusin", check);
      document.removeEventListener("focusout", check);
    };
  }, [enabled]);
  return open;
}

/** Responsive app frame with automatic theme and app-wide text sizing. */
export function AppShell({
  children,
  wide = false,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const showNavigation =
    !wide &&
    !["/login", "/signup", "/reset-password", "/setup"].includes(pathname);
  const keyboardOpen = useMobileKeyboard(showNavigation);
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
    const syncTheme = () =>
      document.documentElement.classList.toggle("dark", media.matches);
    syncTheme();
    media.addEventListener("change", syncTheme);
    applyTextSize(getStoredTextSize());
    return () => media.removeEventListener("change", syncTheme);
  }, []);

  return (
    <div className="min-h-dvh bg-muted/40 text-foreground transition-colors duration-200">
      <div
        className={`app-shell sm:border-x sm:border-border ${wide ? "md:max-w-none md:border-0" : showNavigation ? `app-shell--mobile-nav ${keyboardOpen ? "mobile-keyboard-open" : ""} md:max-w-none md:border-0 md:flex-row` : "md:max-w-2xl"}`}
      >
        {showNavigation && (
          <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh w-52 lg:w-64 shrink-0 flex-col gap-4 overflow-y-auto border-r bg-sidebar px-3 py-5 lg:px-4">
            <Link
              to="/"
              className="mb-4 ml-2 flex items-center gap-3 text-xl font-semibold"
            >
              <img src="/old-touch-mark.svg" alt="" width={40} height={40} />
              Old Touch
            </Link>
            <LiquidNavigation
              label="Main navigation"
              layout="desktop"
              className="grid gap-1"
            >
              {navigation.map(({ to, label, icon: Icon }) => {
                const active =
                  to === "/"
                    ? pathname === "/"
                    : pathname === to ||
                      pathname.startsWith(to + "/") ||
                      (to === "/social" && pathname === "/social-profile") ||
                      (to === "/near-me" &&
                        ["/healthy-food", "/book-a-cab"].includes(pathname));
                return (
                  <Link
                    key={to}
                    to={to}
                    activeOptions={{ exact: true }}
                    data-liquid-active={active ? "" : undefined}
                    aria-current={
                      active
                        ? pathname === to
                          ? "page"
                          : "location"
                        : undefined
                    }
                    className={`liquid-desktop-link relative flex min-h-12 items-center gap-3 rounded-lg px-3 py-2 font-semibold ${active ? "bg-secondary text-secondary-foreground" : "hover:bg-accent"} ${to === "/near-me" || to === "/profile" ? "mt-2" : ""}`}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
            </LiquidNavigation>
            <div className="mt-auto">
              <QuickTextSize />
            </div>
          </aside>
        )}
        {showNavigation ? (
          <div className="workspace-content flex min-w-0 flex-1 flex-col">
            {children}
          </div>
        ) : (
          children
        )}
        {showNavigation && <MobileNavigation pathname={pathname} />}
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
              onClick={() => {
                saveTextSize(option);
                setSize(option);
              }}
              className={`flex min-h-12 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left font-semibold ${size === option ? "border-primary bg-secondary text-secondary-foreground" : "border-transparent hover:bg-accent"}`}
            >
              {TEXT_SIZE_LABELS[option]}
              {size === option && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      </div>
    </details>
  );
}
