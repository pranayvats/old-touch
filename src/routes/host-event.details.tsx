import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { FormField } from "@/components/FormField";
import { Card } from "@/components/Card";
import { MapplsPlacePicker } from "@/components/MapplsPlacePicker";
import { supabase } from "@/lib/supabase";
import type { MapplsPlace } from "@/lib/mappls";

export const Route = createFileRoute("/host-event/details")({
  validateSearch: (search: Record<string, unknown>) => ({ name: typeof search["name"] === "string" ? (search["name"] as string) : "" }),
  component: EventDetailsScreen,
});

type Person = { id: string; full_name: string; city: string | null };

function EventDetailsScreen() {
  const { name } = Route.useSearch();
  const [eventName, setEventName] = useState(name);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [location, setLocation] = useState("");
  const [mapLocation, setMapLocation] = useState<MapplsPlace | null>(null);
  const [inviteText, setInviteText] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [savedEventId, setSavedEventId] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase.from("profiles").select("city").eq("id", user.id).maybeSingle();
      const city = profile?.city?.trim();
      let query = supabase.from("profiles").select("id,full_name,city").neq("id", user.id).order("full_name");
      if (city) query = query.eq("city", city);

      const { data, error: peopleError } = await query;
      if (peopleError) setError(peopleError.message);
      setPeople(data ?? []);
    })();
  }, []);

  const filteredPeople = people.filter((p) => p.full_name.toLowerCase().includes(inviteText.trim().toLowerCase()));
  const togglePerson = (id: string) => setSelected((current) => current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);

  const handleMapLocation = useCallback((selectedLocation: MapplsPlace) => {
    setMapLocation(selectedLocation);
    setLocation([selectedLocation.name, selectedLocation.address].filter(Boolean).join(", "));
  }, []);

  const createEvent = async () => {
    if (!eventName.trim() || !date || !startTime || !location.trim() || saving || message) return;
    setSaving(true); setError(""); setMessage("");
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) { setError("Please log in again."); setSaving(false); return; }

    let eventId = savedEventId;
    if (!eventId) {
      const startsAtDate = new Date(`${date}T${startTime}`);
      const endsAtDate = endTime ? new Date(`${date}T${endTime}`) : null;
      if (Number.isNaN(startsAtDate.getTime()) || (endsAtDate && Number.isNaN(endsAtDate.getTime()))) {
        setError("Please enter a valid date and time."); setSaving(false); return;
      }
      if (endsAtDate && endsAtDate <= startsAtDate) { setError("End time must be after the start time."); setSaving(false); return; }
      if (startsAtDate <= new Date()) { setError("Please choose a future date and time."); setSaving(false); return; }

      const { data: event, error: eventError } = await supabase.from("events").insert({
        host_id: user.id,
        name: eventName.trim(),
        description: description.trim() || null,
        starts_at: startsAtDate.toISOString(),
        ends_at: endsAtDate?.toISOString() ?? null,
        location_name: location.trim(),
        location_lat: mapLocation?.position?.lat ?? null,
        location_lng: mapLocation?.position?.lng ?? null,
      }).select("id").single();
      if (eventError || !event) { setError(eventError?.message || "Could not create event."); setSaving(false); return; }
      eventId = event.id;
      setSavedEventId(eventId);
    }

    const invitees = selected.filter((id) => id !== user.id);
    if (invitees.length) {
      const { error: inviteError } = await supabase.from("event_invites").insert(invitees.map((invitee_id) => ({ event_id: eventId, invitee_id, status: "pending" })));
      if (inviteError) {
        setError("Your event is saved. Try sending the invitations again.");
        setSaving(false);
        return;
      }
    }

    setMessage(invitees.length ? `✓ Event created and ${invitees.length} invitation${invitees.length === 1 ? "" : "s"} sent!` : "✓ Event created successfully!");
    setSaving(false);
  };

  return (
    <AppShell>
      <PageHeader title="Event Details" backTo="/host-event" />
      <main className="flex flex-1 flex-col gap-5 p-5">
        {!savedEventId && <fieldset disabled={saving} className="min-w-0 space-y-5">
        <FormField label="Event name" placeholder="Evening walk together" value={eventName} onChange={setEventName} />
        <FormField label="Description" optional placeholder="Tell people what the event is about" multiline value={description} onChange={setDescription} />
        <div className="grid gap-4 min-[540px]:grid-cols-2">
          <FormField label="Date" type="date" value={date} onChange={setDate} />
          <FormField label="Start time" type="time" value={startTime} onChange={setStartTime} />
        </div>
        <FormField label="End time" optional type="time" value={endTime} onChange={setEndTime} />
        <FormField label="Location" placeholder="Community hall, Sector 12" value={location} onChange={(value) => { setLocation(value); setMapLocation(null); }} />
        <MapplsPlacePicker value={mapLocation} onLocationChange={handleMapLocation} />
        <FormField label="Find people to invite" placeholder="Search by name" value={inviteText} onChange={setInviteText} />
        <div className="flex flex-col gap-2">
          {filteredPeople.slice(0, 8).map((person) => (
            <button key={person.id} type="button" aria-pressed={selected.includes(person.id)} onClick={() => togglePerson(person.id)} className={`rounded-2xl border-2 p-4 text-left text-lg font-bold ${selected.includes(person.id) ? "border-primary bg-primary/10" : "border-border"}`}>
              {selected.includes(person.id) ? "✓ " : "○ "}{person.full_name}
            </button>
          ))}
          {inviteText.trim() && filteredPeople.length === 0 && <p className="rounded-2xl bg-muted p-4 text-base font-semibold text-muted-foreground">No people found in your community.</p>}
        </div>
        {selected.length > 0 && <Card><p className="text-lg font-bold">{selected.length} person{selected.length === 1 ? "" : "s"} selected</p></Card>}
        </fieldset>}
        {error && <p role="alert" className="rounded-2xl bg-destructive/10 p-4 font-bold text-destructive">{error}</p>}
        {message && <p role="status" className="rounded-2xl bg-primary/10 p-5 text-center text-xl font-black">{message}</p>}
        {!message && <button type="button" onClick={createEvent} disabled={saving || !eventName.trim() || !date || !startTime || !location.trim()} className="mt-2 w-full rounded-3xl bg-primary px-6 py-5 text-2xl font-extrabold text-primary-foreground disabled:opacity-50">{saving ? (savedEventId ? "Sending invitations…" : "Creating…") : savedEventId ? "Retry invitations" : "Create event"}</button>}
        {savedEventId && <Link to="/community" className="rounded-3xl border-2 px-6 py-4 text-center text-lg font-bold">Go to My Community</Link>}
      </main>
    </AppShell>
  );
}
