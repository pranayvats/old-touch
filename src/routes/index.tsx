import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertTriangle, CalendarPlus, CarTaxiFront, Bell, UserRound, Salad, Users, MapPin, MessageCircle } from "lucide-react";
import { AppShell, QuickTextSize } from "@/components/AppShell";
import { BigButton } from "@/components/BigButton";
import { LoadingScreen } from "@/components/LoadingScreen";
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
    const timer = window.setTimeout(() => {
      active = false;
      setAuthError("Old Touch could not connect. Please try again.");
      setChecking(false);
    }, 15000);
    void check().catch(() => {
      if (active) { setAuthError("Old Touch could not connect. Please try again."); setChecking(false); }
    }).finally(() => window.clearTimeout(timer));
    return () => { active = false; window.clearTimeout(timer); };
  }, [navigate]);

  if (checking) return <AppShell><LoadingScreen message="Getting your account ready…" emergency /></AppShell>;
  if (authError) return <AppShell><main className="flex flex-1 flex-col items-center justify-center gap-5 p-6 text-center"><p className="rounded-2xl bg-destructive/10 p-4 text-base font-bold text-destructive">{authError}</p><button type="button" onClick={() => window.location.reload()} className="rounded-3xl bg-primary px-6 py-4 text-xl font-extrabold text-primary-foreground">Try Again</button></main></AppShell>;
  return <HomeScreen />;
}

function HomeScreen() {
  return (
    <AppShell wide>
      <div className="hidden md:flex md:min-h-dvh md:w-full">
        <aside className="flex w-52 lg:w-64 shrink-0 flex-col gap-3 border-r bg-card p-5"><div className="mb-4 flex items-center gap-3 font-semibold"><img src="/old-touch-mark.svg" alt="" width={40} height={40} />Old Touch</div><Link className="rounded-xl bg-emergency p-4 text-center font-bold text-white" to="/emergency">Emergency help</Link><nav aria-label="Main navigation" className="grid gap-2"><Link to="/" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Home</Link><Link to="/social" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Friends & chats</Link><Link to="/community" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Community</Link><Link to="/near-me" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Map & nearby</Link><Link to="/profile" className="rounded-xl px-4 py-3 font-semibold hover:bg-accent">Settings</Link></nav><div className="mt-auto"><QuickTextSize /></div></aside>
        <main className="w-full max-w-6xl p-8"><h1 className="text-3xl font-semibold">Welcome to Old Touch</h1><p className="mt-2 text-muted-foreground">Stay connected and find help when you need it.</p><div className="mt-8 grid gap-8 lg:grid-cols-2"><section className="grid content-start gap-3"><h2 className="text-xl font-semibold">Stay in touch</h2><BigButton icon={MessageCircle} label="Friends & chats" to="/social" /><BigButton icon={Users} label="My community" to="/community" /><BigButton icon={CalendarPlus} label="Host an event" to="/host-event" /><BigButton icon={Bell} label="Alerts" to="/notifications" /></section><section className="grid content-start gap-3"><h2 className="text-xl font-semibold">Places and travel</h2><BigButton icon={MapPin} label="Near me" to="/near-me" /><BigButton icon={Salad} label="Healthy food" to="/healthy-food" /><BigButton icon={CarTaxiFront} label="Book a cab" to="/book-a-cab" /></section></div></main>
      </div>
      <div className="md:hidden">
      <header className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
        <div className="flex min-w-0 items-center gap-2"><img src="/old-touch-mark.svg" alt="" width={36} height={36} className="shrink-0" /><h1 className="text-xl font-semibold leading-tight tracking-tight">Old Touch</h1></div>
        <Link to="/profile" aria-label="Profile and settings" className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl border bg-card px-2.5 py-2 text-sm font-bold hover:bg-accent">
          <UserRound className="size-4 shrink-0" aria-hidden="true" /> Settings
        </Link>
      </header>
      <main className="grid min-w-0 gap-5 px-4 pb-6 sm:px-6">
        <div><h2 className="text-3xl font-semibold leading-tight">Welcome to Old Touch</h2><p className="mt-1 text-base text-muted-foreground">Stay connected and find help when you need it.</p></div>
        <BigButton variant="emergency" icon={AlertTriangle} label="Emergency" to="/emergency" />
        <section aria-label="Stay in touch" className="grid gap-2">
          <h2 className="text-xl font-semibold">Stay in touch</h2>
          <BigButton icon={MessageCircle} label="Friends & chats" to="/social" />
          <BigButton icon={Users} label="My community" to="/community" />
          <BigButton icon={CalendarPlus} label="Host an event" to="/host-event" />
          <BigButton icon={Bell} label="Alerts" to="/notifications" />
        </section>
        <section aria-label="Places and travel" className="grid gap-2 border-t border-border pt-4">
          <h2 className="text-xl font-semibold">Places and travel</h2>
          <BigButton icon={MapPin} label="Near me" to="/near-me" />
          <BigButton icon={Salad} label="Healthy food" to="/healthy-food" />
          <BigButton icon={CarTaxiFront} label="Book a cab" to="/book-a-cab" />
        </section>
        <div className="mt-1"><QuickTextSize /></div>
      </main>
      </div>
    </AppShell>
  );
}
