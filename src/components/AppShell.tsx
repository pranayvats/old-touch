import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { LiquidNavigation } from "@/components/LiquidNavigation";
import { Link, useLocation } from "@tanstack/react-router";
import {
  Home,
  PhoneCall,
  UserRound,
  Users,
  MapPin,
  Bell,
  MessagesSquare,
} from "lucide-react";
import {
  applyTextSize,
  getStoredTextSize,
  saveTextSize,
  TEXT_SIZE_LABELS,
  TEXT_SIZES,
  type TextSize,
} from "@/lib/text-size";

// Keep one root-owned navigation through route changes and loading states.
const mobileTabs = [
  { to: "/", label: "Home", icon: Home },
  { to: "/social", label: "Social", icon: Users },
  { to: "/emergency", label: "Emergency", icon: PhoneCall },
  { to: "/social-messages", label: "Messages", icon: MessagesSquare },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

function activeMobileTab(pathname: string) {
  if (pathname.startsWith("/emergency")) return "/emergency";
  if (pathname.startsWith("/social-messages")) return "/social-messages";
  if (pathname === "/profile") return "/profile";
  if (
    pathname.startsWith("/social") ||
    pathname === "/community" ||
    pathname.startsWith("/host-event")
  )
    return "/social";
  return "/";
}

export function PersistentMobileNavigation() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const [userId, setUserId] = useState<string | null>(null);
  const [avatar, setAvatar] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (live) setUserId(session?.user.id ?? null);
    });
    return () => {
      live = false;
      subscription.unsubscribe();
    };
  }, []);
  useEffect(() => {
    let live = true;
    setAvatar(null);
    if (!userId) return;
    const refresh = () => {
      void supabase
        .from("profiles")
        .select("avatar_url")
        .eq("id", userId)
        .maybeSingle()
        .then(({ data }) => {
          if (live) setAvatar(data?.avatar_url ?? null);
        });
    };
    refresh();
    window.addEventListener("old-touch-profile-saved", refresh);
    return () => {
      live = false;
      window.removeEventListener("old-touch-profile-saved", refresh);
    };
  }, [userId]);
  const show =
    !!userId &&
    ![
      "/login",
      "/signup",
      "/reset-password",
      "/forgot-password",
      "/setup",
    ].includes(pathname);
  const keyboard = useMobileKeyboard(show);
  if (!show) return null;
  const selected = activeMobileTab(pathname);
  return (
    <LiquidNavigation
      label="Primary navigation"
      layout="mobile"
      className={`mobile-tabbar md:hidden ${keyboard ? "mobile-tabbar-keyboard" : ""}`}
    >
      <ul className="mobile-tabbar-list">
        {mobileTabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="min-w-0">
            <Link
              to={to}
              activeOptions={{ exact: true }}
              aria-label={label}
              data-liquid-active={selected === to ? "" : undefined}
              aria-current={
                selected === to
                  ? pathname === to
                    ? "page"
                    : "location"
                  : undefined
              }
              className={`mobile-tab ${selected === to ? "mobile-tab-selected" : ""} ${to === "/emergency" ? "mobile-tab-emergency" : ""}`}
            >
              {to === "/profile" && avatar ? (
                <img
                  src={avatar}
                  alt=""
                  className="size-8 rounded-full object-cover"
                />
              ) : (
                <span
                  className={to === "/emergency" ? "emergency-tab-icon" : ""}
                >
                  <Icon
                    size={26}
                    strokeWidth={selected === to ? 2.5 : 2}
                    aria-hidden="true"
                  />
                </span>
              )}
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
    ![
      "/login",
      "/signup",
      "/reset-password",
      "/forgot-password",
      "/setup",
    ].includes(pathname);
  const navigation = [
    ...mobileTabs,
    { to: "/near-me", label: "Nearby places", icon: MapPin },
    { to: "/notifications", label: "Notifications", icon: Bell },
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
        className={`app-shell sm:border-x sm:border-border ${wide ? "md:max-w-none md:border-0" : showNavigation ? "app-shell--mobile-nav md:max-w-none md:border-0 md:flex-row" : "md:max-w-2xl"}`}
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
            <nav aria-label="Main navigation" className="grid gap-1">
              {navigation.map(({ to, label, icon: Icon }) => {
                const active =
                  pathname === to ||
                  (to === "/social" &&
                    activeMobileTab(pathname) === "/social") ||
                  (to === "/emergency" && pathname.startsWith("/emergency")) ||
                  (to === "/near-me" &&
                    ["/healthy-food", "/book-a-cab"].includes(pathname));
                return (
                  <Link
                    key={to}
                    to={to}
                    activeOptions={{ exact: true }}
                    aria-current={
                      active
                        ? pathname === to
                          ? "page"
                          : "location"
                        : undefined
                    }
                    className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 font-semibold ${active ? "bg-secondary text-secondary-foreground" : "hover:bg-accent"}`}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {label}
                  </Link>
                );
              })}
            </nav>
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
      </div>
    </div>
  );
}

export function QuickTextSize() {
  const [size, setSize] = useState<TextSize>("default");
  useEffect(() => setSize(getStoredTextSize()), []);

  return (
    <details className="rounded-xl border border-border bg-card">
      <summary className="text-size-summary min-h-12 cursor-pointer px-3 py-3 text-base font-semibold">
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
