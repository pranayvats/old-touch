import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import type { Provider } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export const NATIVE_AUTH_CALLBACK = "in.pranayvats.oldtouch://auth/callback";

export async function startSocialOAuth(provider: Provider) {
  const native = Capacitor.isNativePlatform();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: native ? NATIVE_AUTH_CALLBACK : `${window.location.origin}/login`,
      skipBrowserRedirect: native,
    },
  });
  if (error) throw error;
  if (native) {
    if (!data.url) throw new Error("No sign-in URL was returned. Please try again.");
    await Browser.open({ url: data.url });
  }
}

// Android may deliver the same callback through both the launch URL and the
// URL-open event. Keep one exchange per code, including across effect remounts.
let lastCode: string | undefined;
let exchanging = false;

export function listenForNativeOAuth(onError: (message: string) => void, onSuccess: () => void): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  let disposed = false;

  const handle = async (raw: string) => {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      return;
    }
    if (url.protocol !== "in.pranayvats.oldtouch:" || url.host !== "auth" ||
        url.pathname !== "/callback" || url.username || url.password) return;

    const code = url.searchParams.get("code");
    if (!code) {
      onError("Sign-in did not finish. Please try again.");
      return;
    }
    if (exchanging || code === lastCode) return;
    lastCode = code;
    exchanging = true;
    try {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (error || !data.session) throw new Error("No session");
      await Browser.close().catch(() => {});
      onSuccess();
    } catch {
      onError("Could not finish sign-in. Please try again.");
    } finally {
      exchanging = false;
    }
  };

  const registration = App.addListener("appUrlOpen", ({ url }) => {
    if (!disposed) void handle(url);
  });
  void registration.then(async () => {
    const result = await App.getLaunchUrl();
    if (!disposed && result?.url) await handle(result.url);
  }).catch(() => {
    if (!disposed) onError("Could not set up mobile sign-in. Please restart Old Touch.");
  });

  return () => {
    disposed = true;
    void registration.then((listener) => listener.remove()).catch(() => {});
  };
}
