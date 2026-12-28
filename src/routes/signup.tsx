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
    setLoading(true); setError("");
    const { data, error: signupError } = await supabase.auth.signUp({ email: cleanEmail, password, options: { data: { full_name: cleanName }, emailRedirectTo: authRedirect() } });
    if (signupError) { setError(signupError.message); setLoading(false); return; }
    if (data.session) window.location.href = "/";
    else setError("Check your email to confirm your account, then log in.");
    setLoading(false);
  };

  return <AppShell><main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-5 py-8 sm:px-8 sm:py-12">
    <div className="flex flex-col items-center gap-3 text-center"><img src="/old-touch-mark.svg" alt="" width={48} height={48} className="shrink-0" /><h1 className="text-2xl font-semibold leading-tight">Join Old Touch</h1><p className="text-base text-muted-foreground">Create your account to stay in touch.</p></div>
    <SocialSignIn disabled={loading} onError={setError} />
    {error && <p role="status" className="mt-3 rounded-xl bg-muted p-4 text-base font-semibold">{error}</p>}
    <div className="my-1 flex items-center gap-3 text-muted-foreground"><div className="h-px flex-1 bg-border"/><span className="text-base font-semibold">Or use email</span><div className="h-px flex-1 bg-border"/></div>
    <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void handleEmailSignup(); }}>
      <FormField autoComplete="name" label="Your name" placeholder="e.g. Rajesh Sharma" value={name} onChange={setName} />
      <FormField autoComplete="email" label="Email address" placeholder="you@example.com" type="email" value={email} onChange={setEmail} />
      <FormField autoComplete="new-password" label="Password" placeholder="Create a password" type="password" value={password} onChange={setPassword} />
      <button type="submit" disabled={loading || !name.trim() || !email.trim() || !password} className="w-full min-h-14 rounded-xl bg-primary px-3 py-3 text-lg font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{loading ? "Creating…" : "Create account"}</button>
    </form>
    <div className="pt-1 text-center"><Link to="/login" className="mt-2 block min-h-12 rounded-xl border border-primary px-3 py-3 text-base font-semibold text-primary">Sign in</Link></div>
  </main></AppShell>;
}

