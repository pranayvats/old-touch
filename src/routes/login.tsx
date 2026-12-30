import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PhoneCall } from "lucide-react";
import { AppShell, QuickTextSize } from "@/components/AppShell";
import { FormField } from "@/components/FormField";
import { supabase } from "@/lib/supabase";
import { SocialSignIn } from "@/components/SocialSignIn";

export const Route = createFileRoute("/login")({ component: LoginScreen });

const validEmail = (value: string) =>
  value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function LoginScreen() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (
      params.has("error") ||
      fragment.has("error") ||
      params.has("error_code") ||
      fragment.has("error_code")
    ) {
      setError("Sign-in was not completed. Try again or use email.");
      window.history.replaceState(window.history.state, "", "/login");
    }
    void supabase.auth.getSession().then(({ data }) => {
      if (!active || !data.session) return;
      navigate({ to: "/", replace: true });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogin = async () => {
    const value = identifier.trim().toLowerCase();
    if (!value || loading) return;
    if (!validEmail(value)) {
      setError("Enter an email address, or continue with Google or X.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: value,
        password,
      });
      if (authError) {
        setError(
          "Could not sign in. Check your email and password, or reset your password.",
        );
        return;
      }
      localStorage.setItem("old-touch-logged-in", "true");
      navigate({ to: "/" });
    } catch {
      setError(
        "Could not connect. Check your internet connection and try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell wide>
      <div className="flex min-h-dvh w-full flex-1 flex-col md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <aside className="login-brand hidden min-w-0 flex-col justify-between p-8 md:flex lg:p-14">
          <div className="flex items-center gap-3 text-xl font-bold">
            <img src="/old-touch-mark.svg" alt="" width={48} height={48} />
            Old Touch
          </div>
          <div className="max-w-md py-12">
            <h1 className="text-4xl font-semibold leading-tight lg:text-5xl">
              Keep your loved ones close.
            </h1>
            <p className="mt-5 text-lg leading-relaxed">
              Message friends and family, join your community and find places
              nearby.
            </p>
          </div>
          <div aria-hidden="true" />
        </aside>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start gap-3 px-5 py-4 sm:px-8 md:max-w-lg md:justify-center md:px-8 lg:px-12">
          <header className="flex min-h-12 items-center justify-between gap-3 md:hidden">
            <div className="flex min-w-0 items-center gap-2">
              <img
                src="/old-touch-mark.svg"
                alt=""
                width={36}
                height={36}
                className="shrink-0"
              />
              <span className="font-semibold">Old Touch</span>
            </div>
            <Link
              to="/emergency"
              aria-label="Emergency help"
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl border border-emergency px-3 font-semibold text-destructive"
            >
              <PhoneCall className="size-5" />
              SOS
            </Link>
          </header>
          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-destructive/10 p-4 text-base font-semibold text-destructive"
            >
              {error}
            </p>
          )}
          <h2 className="text-2xl font-semibold">Sign in</h2>
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void handleLogin();
            }}
          >
            <FormField
              label="Email address"
              placeholder="you@example.com"
              type="email"
              autoComplete="email"
              value={identifier}
              onChange={setIdentifier}
            />
            <FormField
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={setPassword}
            />
            <button
              type="submit"
              disabled={loading || !identifier.trim() || !password}
              className="w-full min-h-12 rounded-xl bg-primary px-3 py-2 text-lg font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Logging in…" : "Sign in"}
            </button>
            <Link
              to="/forgot-password"
              className="inline-flex min-h-12 items-center self-end px-1 text-base font-semibold text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </form>
          <div className="flex items-center gap-3 text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            <span className="text-sm">Or</span>
            <div className="h-px flex-1 bg-border" />
          </div>
          <SocialSignIn disabled={loading} onError={setError} />
          <div className="pt-1 text-center">
            <p className="text-base font-normal text-muted-foreground">
              New to Old Touch?
            </p>
            <Link
              to="/signup"
              className="mt-1 flex min-h-12 items-center justify-center rounded-lg border border-primary px-3 py-2 text-base font-semibold text-primary hover:bg-accent"
            >
              Create account
            </Link>
          </div>
          <Link
            to="/privacy"
            className="text-center text-sm font-semibold text-primary underline"
          >
            Privacy information
          </Link>
          <div className="mt-1">
            <QuickTextSize />
          </div>
        </main>
      </div>
    </AppShell>
  );
}
