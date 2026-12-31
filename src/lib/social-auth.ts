import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { App } from "@capacitor/app";
import { supabase } from "./supabase";
import { APP_AUTH_CALLBACK, APP_RESET_CALLBACK, readAuthCallback } from "./auth-links";

export type SocialProvider = "google" | "x";

export function authRedirect(recovery = false) {
  if (Capacitor.isNativePlatform()) return recovery ? APP_RESET_CALLBACK : APP_AUTH_CALLBACK;
  return `${location.origin}/${recovery ? "reset-password" : "login"}`;
}

export async function signInWithSocial(provider: SocialProvider) {
  const native = Capacitor.isNativePlatform();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: authRedirect(), skipBrowserRedirect: native },
  });
  if (error) throw error;
  if (native) {
    if (!data.url) throw new Error("Sign-in could not start.");
    await Browser.open({ url: data.url });
  }
}

const handledCodes = new Set<string>();

/** Listen for both an already-running app and a cold launch from a browser/email. */
export function watchNativeAuth(onSuccess: (recovery: boolean) => void, onError: () => void) {
  if (!Capacitor.isNativePlatform()) return () => {};
  let active = true;
  const handle = async (raw: string) => {
    if (!active) return;
    const result = readAuthCallback(raw);
    if (!result) return;
    if ("error" in result) {
      onError();
      await Browser.close().catch(() => {});
      return;
    }
    if (handledCodes.has(result.code)) return;
    handledCodes.add(result.code);
    if (handledCodes.size > 20) handledCodes.delete(handledCodes.values().next().value!);
    let recovery = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") recovery = true;
    });
    try {
      const { data, error } = await supabase.auth.exchangeCodeForSession(result.code);
      if (error || !data.session) throw new Error("Sign-in could not complete.");
      // A recovery callback must be backed by Supabase's recovery verifier.
      // An ordinary PKCE login must never be redirected into password recovery.
      if (active) onSuccess(recovery);
    } catch {
      if (active) onError();
    } finally {
      subscription.unsubscribe();
      await Browser.close().catch(() => {});
    }
  };
  const listener = App.addListener("appUrlOpen", ({ url }) => {
    void handle(url);
  });
  void listener
    .then(() => App.getLaunchUrl())
    .then((launch) => {
      if (launch?.url) void handle(launch.url);
    })
    .catch(() => {
      if (active) onError();
    });
  return () => {
    active = false;
    void listener.then((subscription) => subscription.remove()).catch(() => {});
  };
}
