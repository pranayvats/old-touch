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
    <AppShell>
      <main className="flex flex-1 flex-col gap-3 p-4 sm:p-6">
        <div className="flex items-center gap-3"><img src="/old-touch-mark.svg" alt="" width={48} height={48} className="shrink-0" /><div className="min-w-0"><h1 className="text-2xl font-black leading-tight">Old Touch</h1><p className="text-base font-semibold">Sign in</p></div></div>
        <div className="grid gap-2">
          <Link to="/emergency" className="flex min-h-12 items-center justify-center rounded-2xl border-2 border-emergency px-4 py-3 text-center font-extrabold text-foreground">Emergency help</Link>
        </div>
        <SocialSignIn disabled={loading || resetting} onError={(message) => { setError(message); setNotice(""); }} />
        {error && <p role="alert" className="mt-3 rounded-2xl bg-destructive/10 p-4 text-base font-bold text-destructive">{error}</p>}
        <div className="my-1 flex items-center gap-3 text-muted-foreground"><div className="h-px flex-1 bg-border" /><span className="text-base font-bold">Or use email</span><div className="h-px flex-1 bg-border" /></div>
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); void handleLogin(); }}>
          <FormField label="Email address" placeholder="you@example.com" type="email" autoComplete="email" value={identifier} onChange={setIdentifier} />
          <FormField label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={setPassword} />
          {notice && <p role="status" className="rounded-2xl bg-primary/10 p-4 text-base font-bold text-primary">{notice}</p>}
          <button type="submit" disabled={loading || resetting || !identifier.trim() || !password} className="w-full min-h-14 rounded-2xl bg-primary px-3 py-3 text-lg font-extrabold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Logging in…" : "Sign in"}</button>
          <button type="button" onClick={() => void handleForgotPassword()} disabled={resetting || loading} className="min-h-12 py-2 text-base font-bold text-primary disabled:opacity-50">{resetting ? "Sending…" : "Forgot password?"}</button>
        </form>
        <div className="pt-1 text-center"><p className="text-base font-semibold text-muted-foreground">New to Old Touch?</p><Link to="/signup" className="mt-2 block min-h-12 rounded-2xl border-2 border-primary px-3 py-3 text-base font-extrabold text-primary">Create account</Link></div>
        <QuickTextSize />
      </main>
    </AppShell>
  );
}

