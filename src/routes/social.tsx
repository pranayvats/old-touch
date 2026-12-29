import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Share2,
  ImagePlus,
  MessageCircle,
  UserPlus,
  UserCheck,
  Trash2,
  Bell,
  Check,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/Card";
import { FormField } from "@/components/FormField";
import { useAppResume } from "@/hooks/use-app-resume";
import { compactPhoto } from "@/lib/picture";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/social")({ component: SocialScreen });
type Profile = {
  id: string;
  full_name: string;
  city: string | null;
  avatar_url: string | null;
};
type Post = {
  id: string;
  user_id: string;
  content: string;
  image_url: string | null;
  created_at: string;
  author: Profile | null;
};
type Request = {
  id: string;
  requester_id: string;
  requester: Profile | null;
  status: string;
};

function SocialScreen() {
  const [userId, setUserId] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [people, setPeople] = useState<Profile[]>([]);
  const [friends, setFriends] = useState<Set<string>>(new Set());
  const [requests, setRequests] = useState<Request[]>([]);
  const [content, setContent] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  const load = async (uid = userId) => {
    if (!uid) return;
    const [
      { data: rawPosts, error: postsError },
      { data: rawPeople },
      { data: rawFriends },
      { data: rawRequests },
    ] = await Promise.all([
      supabase
        .from("social_posts")
        .select(
          "id,user_id,content,image_url,created_at,profiles!social_posts_user_id_fkey(id,full_name,city,avatar_url)",
        )
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("profiles")
        .select("id,full_name,city,avatar_url")
        .neq("id", uid)
        .order("full_name")
        .limit(30),
      supabase
        .from("social_friends")
        .select("requester_id,addressee_id,status")
        .or(`requester_id.eq.${uid},addressee_id.eq.${uid}`),
      supabase
        .from("social_friends")
        .select(
          "id,requester_id,status,profiles!social_friends_requester_id_fkey(id,full_name,city,avatar_url)",
        )
        .eq("addressee_id", uid)
        .eq("status", "pending"),
    ]);
    if (postsError) {
      setError(postsError.message);
      return;
    }
    setPosts(
      (rawPosts ?? []).map((p) => ({
        ...p,
        author: p.profiles,
      })) as unknown as Post[],
    );
    setPeople((rawPeople ?? []) as Profile[]);
    setFriends(
      new Set(
        (rawFriends ?? [])
          .filter((x) => x.status === "accepted")
          .map((x) =>
            x.requester_id === uid ? x.addressee_id : x.requester_id,
          ),
      ),
    );
    setRequests(
      (rawRequests ?? []).map((x) => ({
        ...x,
        requester: x.profiles,
      })) as unknown as Request[],
    );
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
      await load(user.id);
      setLoading(false);
    })();
  }, []);
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`social-feed-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "social_posts" },
        () => void load(userId),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "social_friends" },
        () => void load(userId),
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useAppResume(() => {
    if (userId) void load(userId);
  });

  const choosePhoto = async (file?: File) => {
    if (!file) return;
    try {
      setPhoto(await compactPhoto(file));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read the photo.");
    }
  };
  const createPost = async () => {
    const text = content.trim();
    if ((!text && !photo) || posting || !userId) return;
    setPosting(true);
    setError("");
    const { error: e } = await supabase
      .from("social_posts")
      .insert({ user_id: userId, content: text || "Photo", image_url: photo });
    if (e) setError("Could not share your post. Try again.");
    else {
      setContent("");
      setPhoto(null);
      await load(userId);
    }
    setPosting(false);
  };
  const sharePost = async (post: Post) => {
    try {
      const text = post.content || "Shared a photo on Old Touch.";
      if (navigator.share) {
        const file = post.image_url?.startsWith("data:image/")
          ? new File(
              [await (await fetch(post.image_url)).blob()],
              "old-touch-photo.jpg",
              { type: "image/jpeg" },
            )
          : null;
        await navigator.share(
          file && navigator.canShare?.({ files: [file] })
            ? { title: "Old Touch", text, files: [file] }
            : { title: "Old Touch", text },
        );
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        setError("Post text copied.");
      } else setError("Sharing is not available on this device.");
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError("Could not share the post.");
    }
  };
  const deletePost = async (id: string) => {
    const { error: e } = await supabase
      .from("social_posts")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (e) setError(e.message);
    else await load(userId);
  };
  const addFriend = async (personId: string) => {
    if (!userId || !personId) return;
    if (personId === userId) {
      setError("You cannot add yourself as a friend.");
      return;
    }
    setError("");
    const { error: e } = await supabase
      .from("social_friends")
      .insert({ requester_id: userId, addressee_id: personId });
    if (e)
      setError(
        e.code === "23505" ? "A friend request already exists." : e.message,
      );
    else await load(userId);
  };
  const respond = async (request: Request, status: "accepted" | "declined") => {
    const { error: e } = await supabase
      .from("social_friends")
      .update({ status })
      .eq("id", request.id)
      .eq("addressee_id", userId);
    if (e) setError(e.message);
    else await load(userId);
  };

  return (
    <AppShell>
      <PageHeader title="Social" />
      <main className="workspace-page flex flex-col gap-4 p-5">
        <div className="flex flex-wrap gap-2">
          <Link
            to="/community"
            className="inline-flex min-h-12 items-center rounded-xl border px-3 font-semibold"
          >
            Community
          </Link>
          <Link
            to="/notifications"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border px-3 font-semibold"
          >
            <Bell className="size-5" />
            Notifications
          </Link>
          <a
            href="#find-friends"
            className="inline-flex min-h-12 items-center rounded-xl border px-3 font-semibold"
          >
            Find friends
          </a>
        </div>
        <div className="workspace-split">
          <section className="workspace-stack" aria-label="Friends feed">
            {requests.length > 0 && (
              <Card>
                <div className="flex items-center gap-2 text-xl font-black">
                  <UserPlus className="h-6 w-6" />
                  Friend requests
                </div>
                {requests.map((request) => (
                  <div
                    key={request.id}
                    className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-muted/50 p-3"
                  >
                    <div>
                      <p className="font-black">
                        {request.requester?.full_name || "Community member"}
                      </p>
                      <p className="text-sm font-semibold text-muted-foreground">
                        {request.requester?.city || "Old Touch member"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void respond(request, "accepted")}
                        className="rounded-xl bg-primary p-3 text-primary-foreground"
                        aria-label="Accept friend request"
                      >
                        <Check className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void respond(request, "declined")}
                        className="rounded-xl border p-3"
                        aria-label="Decline friend request"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </Card>
            )}
            <Card>
              <div className="flex items-center gap-2 text-xl font-black">
                <MessageCircle className="h-6 w-6" />
                Share something
              </div>
              <FormField
                label="Your post"
                placeholder="What would you like to share?"
                value={content}
                onChange={setContent}
                multiline
              />
              <div className="mt-3 flex items-center gap-3">
                <label className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 font-semibold">
                  <ImagePlus className="size-5" />
                  Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => choosePhoto(e.target.files?.[0])}
                  />
                </label>
                {photo && (
                  <button
                    type="button"
                    onClick={() => setPhoto(null)}
                    className="min-h-12 rounded-xl border px-3"
                  >
                    Remove photo
                  </button>
                )}
              </div>
              {photo && (
                <img
                  src={photo}
                  alt="Photo preview"
                  className="mt-3 max-h-64 w-full rounded-xl object-contain"
                />
              )}
              <button
                type="button"
                onClick={() => void createPost()}
                disabled={(!content.trim() && !photo) || posting}
                className="mt-4 w-full rounded-3xl bg-primary px-6 py-4 text-xl font-extrabold text-primary-foreground disabled:opacity-50"
              >
                {posting ? "Posting…" : "Post"}
              </button>
            </Card>
            {error && (
              <p
                role="alert"
                className="rounded-2xl bg-destructive/10 p-4 text-base font-bold text-destructive"
              >
                {error}
              </p>
            )}
            {loading ? (
              <p className="p-4 text-lg font-semibold">Loading Social…</p>
            ) : posts.length === 0 ? (
              <Card>
                <p className="text-lg font-semibold">
                  No posts from your friends yet. Add people and start
                  connecting.
                </p>
              </Card>
            ) : (
              posts.map((post) => (
                <Card key={post.id}>
                  <div className="flex items-center justify-between gap-3">
                    <Link
                      to="/social-profile"
                      search={{ id: post.user_id }}
                      className="min-w-0"
                    >
                      <p className="text-xl font-black">
                        {post.author?.full_name || "Community member"}
                      </p>
                      <p className="text-sm font-semibold text-muted-foreground">
                        {post.author?.city || "Old Touch"} ·{" "}
                        {new Date(post.created_at).toLocaleString()}
                      </p>
                    </Link>
                    {post.user_id === userId && (
                      <button
                        type="button"
                        onClick={() => void deletePost(post.id)}
                        aria-label="Delete post"
                        className="rounded-xl p-2"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-4 whitespace-pre-wrap break-words text-lg leading-relaxed">
                    {post.content}
                  </p>
                  {post.image_url && (
                    <img
                      src={post.image_url}
                      alt="Post"
                      className="mt-4 max-h-96 w-full rounded-2xl object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => void sharePost(post)}
                    className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-xl border px-3 font-semibold"
                  >
                    <Share2 className="size-5" />
                    Share
                  </button>
                </Card>
              ))
            )}
          </section>
          <aside
            id="find-friends"
            className="workspace-stack"
            aria-label="Find friends"
          >
            <Card>
              <div className="flex items-center gap-2 text-xl font-black">
                <UserPlus className="h-6 w-6" />
                People you may know
              </div>
              {people.length === 0 ? (
                <p className="mt-3 font-semibold">No other members yet.</p>
              ) : (
                people.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center justify-between gap-3 border-b py-4 last:border-b-0"
                  >
                    <Link
                      to="/social-profile"
                      search={{ id: person.id }}
                      className="min-w-0"
                    >
                      <p className="font-black">{person.full_name}</p>
                      <p className="text-sm font-semibold text-muted-foreground">
                        {person.city || "Old Touch member"}
                      </p>
                    </Link>
                    {friends.has(person.id) ? (
                      <span className="rounded-2xl border px-4 py-2 font-bold">
                        <UserCheck className="mr-1 inline h-5 w-5" />
                        Friends
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void addFriend(person.id)}
                        className="rounded-2xl bg-primary px-4 py-2 font-bold text-primary-foreground"
                      >
                        <UserPlus className="mr-1 inline h-5 w-5" />
                        Add
                      </button>
                    )}
                  </div>
                ))
              )}
            </Card>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
