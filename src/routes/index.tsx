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
  return (
    <AppShell>
      <header className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-6">
        <div className="flex items-center gap-3"><img src="/old-touch-mark.svg" alt="" width={40} height={40} className="inline-block shrink-0" /><h1 className="text-3xl font-black tracking-tight">Old Touch</h1></div>
        <Link to="/profile" className="flex min-h-12 items-center gap-2 rounded-xl border bg-card px-3 py-2 font-bold hover:bg-accent">
          <UserRound className="size-5 shrink-0" aria-hidden="true" /> Settings
        </Link>
      </header>
      <main className="grid gap-6 px-5 pb-8">
        <BigButton variant="emergency" icon={AlertTriangle} label="Emergency help" description="Call for help or reach a saved contact" to="/emergency" />

        <QuickTextSize />

        <section aria-labelledby="people-heading" className="grid gap-3">
          <h2 id="people-heading" className="text-2xl font-black">Stay in touch</h2>
          <BigButton icon={MessageCircle} label="Friends and messages" description="Chat and share updates" to="/social" />
          <BigButton icon={Users} label="My community" description="Read local news and event invites" to="/community" />
          <BigButton icon={CalendarPlus} label="Host an event" description="Plan a get-together" to="/host-event" />
          <BigButton icon={Bell} label="Alerts" to="/notifications" />
        </section>

        <section aria-labelledby="places-heading" className="grid gap-3">
          <h2 id="places-heading" className="text-2xl font-black">Places and travel</h2>
          <BigButton icon={MapPin} label="Near me" description="Find hospitals, pharmacies and more" to="/near-me" />
          <BigButton icon={Salad} label="Healthy food" description="Find nearby places to eat" to="/healthy-food" />
          <BigButton icon={CarTaxiFront} label="Book a cab" description="Open Uber to book a ride" to="/book-a-cab" />
        </section>

      </main>
    </AppShell>
  );
}
