# Deferred native mobile prototype

> D007 (2026-12-02): Native development is deferred until project funding. The active first release is a [PWA](../docs/PWA_PLAN.md). Preserve this code and bundled library; do not generate native runners for the current release.

The first Flutter/Dart source prototype is present. It bundles [wisdom.json](assets/wisdom.json) with 333 texts, 40 themes, 24 source records (22 historical works, original writing and calendar provenance), 201 Chinese New Year dates and 10 templates. It needs no runtime server or downloaded content.

## Run on a development machine

Flutter 3.24 or newer with Dart 3.5 or newer is the proposed minimum. Resolve package dependencies at build time. Native Android and iOS runner directories are not present yet. Generate them in a separate temporary directory, then copy only the platform directories into this app, preserving the existing pubspec, assets and lib files:

```sh
flutter create --platforms=android,ios --org dev.babuni --project-name babunivibez /tmp/babunivibez_runner
# From the repository's app directory, if android/ and ios/ do not already exist:
cp -R /tmp/babunivibez_runner/android /tmp/babunivibez_runner/ios .
flutter pub get
flutter analyze
flutter run
```

These commands are instructions, not a verified build. iOS requires macOS and Xcode. Before installing with real personal data, configure Android backup exclusion and verify iOS backup exclusion or replace the preference storage with an appropriate no-backup store. Inspect release permissions and plugin dependencies. Do not distribute this prototype as a privacy-verified release.

## What is implemented in source

- Birthday input, local 128-bit random seed and a preferred reminder time using SharedPreferencesAsync.
- Daily deterministic SHA-256 selection in Dart from the bundled data, matching the Python reference design; cross-language output parity has not been executed.
- Daily display, source details, copy, light/dark theme, profile editing and deletion.
- Local date refresh on app resume and once per minute while active.
- No account, HTTP client, remote endpoint or runtime content fetch in app-authored code.

Native reminder scheduling, backup exclusions, platform runners, dependency lockfile, release permissions and device verification are outstanding. Reminder time is explicitly displayed as a preference only, not a scheduled notification. English is the first prototype language. No APK or iOS build exists yet.

## Data

The committed asset was assembled directly from the canonical repository collections using the connector script, with counts and source/theme relationships checked. It follows the shape of the Python export tool; byte/semantic comparison with a real Python export remains pending. To regenerate after content changes, export to a fresh temporary path with `python3 tools/export_mobile.py /tmp/wisdom-new.json`, then replace the app asset deliberately. All content is included directly under D006; no manual approvals.

See [mobile implementation](../docs/MOBILE_PROTOTYPE.md) and [privacy](../docs/PRIVACY.md).
