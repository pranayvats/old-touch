import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarPlus,
  CarTaxiFront,
  Bell,
  UserRound,
  Salad,
  Users,
  MapPin,
  MessageCircle,
} from "lucide-react";
import { AppShell, QuickTextSize } from "@/components/AppShell";
import { BigButton } from "@/components/BigButton";
import { LoadingScreen } from "@/components/LoadingScreen";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Old Touch — Stay Connected, Stay Safe" },
      {
        name: "description",
        content:
          "A simple, friendly app for older adults: emergency help, host events, local community, nearby places, healthy food, and cab booking.",
      },
    ],
  }),
  component: HomeGate,
});

function HomeGate() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [firstName, setFirstName] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    const check = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!active) return;
      if (!session?.user) {
        navigate({ to: "/login", replace: true });
        return;
      }
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("city,full_name")
        .eq("id", session.user.id)
        .maybeSingle();
      if (!active) return;
      if (profileError) {
        setAuthError("We could not load your profile. Please try again.");
        setChecking(false);
        return;
      }
      if (!profile?.city) {
        navigate({ to: "/setup", replace: true });
        return;
      }
      setFirstName(profile.full_name?.trim().split(/\s+/)[0] || "");
      setChecking(false);
    };
    const timer = window.setTimeout(() => {
      active = false;
      setAuthError("Old Touch could not connect. Please try again.");
      setChecking(false);
    }, 15000);
    void check()
      .catch(() => {
        if (active) {
          setAuthError("Old Touch could not connect. Please try again.");
          setChecking(false);
        }
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [navigate]);

  if (checking)
    return (
      <AppShell>
        <LoadingScreen message="Getting your account ready…" emergency />
      </AppShell>
    );
  if (authError)
    return (
      <AppShell wide>
        <main className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center">
          <p className="rounded-2xl bg-destructive/10 p-4 text-base font-bold text-destructive">
            {authError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-3xl bg-primary px-6 py-4 text-xl font-extrabold text-primary-foreground"
          >
            Try Again
          </button>
        </main>
      </AppShell>
    );
  return <HomeScreen firstName={firstName} />;
}

function HomeScreen({ firstName }: { firstName: string }) {
  return (
    <AppShell>
      <main className="workspace-page hidden md:block">
        <div className="mb-7">
          <p className="mb-1 text-sm text-muted-foreground">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1 className="text-3xl font-semibold">
            Welcome{firstName ? `, ${firstName}` : " to Old Touch"}
          </h1>
        </div>
        <div className="workspace-split workspace-split--equal">
          <section
            className="workspace-panel workspace-stack"
            aria-label="Stay in touch"
          >
            <h2 className="text-xl font-semibold">Stay in touch</h2>
            <Link
              to="/social-messages"
              className="home-feature bg-primary text-primary-foreground hover:opacity-90"
            >
              <MessageCircle className="size-8" aria-hidden="true" />
              <span className="text-xl font-semibold">Open messages</span>
            </Link>
            <div className="action-list">
              <BigButton grouped icon={Users} label="Friends" to="/social" />
              <BigButton
                grouped
                icon={Users}
                label="Social & community"
                to="/social"
              />
              <BigButton
                grouped
                icon={CalendarPlus}
                label="Host an event"
                to="/host-event"
              />
              <BigButton
                grouped
                icon={Bell}
                label="Alerts"
                to="/notifications"
              />
            </div>
          </section>
          <section
            className="workspace-panel workspace-stack"
            aria-label="Places and travel"
          >
            <h2 className="text-xl font-semibold">Places and travel</h2>
            <Link
              to="/near-me"
              className="home-feature bg-secondary text-secondary-foreground hover:bg-accent"
            >
              <MapPin className="size-8" aria-hidden="true" />
              <span className="text-xl font-semibold">Find places nearby</span>
            </Link>
            <div className="action-list">
              <BigButton
                grouped
                icon={Salad}
                label="Healthy food"
                to="/healthy-food"
              />
              <BigButton
                grouped
                icon={CarTaxiFront}
                label="Book a cab"
                to="/book-a-cab"
              />
            </div>
          </section>
        </div>
      </main>
      <div className="md:hidden">
        <header className="flex items-center justify-between gap-2 px-4 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <img
              src="/old-touch-mark.svg"
              alt=""
              width={36}
              height={36}
              className="shrink-0"
            />
            <h1 className="text-xl font-semibold leading-tight tracking-tight">
              Old Touch
            </h1>
          </div>
          <Link
            to="/notifications"
            aria-label="Notifications"
            className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl border bg-card px-2.5 py-2 text-sm font-bold hover:bg-accent"
          >
            <Bell className="size-5 shrink-0" aria-hidden="true" />
          </Link>
        </header>
        <main className="grid min-w-0 gap-4 px-4 pb-6 sm:px-6">
          <section aria-label="Stay in touch" className="home-section">
            <h2 className="text-xl font-semibold">Stay in touch</h2>
            <div className="action-list">
              <BigButton
                grouped
                icon={MessageCircle}
                label="Messages"
                to="/social-messages"
              />
              <BigButton
                grouped
                icon={Users}
                label="Social & community"
                to="/social"
              />
              <BigButton
                grouped
                icon={CalendarPlus}
                label="Host an event"
                to="/host-event"
              />
              <BigButton
                grouped
                icon={Bell}
                label="Alerts"
                to="/notifications"
              />
            </div>
          </section>
          <section aria-label="Places and travel" className="home-section">
            <h2 className="text-xl font-semibold">Places and travel</h2>
            <div className="action-list">
              <BigButton grouped icon={MapPin} label="Near me" to="/near-me" />
              <BigButton
                grouped
                icon={Salad}
                label="Healthy food"
                to="/healthy-food"
              />
              <BigButton
                grouped
                icon={CarTaxiFront}
                label="Book a cab"
                to="/book-a-cab"
              />
            </div>
          </section>
          <div className="mt-1">
            <QuickTextSize />
          </div>
        </main>
      </div>
    </AppShell>
  );
}
