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
      <main className="flex flex-col gap-5 p-5">
        <a
          href="tel:112"
          className="flex w-full items-center justify-center gap-3 rounded-3xl bg-emergency px-4 py-6 text-3xl font-black text-emergency-foreground shadow-md active:opacity-90"
        >
          <PhoneCall className="size-8 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span className="min-w-0 break-words text-left">Call 112<span className="block text-base font-semibold">Emergency services in India</span></span>
        </a>

        <Link to="/emergency/contact" search={{ reason: undefined }} className="flex min-h-14 items-center justify-center gap-3 rounded-2xl border-2 border-border bg-card px-4 py-3 text-center font-extrabold">
          <Users className="size-6 shrink-0" aria-hidden="true" /> Call a saved contact
        </Link>

        <details className="min-w-0 rounded-2xl border bg-card p-3">
          <summary className="min-h-12 cursor-pointer break-words py-2 text-lg font-extrabold">Choose a reason for calling</summary>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-3">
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
          className="mt-2 flex items-center justify-center gap-3 rounded-3xl border-2 border-border bg-card px-3 py-4 text-center text-lg font-extrabold text-foreground active:bg-accent"
        >
          <Users className="h-6 w-6" aria-hidden="true" /> Manage my emergency
          contacts
        </Link>
      </main>
    </AppShell>
  );
}
