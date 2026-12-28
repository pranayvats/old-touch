import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { FormField } from "@/components/FormField";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({ component: ResetPasswordScreen });

function ResetPasswordScreen() {
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [checking, setChecking] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (!data.session) setError("This password-reset link is missing or has expired. Please request a new one.");
      setChecking(false);
    });
    return () => { active = false; };
  }, []);

  const handleSave = async () => {
    if (newPassword.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSaving(true); setError(""); setSuccess("");
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }
    setSuccess("Your password has been changed. You can now log in with the new password.");
    await supabase.auth.signOut();
    setTimeout(() => navigate({ to: "/login", replace: true }), 1200);
  };

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-10 sm:px-8">
        <div className="mb-8">
          <img src="/old-touch-mark.svg" alt="" width={48} height={48} className="mb-3 inline-block shrink-0" /><h1 className="text-3xl font-semibold">Choose a new password</h1>
          <p className="mt-2 text-lg font-semibold text-muted-foreground">Make it something you can remember but others cannot guess.</p>
        </div>
        {checking ? (
          <p className="text-xl font-bold">Checking your reset link…</p>
        ) : (
          <div className="flex flex-col gap-5">
            <FormField autoComplete="new-password" label="New password" type="password" placeholder="At least 8 characters" value={newPassword} onChange={setNewPassword} />
            <FormField autoComplete="new-password" label="Confirm new password" type="password" placeholder="Enter it again" value={confirmPassword} onChange={setConfirmPassword} />
            {error && <p className="rounded-xl bg-destructive/10 p-4 text-base font-semibold text-destructive">{error}</p>}
            {success && <p className="rounded-xl bg-primary/10 p-4 text-base font-semibold text-primary">{success}</p>}
            {!success && !error.includes("expired") && <button type="button" onClick={() => void handleSave()} disabled={saving || !newPassword || !confirmPassword} className="mt-3 w-full rounded-xl bg-primary px-6 py-5 text-lg font-semibold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Saving…" : "Change Password"}</button>}
            {error.includes("expired") && <button type="button" onClick={() => navigate({ to: "/login" })} className="mt-3 w-full rounded-xl bg-primary px-6 py-5 text-2xl font-semibold text-primary-foreground">Back to Log In</button>}
          </div>
        )}
      </main>
    </AppShell>
  );
}
