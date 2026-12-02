# Appearance, sound and navigation update

- The application defaults to the light theme unless a saved theme preference exists.
- Appearance and settings controls are available on the home, task and pharmacy screens.
- Sound preferences are saved locally and include previews for tap, task completion, focus completion and reminders.
- Original local sound cues are generated for web playback and Android notification resources by scripts/generate_sounds.py.
- Pharmacy navigation supports browser history and Android's native back button.
- First-run setup requests notification permission inside the app, with an optional limited mode if permission is declined.

The Android workflow builds a debug APK. Device installation and runtime behavior still require testing on a physical Android device.
