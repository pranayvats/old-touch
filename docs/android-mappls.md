# Mappls and Android testing

Old Touch uses the Mappls Web SDK and nearby/places plugins, not OpenStreetMap.
The existing Capacitor 9 Android project is committed in `android/`. The app ID is `in.pranayvats.oldtouch`.

## Mappls setup
- In the Mappls Console, use a static key for the web SDK. Enable the Maps SDK, Nearby Search and Place Search in the same project.
- Authorize the actual HTTPS website origin. If the existing Android wrapper bundles web assets, confirm with Mappls which key type and WebView origin restrictions are supported (the origin depends on its Capacitor config). Do not use an unrestricted cloud REST credential or private client secret in the app.
- Vercel uses VITE_MAPPLS_WEB_KEY at build time. It is currently configured for production only; preview testing requires an authorized preview origin/key. Do not put credentials in Git.
- If the plugin is unavailable, Old Touch offers the corresponding Mappls nearby search link, with the selected category and coordinates when available.

Documentation:
- https://developer.mappls.com/documentation/sdk/Web/Mappls%20Web%20Plugins/nearbySearch-plugin/readme/
- https://developer.mappls.com/mappls-apps/mappls-app/

## Existing Android Studio project

Do not create a new app or change its applicationId/signing identity. The Android manifest now declares foreground coarse and fine location. Capacitor's built-in WebView permission handler requests these at runtime for navigator.geolocation. The app does not request background location. Test both approximate and precise permission on a real phone.

If the app loads the hosted HTTPS site, website changes will arrive after deployment; native permission or plugin changes still require rebuilding the APK. If it bundles the web app, use the existing mobile build command and then sync its web assets into Android. Old Touch uses TanStack Start, so the SSR output is not automatically a standalone mobile SPA; do not simply package its server build as static assets.

The current native config reads assets from `dist/`. Run `npm run build:mobile` and ensure the resulting static SPA HTML and assets are in `dist/` (including `dist/index.html`) before syncing. TanStack Start may generate a shell named `_shell.html` under `.output/public`; if so, copy the generated public assets into `dist` and use the shell as `index.html`. Do not bundle the server output. Set `VITE_MAPPLS_WEB_KEY` in a local ignored environment file before building. The bundled WebView origin must be supported by the Mappls key; a Vercel-only domain restriction may reject native searches.

From the existing Capacitor project after the correct web build:
```sh
npx cap sync android
npx cap open android
```
Select your connected phone and click Run to test; build a debug APK using Android Studio's Build menu or run gradlew assembleDebug from the Android directory. To update an existing APK, use the same applicationId and signing key. Never share a keystore or passwords.

## Test on a real phone

1. Open Near Me and allow foreground location access; test approximate location as well.
2. Search Hospitals and Pharmacies, then Healthy Food. Check for valid results, or a useful error with a Mappls link.
3. Turn off location, deny access, and select an area manually. The app should not remain stuck.
4. Tap directions; external Mappls links must open and return to Old Touch.
5. Check email login and Google OAuth separately. Native OAuth should use the system browser and a registered app callback rather than an embedded WebView.
6. Test emergency contact links without placing a real emergency call.
