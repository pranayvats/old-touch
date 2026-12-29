import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Search, Send } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { LoadingScreen } from "@/components/LoadingScreen";
import { Card } from "@/components/Card";
import { readDraft, writeDraft } from "@/lib/session-drafts";
import { useAppResume } from "@/hooks/use-app-resume";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/social-messages")({
  component: SocialMessagesScreen,
});

type Profile = {
  id: string;
  full_name: string;
  city: string | null;
  avatar_url: string | null;
};
type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  created_at: string;
};

function SocialMessagesScreen() {
  const [userId, setUserId] = useState("");
  const [myName, setMyName] = useState("Messages");
  const [query, setQuery] = useState("");
  const [messageMatches, setMessageMatches] = useState<Set<string>>(new Set());
  const [targetId, setTargetId] = useState("");
  const [target, setTarget] = useState<Profile | null>(null);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const activeConversation = useRef("");

  const loadMessages = async (uid: string, other: string) => {
    activeConversation.current = other;
    const { data, error: e } = await supabase
      .from("social_messages")
      .select("id,sender_id,recipient_id,content,created_at")
      .or(
        `and(sender_id.eq.${uid},recipient_id.eq.${other}),and(sender_id.eq.${other},recipient_id.eq.${uid})`,
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (activeConversation.current !== other) return;
    if (e) setError(e.message);
    else
      setMessages((current) => {
        const merged = new Map(
          [...((data ?? []) as Message[]), ...current].map((message) => [
            message.id,
            message,
          ]),
        );
        return [...merged.values()].sort(
          (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
        );
      });
  };

  useEffect(() => {
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setError("Please log in again.");
        setLoading(false);
        return;
      }
      setUserId(user.id);
      const { data: me } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();
      if (me?.full_name) setMyName(me.full_name);
      const id = new URLSearchParams(window.location.search).get("id") || "";
      setTargetId(id);
      const { data: rels } = await supabase
        .from("social_friends")
        .select("requester_id,addressee_id")
        .eq("status", "accepted")
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
      const ids = (rels ?? []).map((r) =>
        r.requester_id === user.id ? r.addressee_id : r.requester_id,
      );
      if (ids.length) {
        const { data: ps } = await supabase
          .from("profiles")
          .select("id,full_name,city,avatar_url")
          .in("id", ids)
          .order("full_name");
        setFriends((ps ?? []) as Profile[]);
      }
      if (id && ids.includes(id)) {
        const { data: p } = await supabase
          .from("profiles")
          .select("id,full_name,city,avatar_url")
          .eq("id", id)
          .maybeSingle();
        if (p) {
          setTarget(p as Profile);
          setDraft(readDraft(user.id, "message:" + id));
          await loadMessages(user.id, id);
        }
      }

      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!userId || !targetId) return;
    const channel = supabase
      .channel(`social-messages-${userId}-${targetId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "social_messages" },
        (payload) => {
          if (activeConversation.current !== targetId) return;
          const row = payload.new as Message;
          if (
            (row.sender_id === userId && row.recipient_id === targetId) ||
            (row.sender_id === targetId && row.recipient_id === userId)
          )
            setMessages((current) =>
              current.some((m) => m.id === row.id)
                ? current
                : [...current, row],
            );
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, targetId]);

  const selectFriend = (friend: Profile) => {
    if (friend.id === targetId || sending) return;
    setTarget(friend);
    setTargetId(friend.id);
    setMessages([]);
    setDraft(readDraft(userId, "message:" + friend.id));
    setError("");
    window.history.replaceState(
      window.history.state,
      "",
      `/social-messages?id=${encodeURIComponent(friend.id)}`,
    );
    void loadMessages(userId, friend.id);
  };
  const send = async () => {
    const text = draft.trim();
    if (!text || !userId || !targetId || sending) return;
    setSending(true);
    setError("");
    const { data, error: e } = await supabase
      .from("social_messages")
      .insert({ sender_id: userId, recipient_id: targetId, content: text })
      .select("id,sender_id,recipient_id,content,created_at")
      .single();
    if (e) setError(e.message);
    else {
      writeDraft(userId, "message:" + targetId, "");
      setDraft("");
      if (data)
        setMessages((current) =>
          current.some((m) => m.id === data.id)
            ? current
            : [...current, data as Message],
        );
    }
    setSending(false);
  };

  useAppResume(() => {
    if (userId && targetId && target) void loadMessages(userId, targetId);
  });

  useEffect(() => {
    const text = query.trim();
    if (!text || !userId) {
      setMessageMatches(new Set());
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      void supabase
        .from("social_messages")
        .select("sender_id,recipient_id")
        .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
        .ilike("content", `%${text.replace(/[%_]/g, "")}%`)
        .limit(100)
        .then(({ data }) => {
          if (live)
            setMessageMatches(
              new Set(
                (data ?? []).map((m) =>
                  m.sender_id === userId ? m.recipient_id : m.sender_id,
                ),
              ),
            );
        });
    }, 300);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [query, userId]);
  const filteredFriends = friends.filter(
    (f) =>
      !query.trim() ||
      f.full_name.toLowerCase().includes(query.toLowerCase().trim()) ||
      messageMatches.has(f.id),
  );
  const closeChat = () => {
    activeConversation.current = "";
    setTarget(null);
    setTargetId("");
    setMessages([]);
    window.history.replaceState(window.history.state, "", "/social-messages");
  };
  if (loading)
    return (
      <AppShell>
        <LoadingScreen message="Loading messages…" />
      </AppShell>
    );
  return (
    <AppShell>
      <PageHeader title={myName} />
      <main className="workspace-page workspace-split workspace-split--side gap-4 p-5">
        <aside
          className={`min-w-0 ${target ? "hidden md:block" : ""}`}
          aria-label="Conversations"
        >
          <Card>
            <label className="flex min-h-12 items-center gap-2 rounded-xl border px-3">
              <Search className="size-5 shrink-0" />
              <input
                aria-label="Search chats, people or messages"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search messages"
                className="min-w-0 flex-1 bg-transparent outline-none"
              />
            </label>
            <h2 className="mt-3 text-xl font-semibold">Chats</h2>
            {friends.length === 0 ? (
              <p className="mt-3 font-semibold">No friends yet.</p>
            ) : (
              filteredFriends.map((friend) => (
                <button
                  type="button"
                  key={friend.id}
                  onClick={() => selectFriend(friend)}
                  disabled={sending}
                  aria-pressed={friend.id === targetId}
                  className={`mt-2 flex min-h-14 w-full items-center gap-3 rounded-2xl px-3 text-left font-bold ${friend.id === targetId ? "bg-primary/10 text-primary" : "bg-muted/50"}`}
                >
                  {friend.avatar_url ? (
                    <img
                      src={friend.avatar_url}
                      alt=""
                      className="h-9 w-9 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
                      {friend.full_name.slice(0, 1)}
                    </span>
                  )}
                  <span>{friend.full_name}</span>
                </button>
              ))
            )}
          </Card>
        </aside>
        <section
          className={`min-w-0 ${target ? "" : "hidden md:block"}`}
          aria-label="Chat"
        >
          <Card>
            <div className="workspace-chat flex min-h-[55vh] min-w-0 flex-col">
              <div className="flex items-center gap-3 border-b pb-3">
                {target && (
                  <button
                    type="button"
                    aria-label="Back to chats"
                    onClick={closeChat}
                    className="grid size-12 shrink-0 place-items-center rounded-xl md:hidden"
                  >
                    <ArrowLeft />
                  </button>
                )}
                {target ? (
                  <>
                    <p className="text-xl font-semibold">{target.full_name}</p>
                    <p className="font-semibold text-muted-foreground">
                      {target.city || "Old Touch member"}
                    </p>
                  </>
                ) : (
                  <p className="font-bold">Select a friend</p>
                )}
              </div>
              <div className="flex-1 space-y-3 overflow-y-auto py-4">
                {messages.length === 0 && target && (
                  <p className="text-center font-semibold text-muted-foreground">
                    Start the conversation.
                  </p>
                )}
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender_id === userId ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-3xl px-4 py-3 ${message.sender_id === userId ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                    >
                      <p className="whitespace-pre-wrap break-words text-base font-semibold">
                        {message.content}
                      </p>
                      <p className="mt-1 text-xs opacity-70">
                        {new Date(message.created_at).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {target && (
                <div className="flex gap-2 border-t pt-4">
                  <input
                    aria-label="Message"
                    disabled={sending}
                    value={draft}
                    onChange={(e) => {
                      setDraft(e.target.value);
                      writeDraft(userId, "message:" + targetId, e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void send();
                      }
                    }}
                    placeholder="Write a message…"
                    className="min-h-14 min-w-0 flex-1 rounded-2xl border-2 bg-background px-4 text-base"
                  />
                  <button
                    type="button"
                    onClick={() => void send()}
                    disabled={!draft.trim() || sending}
                    aria-label="Send message"
                    className="min-h-14 rounded-2xl bg-primary px-5 text-primary-foreground disabled:opacity-50"
                  >
                    <Send className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          </Card>
        </section>
        {error && (
          <p
            role="alert"
            className="workspace-span rounded-2xl bg-destructive/10 p-4 font-bold text-destructive"
          >
            {error}
          </p>
        )}
      </main>
    </AppShell>
  );
}
