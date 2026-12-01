# Privacy and offline operation

A central part of my idea is that the developer never needs to know a person's birthday. The app must work without connecting to anything.

## Required boundaries

No backend, account, network API, analytics, ads, trackers, remote crash reporting, remote push service, device fingerprint or location access. Android release must omit INTERNET permission; review merged manifest. iOS has no equivalent universal internet-permission switch: audit dependencies and code and test traffic. No external runtime assets or fonts.

## Local data proposal

| Data | Location | Purpose |
| --- | --- | --- |
| Birth date | Private app storage | Recalculate symbolic profile |
| Random installation seed | Private app storage | Message variation; never exported as identifier |
| Notification settings and locale | Private app storage | Daily delivery |
| Current message / bounded content IDs if necessary | Private app storage | Stability and repetition control |
| Wisdom library | Bundled immutable asset | Offline content |

No developer-held data. Local persistence is needed for reminders without repeated onboarding; confirm this interpretation before expanding storage. Do not store names, gender, location or sensitive personal histories. Exclude profile/cache from cloud backup and device transfer where platform APIs permit; test actual behaviour. No personal values in logs or crash output.

Deletion cancels pending reminders and removes profile, seed, derived cache and stored IDs. Reinstall/reset may change the sequence. Notification previews and OS-level mirroring/backups are platform concerns; explain any residual limits. Copy/share is an explicit user action, not background export.

## Release evidence

Airplane mode first-launch, generation, scheduling and reset; inspect permissions/dependencies; capture network traffic during app flows; test backup exclusions and deletion, reboot and app update. Use synthetic profiles. Distinguish OS/app store traffic from app-originated traffic. No privacy claim is considered verified until tested on actual release builds.

## Mobile prototype status

The source uses one local SharedPreferencesAsync profile record, with removal on reset, and bundled assets. No app-authored HTTP calls are present. Platform backup exclusion is not implemented or verified; system preferences may be included in OS backups. The prototype is for synthetic profiles only until native privacy configuration and device checks are completed. No native notification scheduling or pending notifications exist yet. See [mobile prototype](MOBILE_PROTOTYPE.md).
