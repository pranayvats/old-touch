import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Image,
  MapPin,
  Mic,
  Search,
  Send,
  Square,
  Users,
  SquarePen,
  UserRound,
} from "lucide-react";
import { ExternalMapLink } from "@/components/ExternalMapLink";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Card } from "@/components/Card";
import { readDraft, writeDraft } from "@/lib/session-drafts";
import { getCurrentPosition, describeLocationError } from "@/lib/nearby";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/social-messages")({
  component: SocialMessagesScreen,
});
type Person = { id: string; full_name: string; avatar_url: string | null };
type Chat = {
  id: string;
  name: string;
  group: boolean;
  avatar?: string | null;
};
type Kind = "text" | "image" | "gif" | "audio" | "location";
type Message = {
  id: string;
  sender_id: string;
  content: string;
  created_at: string;
  kind: Kind;
  attachment_path: string | null;
  latitude: number | null;
  longitude: number | null;
};
const bucket = "old-touch-chat-media";
const fields =
  "id,sender_id,content,created_at,kind,attachment_path,latitude,longitude";
const types = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
]);
function Media({ message }: { message: Message }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    if (!message.attachment_path) return;
    const refresh = () =>
      void supabase.storage
        .from(bucket)
        .createSignedUrl(message.attachment_path!, 1800)
        .then(({ data, error }) => {
          if (live) {
            setUrl(data?.signedUrl ?? "");
            setFailed(!!error);
          }
        });
    refresh();
    const timer = window.setInterval(refresh, 25 * 60 * 1000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [message.attachment_path]);
  if (
    message.kind === "location" &&
    message.latitude !== null &&
    message.longitude !== null
  )
    return (
      <ExternalMapLink
        place={{ position: { lat: message.latitude, lng: message.longitude } }}
        action="search"
        compact
        label="View location"
      />
    );
  if (!message.attachment_path)
    return <p className="whitespace-pre-wrap break-words">{message.content}</p>;
  if (!url)
    return <p>{failed ? "Attachment unavailable" : "Loading attachment…"}</p>;
  return message.kind === "audio" ? (
    <audio controls preload="none" src={url} className="max-w-full" />
  ) : (
    <img
      src={url}
      alt={message.content}
      loading="lazy"
      className="max-h-72 rounded-xl object-contain"
    />
  );
}

