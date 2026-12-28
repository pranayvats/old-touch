# Android sign-in and safe areas

In Supabase Authentication > URL Configuration, keep the website Site URL and existing web redirects. Add these exact redirect URLs:

- `in.pranayvats.oldtouch://auth/callback`
- `in.pranayvats.oldtouch://auth/reset-password`

Google and X developer consoles must continue to use the Supabase HTTPS callback: `https://hnomdgqyuxupyyslrefp.supabase.co/auth/v1/callback`. The native app uses PKCE and receives the code via Android's deep link; complete sign-in on the device that started it.

Run `npm run build:mobile` (automatically creates `dist/index.html` and copies the latest assets), then run `npx cap sync android` before rebuilding the APK in Android Studio. Verify on a device: Google and X sign-in (warm and cold launch), cancellation, email reset for a test account you own, invalid email format, emergency controls, large text sizes, keyboard and system-bar clearance. Reset requests intentionally show the same conditional success wording for registered and unregistered emails.


## Location and UI testing

Run `npm ci`, `npm run build:mobile`, `npx cap sync android` and rebuild the APK. Near Me and Healthy Food request foreground location only after the user taps Use my location. On Android, both precise and approximate location are supported; denying access leaves the area picker usable. Verify Android Settings > Apps > Old Touch > Permissions lists Location after installing the new APK. No background location permission is needed.

Check default, large and extra-large text in home, profile, login, emergency and place screens. The sizes affect type, not the root geometry. The startup progress indicator honors reduced motion.
