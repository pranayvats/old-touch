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

  // This route is also the parent of /emergency/contact and
  // /emergency/contacts, so render the child screen in place.
  if (pathname !== "/emergency") return <Outlet />;

  return (
    <AppShell>
      <PageHeader title="Emergency" />
      <main className="flex flex-col gap-3 p-4 sm:p-5">
        <a
          href="tel:112"
          className="grid w-full grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-emergency px-3 py-4 text-2xl font-black text-emergency-foreground shadow-md active:opacity-90"
        >
          <PhoneCall className="size-7 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span className="min-w-0 break-words text-left">Call 112<span className="block text-base font-semibold">Emergency services</span></span>
        </a>

        <Link to="/emergency/contact" search={{ reason: undefined }} className="grid min-h-14 grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 rounded-2xl border-2 border-border bg-card px-3 py-3 text-left font-extrabold">
          <Users className="size-6 shrink-0" aria-hidden="true" /> <span className="min-w-0">Call a contact</span>
        </Link>

        <details className="min-w-0 rounded-2xl border-2 bg-card group">
          <summary className="grid min-h-14 cursor-pointer list-none grid-cols-[1.75rem_minmax(0,1fr)] items-center gap-3 px-3 py-3 font-extrabold [&::-webkit-details-marker]:hidden"><ChevronDown className="size-6 shrink-0 group-open:rotate-180" aria-hidden="true" /><span>Reason for calling</span></summary>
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
          <ContactRound className="size-6 shrink-0" aria-hidden="true" /> <span>Manage contacts</span>
        </Link>
      </main>
    </AppShell>
  );
}

