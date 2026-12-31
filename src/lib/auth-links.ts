export const APP_SCHEME = "in.pranayvats.oldtouch";
export const APP_AUTH_CALLBACK = `${APP_SCHEME}://auth/callback`;
export const APP_RESET_CALLBACK = `${APP_SCHEME}://auth/reset-password`;

export type AuthCallback = { code: string; recovery: boolean } | { error: true } | null;

/** Accept only the two exact app callback paths, never session tokens from a link. */
export function readAuthCallback(raw: string): AuthCallback {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (
    url.protocol !== APP_SCHEME + ":" ||
    url.host !== "auth" ||
    url.username ||
    url.password ||
    !["/callback", "/reset-password"].includes(url.pathname)
  )
    return null;
  const fragment = new URLSearchParams(url.hash.slice(1));
  if (
    url.searchParams.has("error") ||
    url.searchParams.has("error_code") ||
    fragment.has("error") ||
    fragment.has("error_code")
  )
    return { error: true };
  const codes = url.searchParams.getAll("code");
  if (codes.length !== 1 || !codes[0]?.trim()) return { error: true };
  return { code: codes[0], recovery: url.pathname === "/reset-password" };
}
