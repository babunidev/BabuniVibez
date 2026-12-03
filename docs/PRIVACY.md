# Privacy and offline operation

> **2026-12-02 — D007:** PWA-first supersedes the native-first release plan. Existing Flutter work is retained as a deferred prototype. The public web app requires HTTPS for initial installation and updates; daily computation and profile storage remain local. Closed-app timed notifications are deferred rather than introducing a push backend. See [PWA plan](PWA_PLAN.md).

A central part of my idea is that the developer never needs to know a person's birthday. The app must work without connecting to anything.

## Historical native privacy boundaries

No backend, account, network API, analytics, ads, trackers, remote crash reporting, remote push service, device fingerprint or location access. Android release must omit INTERNET permission; review merged manifest. iOS has no equivalent universal internet-permission switch: audit dependencies and code and test traffic. No external runtime assets or fonts.

## Historical native local data proposal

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

## Active PWA privacy boundary

Initial download and static updates use HTTPS. The app sends no personal inputs or messages to the host; ordinary hosting request metadata may exist. Browser storage may be cleared or evicted, and browser/OS backup behavior cannot be guaranteed by the application. No remote push (superseded by the opt-in daily reminder, D015, below). Dedicated origin, restrictive CSP, minimal logs and verified offline readiness are planned; no deployment or verification yet. See [PWA plan](PWA_PLAN.md).

## W1 source implementation

The web core uses a single origin-local storage record for birthday and seed, no network API, and a restrictive meta CSP. Reset removes the record; browser storage may fail or be cleared by the user/OS. HTTP header configuration, browser network inspection and offline verification remain W3 work. See [web core](WEB_CORE.md).

## W2 offline cache

The worker precaches only ten public assets and omits credentials/referrers in its explicit download requests. No personal data enter the cache. Local profile storage is separate. Real browser/network and host header verification remain outstanding. See [PWA installation](PWA_INSTALLATION.md).

## W3 privacy preparation

The nginx example disables access logging for the proposed app virtual host and limits public files. Page connections are prohibited by CSP; worker downloads remain same-origin. Error/upstream logs and actual host configuration remain unverified. Profile reset/edit now also clears previously rendered message/source content. Real-browser checks were blocked at navigation; see [web security](WEB_SECURITY.md).

## Language preference

The multilingual preview stores a language code in a separate localStorage record. No network request is introduced. Erasing the personal profile removes birthday and seed but retains the non-personal language preference. All translations are bundled locally.

## Daily reminder (D015) — 2026-12-03

The reminder is optional and only offered in the installed app. Without it, nothing changes: the app sends no personal data anywhere. If someone turns it on, the server at `vibez.babuni.dev` stores exactly what that setting needs: the push address the browser creates for this app (an endpoint at the phone maker's or browser's push service, with two public keys used to encrypt the wake-up), the chosen time, the time zone and the date the last reminder was sent. It never receives the birthday, seed, profile, language or message text. The wake-up it sends is encrypted and contains no text; the message in the notification was calculated on the phone in advance and is stored there.

Residual limits: the push address is a pseudonymous identifier issued by Google, Apple, Mozilla or Microsoft, whose push services deliver the wake-up and see its timing. The reminder service writes no request logs and nginx keeps per-address rate-limit counters in memory only; the operating system may show notification text on the lock screen. Turning the reminder off or erasing the profile deletes the server record immediately when online; otherwise the device unsubscribes and the record is deleted at the next delivery attempt.
