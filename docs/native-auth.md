# Android sign-in and safe areas

In Supabase Authentication > URL Configuration, keep the website Site URL and existing web redirects. Add these exact redirect URLs:

- `in.pranayvats.oldtouch://auth/callback`
- `in.pranayvats.oldtouch://auth/reset-password`

Google and X developer consoles must continue to use the Supabase HTTPS callback: `https://hnomdgqyuxupyyslrefp.supabase.co/auth/v1/callback`. The native app uses PKCE and receives the code via Android's deep link; complete sign-in on the device that started it.

Run `npm run build:mobile` (automatically creates `dist/index.html` and copies the latest assets), then run `npx cap sync android` before rebuilding the APK in Android Studio. Verify on a device: Google and X sign-in (warm and cold launch), cancellation, email reset for a test account you own, invalid email format, emergency controls, large text sizes, keyboard and system-bar clearance. Reset requests intentionally show the same conditional success wording for registered and unregistered emails.

