import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, CalendarPlus, CarTaxiFront, Bell, UserRound, Salad, Users, MapPin, MessageCircle } from "lucide-react";
import { AppShell, QuickTextSize } from "@/components/AppShell";
import { BigButton } from "@/components/BigButton";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Old Touch — Stay Connected, Stay Safe" }, { name: "description", content: "A simple, friendly app for older adults: emergency help, host events, local community, nearby places, healthy food, and cab booking." }] }),
  component: HomeGate,
});

function HomeGate() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    const check = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;
      if (!session?.user) { navigate({ to: "/login", replace: true }); return; }
      const { data: profile, error: profileError } = await supabase.from("profiles").select("city").eq("id", session.user.id).maybeSingle();
      if (!active) return;
      if (profileError) { setAuthError("We could not load your profile. Please try again."); setChecking(false); return; }
      if (!profile?.city) { navigate({ to: "/setup", replace: true }); return; }
      setChecking(false);
    };
    void check();
    return () => { active = false; };
  }, [navigate]);

  if (checking) return <AppShell><main className="flex flex-1 items-center justify-center p-6"><p className="text-2xl font-bold">Loading Old Touch…</p></main></AppShell>;
  if (authError) return <AppShell><main className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center"><p className="rounded-2xl bg-destructive/10 p-4 text-base font-bold text-destructive">{authError}</p><button type="button" onClick={() => window.location.reload()} className="rounded-3xl bg-primary px-6 py-4 text-xl font-extrabold text-primary-foreground">Try Again</button></main></AppShell>;
  return <HomeScreen />;
}

function HomeScreen() {
  const shortcuts = [
    { to: "/notifications", label: "Alerts", icon: Bell },
    { to: "/profile", label: "Settings", icon: UserRound },
  ] as const;

  return <AppShell>
    <header className="px-5 pb-3 pt-6">
      <div className="rounded-3xl bg-primary px-4 py-5 text-primary-foreground">
        <h1 className="text-3xl font-black tracking-tight">Old Touch</h1>
        <p className="mt-1 text-base font-semibold">Namaste! What would you like to do?</p>
      </div>
    </header>
    <main className="flex flex-col gap-3 px-5 pb-6">
      <BigButton variant="emergency" icon={AlertTriangle} label="Emergency" description="Call for help or reach a contact" to="/emergency" />
      <nav aria-label="Account" className="grid grid-cols-2 gap-2">
        {shortcuts.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex min-h-12 flex-wrap items-center justify-center gap-2 rounded-2xl border border-border bg-card px-2 py-2 text-center text-base font-bold hover:bg-accent">
            <Icon className="size-5 shrink-0" aria-hidden="true" />
            {label}
          </Link>
        ))}
      </nav>
      <QuickTextSize />
      <BigButton icon={CalendarPlus} label="Host an event" description="Plan a get-together" to="/host-event" />
      <BigButton icon={Users} label="My community" description="News from people near you" to="/community" />
      <BigButton icon={MessageCircle} label="Friends and messages" description="Chat and share updates" to="/social" />
      <BigButton icon={MapPin} label="Near me" description="Hospitals, pharmacies & more" to="/near-me" />
      <BigButton icon={Salad} label="Healthy food" description="Good restaurants nearby" to="/healthy-food" />
      <BigButton icon={CarTaxiFront} label="Book a cab" description="Open Uber to book a ride" to="/book-a-cab" />
    </main>
  </AppShell>;
}
