# Mobile prototype — M3 source foundation

> **2026-12-02 — D007:** PWA-first supersedes the native-first release plan. Existing Flutter work is retained as a deferred prototype. The public web app requires HTTPS for initial installation and updates; daily computation and profile storage remain local. Closed-app timed notifications are deferred rather than introducing a push backend. See [PWA plan](PWA_PLAN.md).

2026-12-01. The first mobile implementation begins with the simple daily experience rather than a dashboard.

## Components

| File | Responsibility |
| --- | --- |
| [pubspec.yaml](../app/pubspec.yaml) | Flutter source package, asset and pinned direct dependencies |
| [wisdom.json](../app/assets/wisdom.json) | Bundled local library and symbolic constants |
| [wisdom.dart](../app/lib/wisdom.dart) | Pure Dart date validation, theme weights, SHA-256 seeded selection and composition |
| [main.dart](../app/lib/main.dart) | Birthday setup, daily display, source dialog, copy and minimal settings |

The data contains 333 text records (120 original full messages, 160 fragments, 44 original inspired reflections and 9 historical quote records), 40 themes, 24 source records including calendar and original content, 201 Chinese New Year boundaries and 10 templates. Existing IDs and content/rules versions 4/3 are retained. The committed asset was assembled in the connector from the canonical collections, not produced by running the Python exporter. Static checks confirmed counts, unique text IDs and valid source/theme references. Source wording and edition accuracy are not newly verified here.

The engine uses the reference civil date, birthday, seed, versions, 2/4/3 theme weights and 25/60/15 quote/composed/complete selection. Unsigned 64-bit rejection sampling uses BigInt to avoid signed integer overflow. It keeps quotation and original reflection separate. The UI computes locally; it contains no HTTP or remote storage code. It reads a single local preference record containing birthday, random seed and reminder time. Profile deletion removes that record. No actual notifications exist yet, and no notification toggle falsely indicates otherwise.

## Technical choices and limitations

ChatGPT (GPT-6.2) implemented the source, using Material 3 with a muted green palette and English text, crypto 3.0.6 (pure Dart SHA-256), shared_preferences 2.5.3 (local platform preferences) and a JSON asset rather than a runtime SQLite plugin for this first prototype. These are implementation choices; the visual identity remains open. Package documentation: https://pub.dev/packages/crypto/versions/3.0.6 and https://pub.dev/packages/shared_preferences/versions/2.5.3. Dependencies are resolved during development, not as content downloads by app code.

Flutter, Dart and adb were unavailable in the Linux sandbox, so the Dart code has not been compiled, analyzed or executed. No platform runner, dependency lockfile, APK or iOS archive yet. No actual network traffic or backup behaviour verified. Native backup exclusion is particularly important because platform preferences can be backed up by OS services. Until this is resolved, use synthetic profiles only. Native notification scheduling, clock-change/reboot handling and permission checks are outstanding. See [app setup](../app/README.md) for reproduction instructions and [platform feasibility](PLATFORM_FEASIBILITY.md).

No new manual content approvals or editorial gates.
