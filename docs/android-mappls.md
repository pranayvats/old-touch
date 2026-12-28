# Mappls and Android testing

Old Touch uses the Mappls Web SDK and nearby/places plugins, not OpenStreetMap.
The web project does not contain the existing Capacitor Android project.

## Mappls setup
- In the Mappls Console, use a static key for the web SDK. Enable the Maps SDK, Nearby Search and Place Search in the same project.
- Authorize the actual HTTPS website origin. If the existing Android wrapper bundles web assets, confirm with Mappls which key type and WebView origin restrictions are supported (the origin depends on its Capacitor config). Do not use an unrestricted cloud REST credential or private client secret in the app.
- Vercel uses VITE_MAPPLS_WEB_KEY at build time. It is currently configured for production only; preview testing requires an authorized preview origin/key. Do not put credentials in Git.
- If the plugin is unavailable, Old Touch offers the corresponding Mappls nearby search link, with the selected category and coordinates when available.

Documentation:
- https://developer.mappls.com/documentation/sdk/Web/Mappls%20Web%20Plugins/nearbySearch-plugin/readme/
- https://developer.mappls.com/mappls-apps/mappls-app/

## Existing Android Studio project

Do not create a new app or change its applicationId/signing identity. Inspect the existing project's capacitor.config.*, package.json, android/app/src/main/AndroidManifest.xml and MainActivity before making changes. In the native manifest, declare foreground location permissions when needed; use Capacitor's Geolocation plugin matching the installed Capacitor major version to request permissions and get a position at runtime. Do not request background location.

If the app loads the hosted HTTPS site, website changes will arrive after deployment; native permission or plugin changes still require rebuilding the APK. If it bundles the web app, use the existing mobile build command and then sync its web assets into Android. Old Touch uses TanStack Start, so the SSR output is not automatically a standalone mobile SPA; do not simply package its server build as static assets.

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
