# Platform feasibility — offline delivery

> **2026-12-02 — D007:** PWA-first supersedes the native-first release plan. Existing Flutter work is retained as a deferred prototype. The public web app requires HTTPS for initial installation and updates; daily computation and profile storage remain local. Closed-app timed notifications are deferred rather than introducing a push backend. See [PWA plan](PWA_PLAN.md).

2026-12-01. Documentation review, not a mobile device spike. Flutter, Dart, adb and Xcode were not available in the development sandbox. Python 3.13.5 and SQLite 3.46.1 were available. No SDK versions or dependencies have been pinned and no mobile SDK build is claimed.

## Flutter and SQLite

Flutter supports mobile deployment and documents local SQLite access through sqflite. Candidate approach: pure Dart domain library, bundled read-only SQLite asset copied/installed into private local storage, separate preferences and native scheduling adapters. Validate the selected plugin, bundled asset installation, JSON SQL functions, read-only opening, permissions and dependencies in an actual build. SDK versions must come from flutter --version and device build evidence, not assumed from online documentation.

References: [Flutter supported platforms](https://docs.flutter.dev/reference/supported-platforms), [SQLite cookbook](https://docs.flutter.dev/cookbook/persistence/sqlite), [iOS build requirements](https://docs.flutter.dev/deployment/ios).

## Android proposal

Use OS local notification permission and a one-shot inexact local alarm by default; calculate or retrieve daily text at dispatch and schedule the next local civil date. Exact alarm access is restricted and may be denied/revoked; do not request exact permissions by default or promise minute-perfect delivery. Prototype background execution, process death, Doze, reboot rescheduling, DST, time-zone changes, notification denial and force-stop; report missed/delayed events rather than claiming guaranteed delivery. No INTERNET permission in the merged release manifest.

Reference: [Android alarm scheduling](https://developer.android.com/develop/background-work/services/alarms), [exact alarm changes](https://developer.android.com/about/versions/14/changes/schedule-exact-alarms).

## iOS proposal

Local notification requests contain prepared content and trigger conditions. The system can deliver scheduled requests without the app running, but this does not execute arbitrary daily message-generation code. Background tasks are opportunistic. Prototype a rolling queue of 30 dated messages (experimental size, not a verified OS limit); replenish on launch and opportunistic refresh. Test actual pending-request capacity, cancellation, date/time-zone changes, content updates, profile deletion and exhaustion. An optional generic recurring reminder after exhaustion is a proposed degraded mode, not a guaranteed automatic handoff; avoid duplicate notifications. No APNs or remote fetch.

References: [Apple local notification scheduling](https://developer.apple.com/documentation/usernotifications/scheduling-a-notification-locally-from-your-app), [background tasks](https://developer.apple.com/documentation/uikit/using-background-tasks-to-update-your-app).

## Remaining device spike (M1 gate)

Build minimal Flutter Android and iOS targets with pinned versions and audited dependencies; open a bundled test DB in airplane mode, schedule a local notification, close the app and record delivery, cancel and reschedule, inspect release manifest/entitlements. iOS requires a suitable Apple/Xcode build environment. Record commands, OS/device versions, actual output and known failures in DEVLOG. The final user-visible compromise for iOS queue exhaustion remains unapproved.
