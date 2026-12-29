import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { FormField } from "@/components/FormField";
import { authRedirect } from "@/lib/social-auth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/forgot-password")({
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit() {
    if (busy || sent) return;
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { error: failure } = await supabase.auth.resetPasswordForEmail(
        cleaned,
        { redirectTo: authRedirect(true) },
      );
      if (failure?.status === 429)
        setError("Please wait a minute before trying again.");
      else if (failure)
        setError("We couldn't send your request. Please try again.");
      else setSent(true);
    } catch {
      setError("Check your internet connection and try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-5 py-5">
        <Link
          to="/login"
          aria-label="Back to sign in"
          className="grid size-12 place-items-center rounded-xl border"
        >
          <ArrowLeft />
        </Link>
        <h1 className="text-3xl font-semibold">Reset password</h1>
        {sent ? (
          <div
            role="status"
            className="grid gap-3 rounded-2xl bg-secondary p-5 text-secondary-foreground"
          >
            <CheckCircle2 className="size-7" />
            <h2 className="text-xl font-semibold">Check your email</h2>
            <p>
              If this email belongs to an Old Touch account, a password reset
              link will arrive soon. Check your inbox and spam folder.
            </p>
          </div>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            <p>Enter the email address you use for Old Touch.</p>
            <FormField
              label="Email address"
              type="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
            />
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <button
              disabled={busy || !email.trim()}
              className="min-h-12 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Sending…" : "Send reset link"}
            </button>
          </form>
        )}
        <Link
          to="/login"
          className="flex min-h-12 items-center justify-center rounded-xl border font-semibold text-primary"
        >
          Back to sign in
        </Link>
      </main>
    </AppShell>
  );
}
