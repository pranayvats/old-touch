import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { FormField } from "@/components/FormField";
import { Card } from "@/components/Card";
import { MapplsPlacePicker } from "@/components/MapplsPlacePicker";
import { readDraft, writeDraft } from "@/lib/session-drafts";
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
  const [requestId, setRequestId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [account, setAccount] = useState("");
  const scope = "event:" + name;
  const [draftWarning, setDraftWarning] = useState(false);

  useEffect(() => {
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setError("Please sign in before creating an event."); return; }
      const restored = readDraft(user.id, scope);
      if (restored) {
        try {
          const draft = JSON.parse(restored);
          setEventName(draft.eventName ?? name);
          setDescription(draft.description ?? "");
          setDate(draft.date ?? "");
          setStartTime(draft.startTime ?? "");
          setEndTime(draft.endTime ?? "");
          setLocation(draft.location ?? "");
          setMapLocation(draft.mapLocation ?? null);
          setSelected(Array.isArray(draft.selected) ? draft.selected : []);
          setRequestId(typeof draft.requestId === "string" ? draft.requestId : null);
        } catch { /* Ignore an unreadable draft. */ }
      }
      setAccount(user.id);

      const { data: profile } = await supabase.from("profiles").select("city").eq("id", user.id).maybeSingle();
      const city = profile?.city?.trim();
      let query = supabase.from("profiles").select("id,full_name,city").neq("id", user.id).order("full_name");
      if (city) query = query.eq("city", city);

      const { data, error: peopleError } = await query;
      if (peopleError) setError(peopleError.message);
      setPeople(data ?? []);
    })();
  }, [scope, name]);

  useEffect(() => {
    if (!account || message) return;
    setDraftWarning(!writeDraft(account, scope, JSON.stringify({ eventName, description, date, startTime, endTime, location, mapLocation, selected, requestId })));
  }, [account, scope, eventName, description, date, startTime, endTime, location, mapLocation, selected, requestId, message]);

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

    const startsAtDate = new Date(`${date}T${startTime}`);
    const endsAtDate = endTime ? new Date(`${date}T${endTime}`) : null;
    if (Number.isNaN(startsAtDate.getTime()) || (endsAtDate && Number.isNaN(endsAtDate.getTime()))) {
      setError("Please enter a valid date and time."); setSaving(false); return;
    }
    if (endsAtDate && endsAtDate <= startsAtDate) { setError("End time must be after the start time."); setSaving(false); return; }
    if (!requestId && startsAtDate <= new Date()) { setError("Please choose a future date and time."); setSaving(false); return; }
    if (selected.length > 50) { setError("Choose no more than 50 people."); setSaving(false); return; }
    const id = requestId ?? crypto.randomUUID();
    setRequestId(id);
    writeDraft(user.id, scope, JSON.stringify({ eventName, description, date, startTime, endTime, location, mapLocation, selected, requestId: id }));
    const invitees = selected.filter((person) => person !== user.id);
    try {
      const { data, error: eventError } = await supabase.rpc("create_event_with_invites", {
        p_id: id, p_name: eventName.trim(), p_description: description.trim() || null,
        p_starts_at: startsAtDate.toISOString(), p_ends_at: endsAtDate?.toISOString() ?? null,
        p_location: location.trim(), p_lat: mapLocation?.position?.lat ?? null,
        p_lng: mapLocation?.position?.lng ?? null, p_invitees: invitees,
      });
      if (eventError || !data) { setError("Could not confirm the event. Try again to check or finish the same event."); return; }
      writeDraft(user.id, scope, "");
      setSavedEventId(data);
      setMessage("Event saved. You can find it in My Community.");
    } catch { setError("Connection lost. Try again to check or finish the same event."); }
    finally { setSaving(false); }
  };

  return (
    <AppShell>
      <PageHeader title="Event Details" backTo="/host-event" />
      <main className="workspace-page flex flex-1 flex-col gap-5 p-5">
        {draftWarning && <p role="status">This browser cannot keep your draft. Please keep this page open until you finish.</p>}
        {!savedEventId && <fieldset disabled={saving || !account || Boolean(requestId)} className="workspace-split workspace-split--equal min-w-0">
        <section className="workspace-panel workspace-stack" aria-label="Event details">
        <h2 className="hidden text-xl font-semibold md:block">Event details</h2>
        <FormField label="Event name" placeholder="Evening walk together" value={eventName} onChange={setEventName} />
        <FormField label="Description" optional placeholder="Tell people what the event is about" multiline value={description} onChange={setDescription} />
        <div className="grid gap-4 min-[540px]:grid-cols-2">
          <FormField label="Date" type="date" value={date} onChange={setDate} />
          <FormField label="Start time" type="time" value={startTime} onChange={setStartTime} />
        </div>
        <FormField label="End time" optional type="time" value={endTime} onChange={setEndTime} />
        </section>
        <section className="workspace-panel workspace-stack" aria-label="Location and guests">
        <h2 className="hidden text-xl font-semibold md:block">Location & guests</h2>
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
        </section>
        </fieldset>}
        {error && <p role="alert" className="rounded-2xl bg-destructive/10 p-4 font-bold text-destructive">{error}</p>}
        {message && <p role="status" className="rounded-2xl bg-primary/10 p-5 text-center text-xl font-black">{message}</p>}
        {!message && <button type="button" onClick={createEvent} disabled={!account || saving || !eventName.trim() || !date || !startTime || !location.trim()} className="mt-2 w-full rounded-3xl bg-primary md:w-fit md:self-end px-6 py-5 text-2xl font-extrabold text-primary-foreground disabled:opacity-50">{saving ? "Creating…" : requestId ? "Try saving again" : "Create event"}</button>}
        {savedEventId && <Link to="/community" className="rounded-3xl border-2 px-6 py-4 text-center text-lg font-bold">Go to My Community</Link>}
      </main>
    </AppShell>
  );
}

