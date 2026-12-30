import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, LogOut, UserRound, ShieldCheck, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { Card } from "@/components/Card";
import { LoadingScreen } from "@/components/LoadingScreen";
import { FormField } from "@/components/FormField";
import { compactPhoto } from "@/lib/picture";
import { supabase } from "@/lib/supabase";
import { clearDrafts } from "@/lib/session-drafts";
import { forgetDeviceKeys } from "@/lib/chat-encryption";
import {
  applyTextSize,
  getDeviceTextSize,
  getStoredTextSize,
  saveTextSize,
  TEXT_SIZE_LABELS,
  TEXT_SIZES,
  type TextSize,
} from "@/lib/text-size";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & Settings — Old Touch" },
      {
        name: "description",
        content: "Update your Old Touch profile and accessibility settings.",
      },
    ],
  }),
  component: ProfileScreen,
});

type Profile = {
  full_name: string;
  phone: string | null;
  city: string | null;
  home_location: string | null;
  avatar_url: string | null;
  text_size: string;
  bio: string;
};

function ProfileScreen() {
  const navigate = useNavigate();
  const [ownPosts, setOwnPosts] = useState<
    {
      id: string;
      content: string;
      image_url: string | null;
      created_at: string;
    }[]
  >([]);
  const [friendList, setFriendList] = useState<
    { id: string; full_name: string; avatar_url: string | null }[]
  >([]);
  const [postCount, setPostCount] = useState(0);
  const [friendCount, setFriendCount] = useState(0);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [bio, setBio] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [homeLocation, setHomeLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [textSize, setTextSize] = useState<TextSize>(getStoredTextSize());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showDelete, setShowDelete] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    applyTextSize(getStoredTextSize());
    void (async () => {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError || !user) {
        navigate({ to: "/login", replace: true });
        return;
      }
      setUserId(user.id);
      void (async () => {
        const [posts, relationships] = await Promise.all([
          supabase
            .from("social_posts")
            .select("id,content,image_url,created_at", { count: "exact" })
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(30),
          supabase
            .from("social_friends")
            .select("requester_id,addressee_id", { count: "exact" })
            .eq("status", "accepted")
            .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
        ]);
        if (!posts.error) {
          setOwnPosts(posts.data ?? []);
          setPostCount(posts.count ?? 0);
        }
        if (!relationships.error) {
          setFriendCount(relationships.count ?? 0);
          const ids = (relationships.data ?? []).map((r) =>
            r.requester_id === user.id ? r.addressee_id : r.requester_id,
          );
          if (ids.length) {
            const { data } = await supabase
              .from("profiles")
              .select("id,full_name,avatar_url")
              .in("id", ids)
              .order("full_name");
            setFriendList(data ?? []);
          }
        }
      })();
      const [publicProfile, privateProfile] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name,city,avatar_url,text_size,bio")
          .eq("id", user.id)
          .maybeSingle(),
        supabase.rpc("get_my_private_profile").maybeSingle<{
          phone: string | null;
          home_location: string | null;
        }>(),
      ]);
      const data = publicProfile.data;
      if (publicProfile.error || privateProfile.error) {
        setError("Your profile could not be loaded. Please try again.");
        setLoading(false);
        return;
      }
      const next: Profile = {
        full_name:
          data?.full_name ??
          String(user.user_metadata?.["full_name"] ?? "Old Touch member"),
        phone: privateProfile.data?.phone ?? user.phone ?? null,
        city: data?.city ?? null,
        home_location: privateProfile.data?.home_location ?? null,
        avatar_url: data?.avatar_url ?? null,
        text_size:
          getDeviceTextSize() ??
          (data?.text_size === "extra-large" ? "xlarge" : data?.text_size) ??
          "default",
        bio: data?.bio ?? "",
      };
      setProfile(next);
      setName(next.full_name);
      setBio(next.bio);
      setPhone(next.phone ?? "");
      setCity(next.city ?? "");
      setHomeLocation(next.home_location ?? "");
      setAvatarUrl(next.avatar_url);
      if (
        next.text_size === "default" ||
        next.text_size === "large" ||
        next.text_size === "xlarge"
      ) {
        setTextSize(next.text_size);
        saveTextSize(next.text_size);
      }
      setLoading(false);
    })();
  }, [navigate]);

  const save = async () => {
    if (!userId || !profile || saving) return;
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Please enter your full name.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    const { error: updateError } = await supabase
      .from("profiles")
      .update({
        full_name: cleanName,
        phone: phone.trim() || null,
        city: city.trim() || null,
        home_location: homeLocation.trim() || null,
        avatar_url: avatarUrl,
        text_size: textSize === "xlarge" ? "extra-large" : textSize,
        bio: bio.trim(),
      })
      .eq("id", userId);
    if (updateError)
      setError("Your changes could not be saved. Please try again.");
    else {
      window.dispatchEvent(new Event("old-touch-profile-saved"));
      saveTextSize(textSize);
      setMessage("Profile saved.");
      setProfile({
        full_name: cleanName,
        phone: phone.trim() || null,
        city: city.trim() || null,
        home_location: homeLocation.trim() || null,
        avatar_url: avatarUrl,
        text_size: textSize,
        bio: bio.trim(),
      });
    }
    setSaving(false);
  };

  const choosePhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      setAvatarUrl(await compactPhoto(file, 512));
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read the photo.");
    }
  };

  const deleteAccount = async () => {
    if (!confirmDelete || deleting) return;
    setDeleting(true);
    setDeleteError("");
    const { data, error } = await supabase.functions.invoke("delete-account", {
      body: { confirm: "DELETE" },
    });
    if (error || data?.deleted !== true) {
      setDeleting(false);
      setDeleteError(
        "We could not finish deleting your account. Please try again.",
      );
      return;
    }
    if (userId) await forgetDeviceKeys(userId).catch(() => undefined);
    await signOut();
  };

  const signOut = async () => {
    await supabase.auth.signOut({ scope: "local" });
    clearDrafts();
    localStorage.removeItem("old-touch-logged-in");
    localStorage.removeItem("old-touch-setup-complete");
    navigate({ to: "/login", replace: true });
  };

  if (loading)
    return (
      <AppShell>
        <LoadingScreen message="Getting your profile ready…" />
      </AppShell>
    );

  return (
    <AppShell>
      <PageHeader title={profile?.full_name || "Profile"} backTo="/" />
      <main className="workspace-page flex flex-col gap-3 p-4">
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-destructive/10 p-4 text-base font-bold text-destructive"
          >
            {error}
          </p>
        )}
        {message && (
          <p
            role="status"
            className="rounded-2xl bg-primary/10 p-4 text-base font-bold text-primary"
          >
            {message}
          </p>
        )}
        <div className="workspace-split">
          <section className="workspace-stack" aria-label="Personal details">
            <Card>
              <div className="flex items-center gap-4">
                <label className="cursor-pointer shrink-0 text-center">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Your profile photo"
                      className="size-20 rounded-full object-cover border-2 border-border"
                    />
                  ) : (
                    <span className="grid size-20 place-items-center rounded-full bg-primary/10 text-primary">
                      <UserRound className="size-10" />
                    </span>
                  )}
                  <span className="text-sm text-primary">Edit photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => choosePhoto(event.target.files?.[0])}
                  />
                </label>
                <a
                  href="#my-posts"
                  className="flex min-h-12 flex-1 flex-col items-center rounded-xl p-2"
                >
                  <strong className="text-2xl">{postCount}</strong>
                  <span>Posts</span>
                </a>
                <a
                  href="#my-friends"
                  className="flex min-h-12 flex-1 flex-col items-center rounded-xl p-2"
                >
                  <strong className="text-2xl">{friendCount}</strong>
                  <span>Friends</span>
                </a>
              </div>
              <p className="mt-3 whitespace-pre-wrap break-words">
                {profile?.bio || "Add a short bio below."}
              </p>
            </Card>
            <Card>
              <section id="my-posts">
                <h2 className="text-xl font-semibold">My posts</h2>
                {ownPosts.length ? (
                  ownPosts.map((post) => (
                    <article key={post.id} className="mt-4 border-t pt-3">
                      <p className="whitespace-pre-wrap break-words">
                        {post.content}
                      </p>
                      {post.image_url && (
                        <img
                          src={post.image_url}
                          alt="Your post"
                          className="mt-2 max-h-64 w-full rounded-xl object-contain"
                        />
                      )}
                      <p className="mt-2 text-sm text-muted-foreground">
                        {new Date(post.created_at).toLocaleDateString()}
                      </p>
                    </article>
                  ))
                ) : (
                  <p className="mt-2 text-muted-foreground">
                    Share your first update with your friends.
                  </p>
                )}
                <Link
                  to="/social"
                  className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-secondary font-bold text-secondary-foreground"
                >
                  Share a post
                </Link>
              </section>
            </Card>
            <Card>
              <section id="my-friends">
                <h2 className="text-xl font-semibold">Friends</h2>
                {friendList.map((friend) => (
                  <a
                    key={friend.id}
                    href={`/social-profile?id=${friend.id}`}
                    className="mt-2 flex min-h-12 items-center gap-3 rounded-xl border p-2"
                  >
                    {friend.avatar_url ? (
                      <img
                        src={friend.avatar_url}
                        alt=""
                        className="size-9 rounded-full object-cover"
                      />
                    ) : (
                      <UserRound className="size-7" />
                    )}
                    {friend.full_name}
                  </a>
                ))}
                <Link
                  to="/social"
                  hash="find-friends"
                  className="mt-3 flex min-h-12 items-center justify-center rounded-xl bg-secondary font-bold text-secondary-foreground"
                >
                  Find friends
                </Link>
              </section>
            </Card>
            <Card>
              <div className="space-y-4">
                <FormField label="Full name" value={name} onChange={setName} />
                <label className="grid gap-2 font-semibold">
                  Bio
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="resize-none rounded-xl border bg-background p-3 font-normal"
                    placeholder="A little about yourself"
                  />
                </label>
                <p className="text-sm font-medium text-muted-foreground">
                  Your name, photo, city and bio are visible to signed-in
                  members. Your phone number and home location are private.
                </p>
                <FormField
                  label="Phone number"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={setPhone}
                />
                <FormField
                  label="Town or city"
                  value={city}
                  onChange={setCity}
                />
                <FormField
                  label="Home location"
                  optional
                  placeholder="Area or landmark"
                  value={homeLocation}
                  onChange={setHomeLocation}
                />
                <p className="text-sm font-medium text-muted-foreground">
                  Your email address is managed by your sign-in provider and
                  cannot be edited here.
                </p>
              </div>
            </Card>
          </section>
          <section
            className="workspace-stack"
            aria-label="Accessibility and account"
          >
            <Card>
              <h2 className="text-lg font-black">Text size</h2>
              <p className="mt-1 text-base font-medium text-muted-foreground">
                Choose a size that is comfortable to read.
              </p>
              <div className="mt-4 flex flex-col gap-3">
                {TEXT_SIZES.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setTextSize(size);
                      saveTextSize(size);
                    }}
                    aria-pressed={textSize === size}
                    className={`flex min-h-14 items-center justify-between rounded-2xl border-2 px-4 text-left font-extrabold ${textSize === size ? "border-primary bg-primary/10 text-primary" : "border-border bg-background"}`}
                  >
                    <span>{TEXT_SIZE_LABELS[size]}</span>
                    {textSize === size && (
                      <Check className="h-6 w-6" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            </Card>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || !profile}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-3 py-3 text-lg font-extrabold text-primary-foreground disabled:opacity-50"
            >
              <Check className="h-7 w-7" />
              {saving ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-destructive bg-background px-3 py-3 text-lg font-extrabold text-destructive"
            >
              <LogOut className="h-6 w-6" />
              Sign out
            </button>
            <Card>
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <ShieldCheck className="size-5" /> Privacy and account
              </h2>
              <Link
                to="/privacy"
                className="mt-3 flex min-h-12 items-center justify-center rounded-xl border font-bold"
              >
                Privacy information
              </Link>
              {!showDelete ? (
                <button
                  type="button"
                  onClick={() => setShowDelete(true)}
                  className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-destructive px-3 font-bold text-destructive"
                >
                  <Trash2 className="size-5" /> Delete account
                </button>
              ) : (
                <div className="mt-3 space-y-3 rounded-xl border border-destructive p-3">
                  <h3 className="font-bold">
                    Permanently delete your account?
                  </h3>
                  <p>
                    Your account, profile, posts, contacts, chats and groups you
                    created will be removed. This cannot be undone.
                  </p>
                  <label className="flex min-h-12 items-center gap-3">
                    <input
                      type="checkbox"
                      checked={confirmDelete}
                      disabled={deleting}
                      onChange={(e) => setConfirmDelete(e.target.checked)}
                      className="size-6 shrink-0 accent-primary"
                    />{" "}
                    I understand and want to delete my account.
                  </label>
                  {deleteError && (
                    <p role="alert" className="font-bold text-destructive">
                      {deleteError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={!confirmDelete || deleting}
                    onClick={() => void deleteAccount()}
                    className="min-h-12 w-full rounded-xl bg-destructive px-3 font-bold text-white disabled:opacity-50"
                  >
                    {deleting ? "Deleting…" : "Delete my account"}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => {
                      setShowDelete(false);
                      setConfirmDelete(false);
                      setDeleteError("");
                    }}
                    className="min-h-12 w-full rounded-xl border font-bold"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </Card>
            {profile && (
              <p className="text-center text-sm font-medium text-muted-foreground">
                You can change these details any time.
              </p>
            )}
          </section>
        </div>
      </main>
    </AppShell>
  );
}
