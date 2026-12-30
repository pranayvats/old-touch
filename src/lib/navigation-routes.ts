/** Route families share a single selected destination, including their child screens. */
const normalize = (pathname: string) => pathname.replace(/\/+$/, "") || "/";
const within = (route: string, parent: string) =>
  route === parent || route.startsWith(parent + "/");

export function activeMobileTab(pathname: string) {
  const route = normalize(pathname);
  if (within(route, "/emergency")) return "/emergency";
  if (within(route, "/social-messages")) return "/social-messages";
  if (within(route, "/profile") || within(route, "/privacy")) return "/profile";
  if (
    ["/social", "/social-profile", "/community", "/host-event"].some((parent) =>
      within(route, parent),
    )
  )
    return "/social";
  return "/";
}

export function isAuthRoute(pathname: string) {
  const route = normalize(pathname);
  return [
    "/login",
    "/signup",
    "/reset-password",
    "/forgot-password",
    "/setup",
  ].some((parent) => within(route, parent));
}