function SocialMessagesScreen() {
  const [uid, setUid] = useState("");
  const [name, setName] = useState("Messages");
  const [friends, setFriends] = useState<Person[]>([]);
  const [groups, setGroups] = useState<Chat[]>([]);
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<Set<string>>(new Set());
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [compose, setCompose] = useState(false);
  const [newGroup, setNewGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [members, setMembers] = useState<string[]>([]);
  const [recording, setRecording] = useState(false);
  const [voice, setVoice] = useState<Blob | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const gif = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const scrollOnNew = useRef(true);
  const current = useRef("");
  const recordTimer = useRef<number | undefined>(undefined);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      clearTimeout(recordTimer.current);
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  const loadGroups = async () => {
    const { data, error: e } = await supabase
      .from("chat_groups")
      .select("id,name")
      .order("created_at", { ascending: false });
    if (e) throw e;
    const list = (data ?? []).map((g) => ({ ...g, group: true }));
    setGroups(list);
    return list;
  };
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (!user) throw new Error("Please sign in again.");
        if (!live) return;
        setUid(user.id);
        const [me, rels] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("social_friends")
            .select("requester_id,addressee_id")
            .eq("status", "accepted")
            .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
        ]);
        if (rels.error) throw rels.error;
        if (!live) return;
        setName(me.data?.full_name || "Messages");
        const ids = (rels.data ?? []).map((r) =>
          r.requester_id === user.id ? r.addressee_id : r.requester_id,
        );
        let ff: Person[] = [];
        if (ids.length) {
          const result = await supabase
            .from("profiles")
            .select("id,full_name,avatar_url")
            .in("id", ids)
            .order("full_name");
          if (result.error) throw result.error;
          ff = result.data ?? [];
        }
        if (!live) return;
        setFriends(ff);
        const gg = await loadGroups();
        const id = new URLSearchParams(location.search).get("id");
        const f = ff.find((p) => p.id === id);
        const g = gg.find((p) => p.id === id);
        if (live && (f || g))
          openChat(
            g ?? {
              id: f!.id,
              name: f!.full_name,
              avatar: f!.avatar_url,
              group: false,
            },
            user.id,
          );
      } catch {
        if (live) setError("Chats could not load. Please reopen this page.");
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!uid) return;
    const refresh = () => {
      if (!document.hidden) void loadGroups().catch(() => undefined);
    };
    const timer = window.setInterval(refresh, 20000);
    const channel = supabase
      .channel("group-list-" + uid)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "chat_group_members",
          filter: "user_id=eq." + uid,
        },
        refresh,
      )
      .subscribe();
    return () => {
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [uid]);
  const openChat = (next: Chat, user = uid) => {
    if (busy || recording) return;
    current.current = next.id;
    setChat(next);
    setMessages([]);
    setChatLoading(true);
    setVoice(null);
    setCompose(false);
    setError("");
    scrollOnNew.current = true;
    setDraft(readDraft(user, "message:" + next.id));
    window.history.replaceState(
      window.history.state,
      "",
      `/social-messages?id=${encodeURIComponent(next.id)}`,
    );
  };
  const closeChat = () => {
    if (busy || recording) return;
    current.current = "";
    setChat(null);
    setMessages([]);
    setVoice(null);
    setError("");
    window.history.replaceState(window.history.state, "", "/social-messages");
  };
  useEffect(() => {
    if (!chat || !uid) return;
    let live = true;
    const id = chat.id;
    const reload = async () => {
      let q = supabase
        .from(chat.group ? "chat_group_messages" : "social_messages")
        .select(fields);
      q = chat.group
        ? q.eq("group_id", id)
        : q.or(
            `and(sender_id.eq.${uid},recipient_id.eq.${id}),and(sender_id.eq.${id},recipient_id.eq.${uid})`,
          );
      const { data, error: e } = await q
        .order("created_at", { ascending: false })
        .limit(200);
      if (!live || current.current !== id) return;
      if (e) setError("Messages could not load. Try again.");
      else
        setMessages((old) =>
          [
            ...new Map(
              [...old, ...((data ?? []) as Message[])].map((m) => [m.id, m]),
            ).values(),
          ].sort((a, b) => a.created_at.localeCompare(b.created_at)),
        );
      setChatLoading(false);
    };
    void reload();
    const channel = supabase
      .channel(`messages-${uid}-${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: chat.group ? "chat_group_messages" : "social_messages",
        },
        () => void reload(),
      )
      .subscribe();
    const timer = window.setInterval(() => {
      if (!document.hidden) void reload();
    }, 15000);
    return () => {
      live = false;
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [chat, uid]);
  useEffect(() => {
    if (messages.length && scrollOnNew.current)
      bottom.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);
  useEffect(() => {
    if (!uid || !query.trim()) {
      setMatches(new Set());
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      const term = query.trim().replace(/[%_]/g, "");
      if (!term) return;
      void Promise.all([
        supabase
          .from("social_messages")
          .select("sender_id,recipient_id")
          .ilike("content", `%${term}%`)
          .limit(100),
        supabase
          .from("chat_group_messages")
          .select("group_id")
          .ilike("content", `%${term}%`)
          .limit(100),
      ]).then(([a, b]) => {
        if (live)
          setMatches(
            new Set([
              ...(a.data ?? []).map((m) =>
                m.sender_id === uid ? m.recipient_id : m.sender_id,
              ),
              ...(b.data ?? []).map((m) => m.group_id),
            ]),
          );
      });
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [uid, query]);
  const send = async (
    kind: Kind = "text",
    file?: Blob,
    coords?: { latitude: number; longitude: number },
  ) => {
    if (!chat || busy || !uid) return;
    const text =
      kind === "text"
        ? draft.trim()
        : kind === "image"
          ? "Photo"
          : kind === "gif"
            ? "GIF"
            : kind === "audio"
              ? "Voice message"
              : "Location";
    if (!text) return;
    setBusy(true);
    setError("");
    let path: string | null = null;
    try {
      if (file) {
        const mime = file.type.split(";")[0] ?? "";
        if (!types.has(mime) || file.size > 10 * 1024 * 1024)
          throw new Error("Choose a supported file under 10 MB.");
        path =
          (chat.group
            ? `group/${chat.id}/${uid}`
            : `direct/${uid}/${chat.id}`) +
          "/" +
          crypto.randomUUID() +
          "." +
          mime.split("/")[1];
        const { error: e } = await supabase.storage
          .from(bucket)
          .upload(path, file, { contentType: mime, upsert: false });
        if (e) throw e;
      }
      const { data, error: e } = await supabase
        .from(chat.group ? "chat_group_messages" : "social_messages")
        .insert({
          sender_id: uid,
          ...(chat.group ? { group_id: chat.id } : { recipient_id: chat.id }),
          content: text,
          kind,
          attachment_path: path,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
        })
        .select(fields)
        .single();
      if (e) throw e;
      if (kind === "text") {
        setDraft("");
        writeDraft(uid, "message:" + chat.id, "");
      }
      if (kind === "audio") setVoice(null);
      scrollOnNew.current = true;
      if (data)
        setMessages((m) =>
          m.some((x) => x.id === data.id) ? m : [...m, data as Message],
        );
    } catch (e) {
      if (path) await supabase.storage.from(bucket).remove([path]);
      setError(e instanceof Error ? e.message : "Could not send. Try again.");
    } finally {
      setBusy(false);
    }
  };
  const sendLocation = async () => {
    if (!window.confirm("Share your current location with this chat?")) return;
    setError("");
    try {
      const { coords } = await getCurrentPosition();
      if (current.current === chat?.id)
        await send("location", undefined, {
          latitude: coords.latitude,
          longitude: coords.longitude,
        });
    } catch (e) {
      setError(describeLocationError(e));
    }
  };
  const record = async () => {
    if (recording) {
      recorder.current?.stop();
      clearTimeout(recordTimer.current);
      return;
    }
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Voice recording is not supported on this device.");
      return;
    }
    setError("");
    const id = chat?.id;
    try {
      const obtained = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      if (!active.current || current.current !== id) {
        obtained.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = obtained;
      const mime = ["audio/webm", "audio/mp4", "audio/ogg"].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      const r = new MediaRecorder(obtained, mime ? { mimeType: mime } : {});
      recorder.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      r.onstop = () => {
        obtained.getTracks().forEach((t) => t.stop());
        clearTimeout(recordTimer.current);
        if (active.current) {
          setRecording(false);
          if (current.current === id && chunks.length)
            setVoice(
              new Blob(chunks, { type: r.mimeType.split(";")[0] ?? "" }),
            );
        }
      };
      r.start();
      setRecording(true);
      recordTimer.current = window.setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 60000);
    } catch {
      stream.current?.getTracks().forEach((t) => t.stop());
      setError("Microphone access was not granted.");
    }
  };
  const createGroup = async () => {
    if (!groupName.trim() || !members.length || busy) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: e } = await supabase.rpc("create_chat_group", {
        group_name: groupName.trim(),
        member_ids: members,
      });
      if (e) throw e;
      await loadGroups();
      setNewGroup(false);
      setGroupName("");
      setMembers([]);
      openChat({ id: data, name: groupName.trim(), group: true });
    } catch {
      setError(
        "Could not create the group. Choose accepted friends and try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  const list: Chat[] = [
    ...groups,
    ...friends.map((f) => ({
      id: f.id,
      name: f.full_name,
      avatar: f.avatar_url,
      group: false,
    })),
  ];
  const shown = list.filter(
    (c) =>
      !query.trim() ||
      c.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      matches.has(c.id),
  );
  const pick = (input: HTMLInputElement, kind: Kind) => {
    const f = input.files?.[0];
    input.value = "";
    if (f) void send(kind, f);
  };
  if (loading)
    return (
      <AppShell>
        <LoadingScreen message="Loading chats…" />
      </AppShell>
    );
  return (
    <AppShell>
      <PageHeader title={name} />
      <main className="workspace-page workspace-split workspace-split--side gap-3 p-3 md:p-5">
        <aside className={chat ? "hidden md:block" : "min-w-0"}>
          <Card>
            <div className="flex items-center gap-2">
              <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-2xl border px-3">
                <Search className="size-5 shrink-0" />
                <input
                  aria-label="Search chats or messages"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search chats"
                  className="min-w-0 flex-1 bg-transparent outline-none"
                />
              </label>
              <button
                type="button"
                className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary"
                aria-label="New group"
                onClick={() => {
                  setNewGroup(!newGroup);
                  setCompose(false);
                }}
              >
                <Users />
              </button>
              <button
                type="button"
                className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary"
                aria-label="Compose chat"
                onClick={() => {
                  setCompose(!compose);
                  setNewGroup(false);
                }}
              >
                <SquarePen />
              </button>
            </div>
            {newGroup && (
              <div className="mt-3 space-y-3">
                <h2 className="font-bold">New group</h2>
                <input
                  className="w-full rounded-xl border bg-background p-3"
                  placeholder="Group name"
                  aria-label="Group name"
                  maxLength={80}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                />
                {friends.map((f) => (
                  <label
                    key={f.id}
                    className="flex min-h-12 items-center gap-3"
                  >
                    <input
                      type="checkbox"
                      checked={members.includes(f.id)}
                      onChange={(e) =>
                        setMembers((v) =>
                          e.target.checked
                            ? [...v, f.id]
                            : v.filter((x) => x !== f.id),
                        )
                      }
                    />
                    {f.full_name}
                  </label>
                ))}
                <button
                  type="button"
                  disabled={
                    !members.length ||
                    members.length > 19 ||
                    !groupName.trim() ||
                    busy
                  }
                  onClick={() => void createGroup()}
                  className="w-full rounded-xl bg-primary p-3 font-bold text-primary-foreground disabled:opacity-50"
                >
                  Create group
                </button>
              </div>
            )}
            {compose && (
              <p className="mt-3 font-semibold">
                Choose a friend below to start a chat.
              </p>
            )}
            {shown.map((c) => (
              <button
                type="button"
                key={c.id}
                aria-pressed={chat?.id === c.id}
                onClick={() => openChat(c)}
                className={`mt-2 flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 text-left font-semibold ${chat?.id === c.id ? "bg-secondary" : "hover:bg-muted"}`}
              >
                {c.avatar ? (
                  <img
                    src={c.avatar}
                    alt=""
                    className="size-10 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted">
                    {c.group ? <Users /> : <UserRound />}
                  </span>
                )}
                <span className="min-w-0 break-words">{c.name}</span>
              </button>
            ))}
            {!list.length && (
              <Link
                to="/social"
                hash="find-friends"
                className="mt-4 block text-primary underline"
              >
                Find friends to start a chat
              </Link>
            )}
          </Card>
        </aside>
        <section
          className={chat ? "min-w-0" : "hidden md:block"}
          aria-label="Chat"
        >
          <Card>
            <div className="workspace-chat flex min-h-[55vh] min-w-0 flex-col">
              <div className="flex items-center gap-2 border-b pb-2">
                {chat && (
                  <button
                    type="button"
                    onClick={closeChat}
                    disabled={busy || recording}
                    aria-label="Back to chats"
                    className="grid size-12 place-items-center rounded-xl md:hidden"
                  >
                    <ArrowLeft />
                  </button>
                )}
                <h2 className="min-w-0 break-words text-lg font-semibold">
                  {chat?.name || "Choose a conversation"}
                </h2>
              </div>
              <div
                className="chat-message-list flex-1 space-y-3 overflow-y-auto py-4"
                onScroll={(e) => {
                  const t = e.currentTarget;
                  scrollOnNew.current =
                    t.scrollHeight - t.scrollTop - t.clientHeight < 100;
                }}
              >
                {chatLoading ? (
                  <div className="skeleton-block h-16 rounded-xl" />
                ) : chat && !messages.length ? (
                  <p className="text-center text-muted-foreground">
                    Start the conversation.
                  </p>
                ) : null}
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender_id === uid ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[88%] min-w-0 rounded-2xl px-3 py-2 ${m.sender_id === uid ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                    >
                      {chat?.group && m.sender_id !== uid && (
                        <p className="text-xs font-bold">
                          {friends.find((f) => f.id === m.sender_id)
                            ?.full_name || "Group member"}
                        </p>
                      )}
                      <Media message={m} />
                      <p className="mt-1 text-xs opacity-80">
                        {new Date(m.created_at).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              {chat && (
                <div className="border-t pt-2">
                  {voice && (
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span>Voice message ready</span>
                      <button
                        type="button"
                        onClick={() => void send("audio", voice)}
                        disabled={busy}
                        className="rounded-xl bg-primary px-3 py-2 text-primary-foreground"
                      >
                        Send
                      </button>
                      <button
                        type="button"
                        onClick={() => setVoice(null)}
                        disabled={busy}
                        className="rounded-xl border px-3 py-2"
                      >
                        Discard
                      </button>
                    </div>
                  )}
                  <div className="chat-composer">
                    <button
                      type="button"
                      aria-label="Take photo"
                      disabled={busy || recording}
                      className="chat-tool bg-primary text-primary-foreground"
                      onClick={() => camera.current?.click()}
                    >
                      <Camera />
                    </button>
                    <div className="chat-pill">
                      <input
                        aria-label="Message"
                        value={draft}
                        maxLength={5000}
                        disabled={busy}
                        placeholder="Message"
                        onChange={(e) => {
                          setDraft(e.target.value);
                          writeDraft(uid, "message:" + chat.id, e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                            e.preventDefault();
                            void send();
                          }
                        }}
                      />
                      {draft.trim() && (
                        <button
                          type="button"
                          className="chat-tool"
                          aria-label="Send message"
                          disabled={busy}
                          onClick={() => void send()}
                        >
                          <Send />
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      className="chat-tool"
                      aria-label={recording ? "Stop recording" : "Record voice"}
                      disabled={busy}
                      onClick={() => void record()}
                    >
                      {recording ? (
                        <Square className="text-destructive" />
                      ) : (
                        <Mic />
                      )}
                    </button>
                    <button
                      type="button"
                      className="chat-tool font-bold text-xs"
                      aria-label="Choose GIF"
                      disabled={busy || recording}
                      onClick={() => gif.current?.click()}
                    >
                      GIF
                    </button>
                    <button
                      type="button"
                      className="chat-tool"
                      aria-label="Gallery"
                      disabled={busy || recording}
                      onClick={() => gallery.current?.click()}
                    >
                      <Image />
                    </button>
                    <button
                      type="button"
                      className="chat-tool"
                      aria-label="Share location"
                      disabled={busy || recording}
                      onClick={() => void sendLocation()}
                    >
                      <MapPin />
                    </button>
                  </div>
                  <input
                    ref={camera}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    hidden
                    onChange={(e) => pick(e.currentTarget, "image")}
                  />
                  <input
                    ref={gallery}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    onChange={(e) => pick(e.currentTarget, "image")}
                  />
                  <input
                    ref={gif}
                    type="file"
                    accept="image/gif"
                    hidden
                    onChange={(e) => pick(e.currentTarget, "gif")}
                  />
                  {recording && (
                    <p role="status" className="text-sm text-destructive">
                      Recording… tap stop when finished.
                    </p>
                  )}
                  {busy && (
                    <p role="status" className="text-sm">
                      Sending…
                    </p>
                  )}
                </div>
              )}
            </div>
          </Card>
        </section>
        {error && (
          <p
            role="alert"
            className="workspace-span rounded-xl bg-destructive/10 p-3 text-destructive"
          >
            {error}
          </p>
        )}
      </main>
    </AppShell>
  );
}
