import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, QuickTextSize } from "@/components/AppShell";
import { FormField } from "@/components/FormField";
import { supabase } from "@/lib/supabase";
import { SocialSignIn } from "@/components/SocialSignIn";
import { authRedirect } from "@/lib/social-auth";

export const Route = createFileRoute("/login")({ component: LoginScreen });

const validEmail = (value: string) => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

function LoginScreen() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (params.has("error") || fragment.has("error") || params.has("error_code") || fragment.has("error_code")) {
      setError("Sign-in was not completed. Try again or use email.");
      window.history.replaceState(window.history.state, "", "/login");
    }
    void supabase.auth.getSession().then(({ data }) => {
      if (!active || !data.session) return;
      navigate({ to: "/", replace: true });
    });
    return () => { active = false; };
  }, [navigate]);

  const handleLogin = async () => {
    const value = identifier.trim().toLowerCase();
    if (!value || loading || resetting) return;
    if (!validEmail(value)) { setError("Enter an email address, or continue with Google or X."); return; }
    if (!password) { setError("Enter your password."); return; }
    setLoading(true); setError(""); setNotice("");
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({ email: value, password });
      if (authError) { setError("Could not sign in. Check your email and password, or reset your password."); return; }
      localStorage.setItem("old-touch-logged-in", "true");
      navigate({ to: "/" });
    } catch { setError("Could not connect. Check your internet connection and try again."); }
    finally { setLoading(false); }
  };

  const handleForgotPassword = async () => {
    const value = identifier.trim().toLowerCase();
    if (loading || resetting) return;
    setNotice("");
    if (!validEmail(value)) { setError("Enter the email address linked to your Old Touch account to reset its password."); return; }
    setResetting(true); setError(""); setNotice("");
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(value, { redirectTo: authRedirect(true) });
      if (resetError?.status === 429) setError("Please wait a minute before trying again.");
      else if (resetError) setError("Could not request a reset. Please try again later.");
      else setNotice("If an account exists for this email, you’ll receive a reset link. Check your inbox and spam folder.");
    } catch { setError("Could not connect. Check your internet connection and try again."); }
    finally { setResetting(false); }
  };

  return (
    <AppShell wide>
      <div className="flex min-h-dvh w-full flex-1 flex-col md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <aside className="hidden min-w-0 flex-col justify-between bg-primary p-8 text-primary-foreground md:flex lg:p-14">
          <div className="flex items-center gap-3 text-xl font-bold"><img src="/old-touch-mark.svg" alt="" width={48} height={48} />Old Touch</div>
          <div className="max-w-lg py-12"><h1 className="text-4xl font-semibold leading-tight lg:text-5xl">Stay connected.<br />Stay safe.</h1><p className="mt-5 text-lg leading-relaxed">Keep in touch with family and friends, find help nearby and feel more at ease every day.</p></div>
          <Link to="/emergency" className="flex min-h-12 w-fit items-center justify-center rounded-xl border border-current px-5 py-3 font-semibold">Emergency help</Link>
        </aside>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-2 px-5 py-3 sm:px-8 sm:py-6 md:max-w-lg md:px-8 lg:px-12">
        <div className="flex flex-col items-center gap-1 text-center md:hidden"><img src="/old-touch-mark.svg" alt="" width={48} height={48} className="shrink-0" /><div className="min-w-0"><h1 className="text-2xl font-semibold leading-tight">Old Touch</h1><p className="text-sm text-muted-foreground">Stay connected. Stay safe.</p></div></div>
        <div className="grid gap-2 md:hidden">
          <Link to="/emergency" className="flex min-h-12 items-center justify-center rounded-xl border border-emergency px-4 py-3 text-center font-semibold text-emergency">Emergency help</Link>
        </div>
        {error && <p role="alert" className="mt-3 rounded-xl bg-destructive/10 p-4 text-base font-semibold text-destructive">{error}</p>}
        <h2 className="text-2xl font-semibold">Welcome back</h2>
        <form className="flex flex-col gap-2" onSubmit={(event) => { event.preventDefault(); void handleLogin(); }}>
          <FormField label="Email address" placeholder="you@example.com" type="email" autoComplete="email" value={identifier} onChange={setIdentifier} />
          <FormField label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={setPassword} />
          {notice && <p role="status" className="rounded-xl bg-primary/10 p-4 text-base font-semibold text-primary">{notice}</p>}
          <button type="submit" disabled={loading || resetting || !identifier.trim() || !password} className="w-full min-h-12 rounded-xl bg-primary px-3 py-2 text-lg font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Logging in…" : "Sign in"}</button>
          <button type="button" onClick={() => void handleForgotPassword()} disabled={resetting || loading} className="min-h-12 py-1 text-base font-semibold text-primary disabled:opacity-50">{resetting ? "Sending…" : "Forgot password?"}</button>
        </form>
        <div className="flex items-center gap-3 text-muted-foreground"><div className="h-px flex-1 bg-border"/><span className="text-sm">Or</span><div className="h-px flex-1 bg-border"/></div>
        <SocialSignIn disabled={loading || resetting} onError={(message) => { setError(message); setNotice(""); }} />
        <div className="pt-1 text-center"><p className="text-base font-semibold text-muted-foreground">New to Old Touch?</p><Link to="/signup" className="mt-2 block min-h-12 rounded-xl border border-primary px-3 py-3 text-base font-semibold text-primary">Create account</Link></div>
        <div className="mt-1"><QuickTextSize /></div>
      </main>
      </div>
    </AppShell>
  );
}

