# Old Touch release checks

The social chat and friendship migrations in this directory have been applied to the linked project. They are additive or restrict invalid friend/invite transitions. No accounts or messages were removed.

Before releasing the Android package:
- Test two separate signed-in accounts: friend request, accept/decline, direct chat, group membership and chat, gallery, GIF, voice recording, location confirmation, upload failure and network reconnect. Verify a third account cannot read or sign media URLs from those chats.
- Verify Google and X sign-in from a signed APK; a native Google account chooser needs a matching Android OAuth client, package and signing certificate. No provider credentials are committed here.
- Verify the Mappls Web key permits the production website and the Capacitor origin, and that the nearby and place-search products are enabled. No alternate map service or fabricated results are used.
- Verify 320–430 CSS pixel mobile widths, landscape lock in the Android build, tablet and desktop layout, text size, talkback, keyboard and 120 Hz animation on hardware.
- Check photo permissions and microphone permissions on Android. The file picker and MediaRecorder use standard web APIs; device support varies. GIF selection uses a local GIF file.
- Verify the existing profiles directory does not expose private phone/home location columns before public launch. This requires moving those fields behind an owner-only access path and coordinating the permission cutover with the new client, so existing APK users are not silently broken.
- Supabase advisor also flagged leaked-password protection as disabled; enable it if available under the project's plan.
