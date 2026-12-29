import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import { PersistentMobileNavigation } from "@/components/AppShell";
import appCss from "../styles.css?url";
import { useNetworkStatus } from "../hooks/use-network-status";
import { clearDrafts } from "../lib/session-drafts";
import { supabase } from "../lib/supabase";
import { watchNativeAuth } from "../lib/social-auth";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          Page not found
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({
  error,
  reset,
}: {
  error: unknown;
  reset: () => void;
}) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(
      error instanceof Error ? error : new Error(String(error)),
      { boundary: "tanstack_root_error_component" },
    );
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back
          home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1, viewport-fit=cover",
        },
        { title: "Old Touch — Stay Connected, Stay Safe" },
        {
          name: "description",
          content:
            "Old Touch is a simple, friendly app for older adults: emergency help, local community, nearby places, healthy food, and cab booking.",
        },
        {
          property: "og:title",
          content: "Old Touch — Stay Connected, Stay Safe",
        },
        {
          property: "og:description",
          content:
            "Old Touch is a simple, friendly app for older adults: emergency help, local community, nearby places, healthy food, and cab booking.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "theme-color", content: "#F8F7F2", id: "theme-color-meta" },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        {
          rel: "preconnect",
          href: "https://fonts.gstatic.com",
          crossOrigin: "anonymous",
        },
        {
          rel: "stylesheet",
          href: "https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700&display=swap",
        },
        { rel: "icon", href: "/old-touch-mark.svg", type: "image/svg+xml" },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  },
);

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => { const media = window.matchMedia('(prefers-color-scheme: dark)'); const sync = () => { const root = document.documentElement; root.classList.toggle('dark', media.matches); const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', media.matches ? '#171D19' : '#F8F7F2'); }; sync(); try { const size = localStorage.getItem('old-touch-text-size'); if (['default','large','xlarge'].includes(size)) document.documentElement.dataset.textSize = size; } catch {} media.addEventListener?.('change', sync); })();`,
          }}
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const online = useNetworkStatus();
  const router = useRouter();
  const [authError, setAuthError] = useState(false);
  useEffect(
    () =>
      watchNativeAuth(
        (recovery) => {
          setAuthError(false);
          void router.navigate({
            to: recovery ? "/reset-password" : "/",
            replace: true,
          });
        },
        () => {
          setAuthError(true);
        },
      ),
    [router],
  );
  useEffect(() => {
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        clearDrafts();
        queryClient.clear();
      }
    });
    return () => subscription.unsubscribe();
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      {!online && (
        <div
          role="status"
          className="bg-muted px-4 py-3 text-center text-lg font-bold"
        >
          You are offline. Check your internet connection.
        </div>
      )}
      {authError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 bg-muted p-4 font-bold"
        >
          <p>Sign-in was not completed. Open the login screen and try again.</p>
          <button
            type="button"
            onClick={() => {
              setAuthError(false);
              void router.navigate({ to: "/login", replace: true });
            }}
            className="min-h-12 rounded-xl bg-primary px-4 text-primary-foreground"
          >
            Go to login
          </button>
        </div>
      )}
      <Outlet />
      <PersistentMobileNavigation />
    </QueryClientProvider>
  );
}
