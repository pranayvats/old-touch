// Account-scoped and tab-scoped: never keep passwords or contact data here.
const prefix = "old-touch-draft-v1:";
const key = (account: string, scope: string) => `${prefix}${account}:${scope}`;
export function readDraft(account: string, scope: string): string {
  if (!account) return "";
  try {
    return sessionStorage.getItem(key(account, scope)) ?? "";
  } catch {
    return "";
  }
}
export function writeDraft(account: string, scope: string, value: string): boolean {
  if (!account) return false;
  try {
    if (value) sessionStorage.setItem(key(account, scope), value);
    else sessionStorage.removeItem(key(account, scope));
    return true;
  } catch {
    return false;
  }
}
export function clearDrafts() {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const name = sessionStorage.key(i);
      if (name?.startsWith(prefix)) sessionStorage.removeItem(name);
    }
  } catch {
    /* storage may be disabled */
  }
}
