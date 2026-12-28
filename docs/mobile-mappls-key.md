# Configure Mappls for an Android APK

Old Touch's APK bundles a local Vite build. Vercel's production environment variables are not downloaded by Git.

1. Copy the authorized **Mappls Web SDK key**, not its private API secret, from your Mappls dashboard or Vercel's production environment variable.
2. Create `.env.local` in the Old Touch repository root. It is ignored by Git.
3. Add `VITE_MAPPLS_WEB_KEY=your_actual_web_sdk_key` (replace the placeholder).
4. Run `npm run build:mobile`, `npx cap sync android`, then rebuild the APK. The preflight check stops builds without the map key.
5. Test Nearby and Healthy Food on a physical phone. If the key is rejected, check that the Mappls Web SDK key supports the native WebView's actual origin (default Android Capacitor origin: `https://localhost`); confirm with Mappls rather than removing restrictions or reusing a private server credential.

The Vite-prefixed key is included in browser bundles by design. Never put a private Mappls OAuth client secret or a server-only key in this file.

For explicit map-disabled smoke tests only, set `OLD_TOUCH_ALLOW_NO_MAPPLS=1` in the shell; do not ship such an APK.
