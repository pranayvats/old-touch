import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { FormField } from "@/components/FormField";
import { supabase } from "@/lib/supabase";
import { SocialSignIn } from "@/components/SocialSignIn";
import { authRedirect } from "@/lib/social-auth";

export const Route = createFileRoute("/signup")({ component: SignupScreen });

function SignupScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleEmailSignup = async () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName || !cleanEmail || !password || loading) return;
    setLoading(true);
    setError("");
    const { data, error: signupError } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: { full_name: cleanName },
        emailRedirectTo: authRedirect(),
      },
    });
    if (signupError) {
      setError(signupError.message);
      setLoading(false);
      return;
    }
    if (data.session) window.location.href = "/";
    else setError("Check your email to confirm your account, then log in.");
    setLoading(false);
  };

  return (
    <AppShell>
      <main className="flex flex-1 flex-col gap-3 p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <img
            src="/old-touch-mark.svg"
            alt=""
            width={48}
            height={48}
            className="shrink-0"
          />
          <h1 className="text-2xl font-black leading-tight">Join Old Touch</h1>
        </div>
        <SocialSignIn disabled={loading} onError={setError} />
        {error && (
          <p
            role="status"
            className="mt-3 rounded-2xl bg-muted p-4 text-base font-bold"
          >
            {error}
          </p>
        )}
        <div className="my-1 flex items-center gap-3 text-muted-foreground">
          <div className="h-px flex-1 bg-border" />
          <span className="text-base font-bold">Or use email</span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <div className="flex flex-col gap-3">
          <FormField
            label="Your name"
            placeholder="e.g. Rajesh Sharma"
            value={name}
            onChange={setName}
          />
          <FormField
            label="Email address"
            placeholder="you@example.com"
            type="email"
            value={email}
            onChange={setEmail}
          />
          <FormField
            label="Password"
            placeholder="Create a password"
            type="password"
            value={password}
            onChange={setPassword}
          />
          <button
            type="button"
            onClick={() => void handleEmailSignup()}
            disabled={loading || !name.trim() || !email.trim() || !password}
            className="w-full min-h-14 rounded-2xl bg-primary px-3 py-3 text-lg font-extrabold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Creating…" : "Create account"}
          </button>
        </div>
        <p className="text-center text-sm text-muted-foreground">
          Read{" "}
          <Link to="/privacy" className="font-semibold text-primary underline">
            our privacy information
          </Link>{" "}
          before creating an account.
        </p>
        <div className="pt-1 text-center">
          <Link
            to="/login"
            className="mt-2 block min-h-12 rounded-2xl border-2 border-primary px-3 py-3 text-base font-extrabold text-primary"
          >
            Sign in
          </Link>
        </div>
      </main>
    </AppShell>
  );
}
