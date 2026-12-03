# Versioned local app preferences (v1)

This release stores presentation and timer preferences in sdt_app_preferences_v1.

## Included settings
- Light, dark, or operating-system theme.
- UI font scaling bounded to 90%-115%.
- Reduced motion.
- Interactive sound enablement.
- Pomodoro focus duration (1-120 minutes) and break duration (1-60 minutes).

## Compatibility and data safety
- Legacy sdt_theme and sdt_sound_enabled values are read during migration and mirrored for older builds.
- Tasks, subjects, study logs, account identifiers, Firebase collections, and synchronization data are not migrated, rewritten, or deleted by this module.
- Malformed preferences fall back to defaults; storage errors do not crash the app.

## Verification
Run npm run test:preferences for migration, data-preservation, normalization, theme, malformed-payload, and timer-duration tests.
