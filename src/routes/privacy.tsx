import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy — Old Touch" }] }),
  component: PrivacyScreen,
});

function PrivacyScreen() {
  return (
    <main className="mx-auto min-h-dvh max-w-3xl space-y-5 px-5 pb-32 pt-8 text-foreground">
      <Link
        to="/"
        className="inline-flex min-h-12 items-center rounded-xl border px-4 font-bold"
      >
        ← Old Touch
      </Link>
      <h1 className="text-3xl font-bold">Your privacy</h1>
      <p>
        Old Touch helps older people stay in touch with friends and family. Here
        is how your information is used.
      </p>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Your account and profile</h2>
        <p>
          We use your sign-in details to manage your account. Other signed-in
          members can see your name, photo, town or city and bio to help them
          find you. Your phone number, home location and emergency contacts are
          not shared through the member directory.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Posts and messages</h2>
        <p>
          Your social posts are visible to you and accepted friends. Community
          posts and events are visible to signed-in members. Direct messages are
          available to their participants, and group messages to members of that
          group. New messages sent with an updated app are end-to-end encrypted
          on the sender's device, including photos, voice recordings and shared
          locations. Older messages and messages from older app versions may not
          be encrypted. The server still knows who sent a message, its
          recipients and when it was sent. Security codes help you check device
          keys. New devices cannot read messages sent before they joined.
          Recipients can save, copy or share what you send.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Location and nearby places</h2>
        <p>
          When you use nearby places, we ask for your device location or let you
          choose an area. Mappls processes place searches. When you open
          directions, Google Maps or Apple Maps may receive the destination. If
          you send your location in a chat, the recipients can see it. You can
          change location permission in your device settings.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Services we use</h2>
        <p>
          Supabase provides account and data storage. Vercel hosts the website.
          Google and X process sign-in if you choose those options. These
          providers have their own privacy practices.
        </p>
      </section>
      <section className="space-y-2">
        <h2 className="text-xl font-bold">Your choices</h2>
        <p>
          You can edit your profile, remove posts, manage friends, change
          permissions or delete your account from Profile. Account deletion
          removes your account and its associated records, including chats and
          groups you created. Copies saved by others and provider logs or
          backups may remain for a period.
        </p>
        <Link
          to="/profile"
          className="inline-flex min-h-12 items-center rounded-xl bg-primary px-4 font-bold text-primary-foreground"
        >
          Open profile settings
        </Link>
      </section>
    </main>
  );
}
