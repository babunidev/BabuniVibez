# Design

> **2026-12-02 — D007:** PWA-first supersedes the native-first release plan. Existing Flutter work is retained as a deferred prototype. The public web app requires HTTPS for initial installation and updates; daily computation and profile storage remain local. Closed-app timed notifications are deferred rather than introducing a push backend. See [PWA plan](PWA_PLAN.md).

What matters to me is a calm experience with almost nothing to configure.

## Proposed interaction

1. Onboarding: enter a valid full birth date, select the local daily notification time or leave notifications disabled, explain local-only storage, then grant notification permission when appropriate.
2. Home: today's date and one short, readable positive message. Reopening on the same local day preserves the message.
3. Settings: edit birthday, notification time, notification enabled, language (system default) and erase local profile. No sign-in.
4. Optional copy/share of the text only through an explicit OS action; exclude personal metadata and never transmit automatically.

No streaks, feeds, social systems, ads, scoring, horoscope menus, upselling or push campaigns. Do not ask for belief, gender or location.

## Visual direction (proposal)

Quiet typography, generous spacing, accessible contrast, system text scaling, light/dark support, minimal motion and no mandatory illustrations. Content should remain readable with long translations and screen readers. One to three short sentences, not a long reading. No claim of scientific authority.

## Edge states

Handle invalid/future birthday, leap-day births, unsupported date ranges, missing content locale, denied notifications, profile changes and deletion without coercion. Offline core remains usable even with notifications denied. No requirement to grant unrelated permissions.

Visual identity, typography and palette remain open. No UI has been implemented.

## First mobile source experiment

A minimal Material 3 UI now exists in source: birthday entry, one daily message, optional source details, copy and settings for birthday, preferred reminder time and local deletion. Light/dark palettes use muted greens. The reminder time explicitly states scheduling is not implemented. Visual and interaction behavior has not been tested on devices. See [mobile prototype](MOBILE_PROTOTYPE.md).

## Active W1 web experience

The web prototype implements one birthday input, one daily message, copy, optional source details and local profile settings. No notification-time control. English, muted greens, serif wisdom text and system light/dark theme are provisional. See [web core](WEB_CORE.md); browser rendering is not yet verified.

## W2 installation experience

The web prototype now has a provisional olive-and-sun app icon, install button, manual installation instructions and offline/update status. No timed reminder control or push service. See [PWA installation](PWA_INSTALLATION.md).

## Multilingual preview

English, Deutsch and Svenska are selectable before and after onboarding. The chosen language is stored locally. Translated interface and installation status are included; German/Swedish use eighty complete originals each until other categories are translated. A visible preview note explains this. Bibliographic metadata remains as recorded. See [localization](LOCALIZATION.md).

## Complete three-language experience

The former German/Swedish preview is superseded by equal content in all three languages, including composed and historical messages. Switching language preserves the selected IDs and source. Localized quotation provenance identifies new translations of the recorded English editions. Source details preserve original titles and wording where needed. All changes remain offline and no additional onboarding is introduced.

## D009 — Quiet daily view (2026-12-02)

The everyday screen shows the date above the existing star, the daily text (and reflection where applicable), copy and source icons, and a settings gear at bottom right. The gear toggles the settings area, top-left BabuniVibez branding, bottom-left About & sources and the installation/update/offline status and Babuni portfolio link. Language selection belongs only in settings, including before onboarding. The gear remains available on small scrolling screens; controls use 44px targets and localized accessible labels. The source icon is available for every message, including original material, and preserves attribution and edition details in the source dialog; copied historical text retains attribution. The source library scrolls separately below a persistent header with a close icon. The portfolio link opens www.babuni.dev only when explicitly selected, in a separate context with no referrer. No background network access. Existing color, type and star are preserved.
