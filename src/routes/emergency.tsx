import {
  createFileRoute,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "@tanstack/react-router";
import {
  HeartPulse,
  PersonStanding,
  Activity,
  Wind,
  Bandage,
  CircleHelp,
  PhoneCall,
  Users,
  ChevronDown,
  ContactRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { BigButton } from "@/components/BigButton";
import type { EmergencyReason } from "@/lib/emergency";

export const Route = createFileRoute("/emergency")({
  head: () => ({
    meta: [
      { title: "Emergency — Old Touch" },
      {
        name: "description",
        content: "Call 112 straight away or tell us what is wrong to get help.",
      },
      { property: "og:title", content: "Emergency — Old Touch" },
      {
        property: "og:description",
        content: "Call 112 straight away or tell us what is wrong to get help.",
      },
    ],
  }),
  component: EmergencyScreen,
});

const options: { icon: typeof HeartPulse; label: EmergencyReason }[] = [
  { icon: HeartPulse, label: "Heart problem" },
  { icon: PersonStanding, label: "Fainted" },
  { icon: Activity, label: "Severe pain" },
  { icon: Wind, label: "Breathing problem" },
  { icon: Bandage, label: "Injury" },
  { icon: CircleHelp, label: "Other" },
];

function EmergencyScreen() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) =>
      setSignedIn(!!session),
    );
    return () => subscription.unsubscribe();
  }, []);

  // This route is also the parent of /emergency/contact and
  // /emergency/contacts, so render the child screen in place.
  if (pathname !== "/emergency") return <Outlet />;

  if (signedIn !== true)
    return (
      <AppShell wide>
        <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-5">
          <h1 className="text-2xl font-semibold">Emergency</h1>
          <div className="rounded-2xl border bg-card p-5">
            <PhoneCall className="mb-3 size-9 text-destructive" />
            <h2 className="text-2xl font-semibold">Call 112?</h2>
            <p className="mt-2 text-muted-foreground">
              This will open your phone's dialler to contact emergency services.
            </p>
            <a
              href="tel:112"
              className="mt-5 flex min-h-12 items-center justify-center rounded-xl bg-emergency px-4 py-3 font-bold text-emergency-foreground"
            >
              Call 112
            </a>
            <Link
              to="/login"
              className="mt-3 flex min-h-12 items-center justify-center rounded-xl border font-semibold"
            >
              Cancel
            </Link>
          </div>
        </main>
      </AppShell>
    );

  return (
    <AppShell>
      <PageHeader title="Emergency" />
      <main className="flex flex-col gap-3 p-4 sm:p-5">
        <a
          href="tel:112"
          className="grid w-full grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-emergency px-3 py-4 text-2xl font-black text-emergency-foreground shadow-md active:opacity-90"
        >
          <PhoneCall
            className="size-7 shrink-0"
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span className="min-w-0 break-words text-left">
            Call 112
            <span className="block text-base font-semibold">
              Emergency services
            </span>
          </span>
        </a>

        <Link
          to="/emergency/contact"
          search={{ reason: undefined }}
          className="grid min-h-14 grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 rounded-2xl border-2 border-border bg-card px-3 py-3 text-left font-extrabold"
        >
          <Users className="size-6 shrink-0" aria-hidden="true" />{" "}
          <span className="min-w-0">Call a contact</span>
        </Link>

        <details className="min-w-0 rounded-2xl border-2 bg-card group">
          <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 px-3 py-3 font-extrabold [&::-webkit-details-marker]:hidden">
            <ChevronDown
              className="size-6 shrink-0 group-open:rotate-180"
              aria-hidden="true"
            />
            <span>Reason for calling</span>
          </summary>
          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 px-3 pb-3">
            {options.map((option) => (
              <BigButton
                key={option.label}
                icon={option.icon}
                label={option.label}
                onClick={() =>
                  navigate({
                    to: "/emergency/contact",
                    search: { reason: option.label },
                  })
                }
              />
            ))}
          </div>
        </details>

        <Link
          to="/emergency/contacts"
          className="grid min-h-14 grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 rounded-2xl border-2 border-border bg-card px-3 py-3 text-left font-extrabold text-foreground active:bg-accent"
        >
          <ContactRound className="size-6 shrink-0" aria-hidden="true" />{" "}
          <span>Manage contacts</span>
        </Link>
      </main>
    </AppShell>
  );
}
