# Sand & Steel — Data safety + declarations (DRAFT — Walter enters/confirms in Play Console)

Code truth at origin/main ccbd9ba6 (Dec 8 2026): optional Firebase Auth
sign-in (email/password, Google, Facebook, Apple, Microsoft); saves in
localStorage; Drive backup only on user tap into the player's own Google
Drive; no analytics, no ads SDK, no IAP/Play Billing, no chat/UGC, no
location/contacts/photos. Only Android permission: INTERNET
(android/app/src/main/AndroidManifest.xml). App ID `com.phatass.sandandsteel`,
targetSdk 36, versionCode 1, versionName 1.0.

## Data safety form answers

- **Collects data:** Yes, optional (guest play is the full game):
  email address, display name, profile photo URL if the provider supplies
  one, user IDs (Firebase UID + provider account ID) — purpose: account
  management. Firebase Auth also processes IP address and user-agent for
  security/abuse prevention (declare per Firebase Play disclosure at
  submission). The Drive backup file (game save, Files/docs) is uploaded
  only on user tap to the player's own Drive — purpose: app functionality.
  Not for marketing/tracking.
- **Shares data:** **Provisional — do not submit until reviewed.** Firebase Auth processes sign-in identity. The app also creates and reads a save-backup file in the user's own Google Drive when the user taps Backup/Restore. This is an off-device transfer to Google; confirm whether the exact Drive API implementation qualifies for a Play Data Safety user-initiated-transfer/service-provider exception. Do not assume that “the user's own Drive” automatically means No sharing. Re-check Firebase SDK disclosures too.
- **Encrypted in transit:** Yes (Firebase/HTTPS).
- **Deletion:** Yes — in-app Settings → Game → Delete account
  (src/components/hub/DeleteAccountModal.tsx) plus the live public deletion
  page https://mindoblivion.github.io/game-privacy/sand-and-steel/delete-account/
  (use this nested URL in Play Console; the root /game-privacy/delete-account/
  is 404). Caveat: in-app sign-in inside the Capacitor
  WebView is documented as not expected to work — guest/offline play is
  unaffected; native-auth vs guest-only-in-app is an open Walter decision.
- **Privacy policy URL:** https://mindoblivion.github.io/game-privacy/sand-and-steel/
  (live, updated December 11, 2026; mirrors `docs/play/privacy-policy.md` and
  `src/data/privacyPolicy.ts` / `/privacy`). Developer Phatass, contact
  phatass731@gmail.com — paste the URL into Play Console.

## Drive backup disclosure review (required before submission)

The app accesses the save data to serialize it, uploads it to the player's own Google Drive only after a user tap, and reads it back only after Restore. Google Play's Data Safety help distinguishes user-initiated transfers from ordinary app collection/sharing, but its Drive-backup example is conditional on the app not collecting/accessing the data. This app does access the save contents to create and restore the backup, so the owner must verify the correct classification for the actual Drive API flow. If no exception applies, declare the appropriate app-activity/files data and sharing purpose; do not guess. The current “Shares data: No” line is a draft, not an approved answer.

Official reference: https://support.google.com/googleplay/android-developer/answer/10787469

## Declarations

- **Ads:** No. **In-app purchases:** No (cosmetics/battle pass planned, NOT
  shipped — declare No today; Play Billing is mandatory before any sale).
- **Simulated gambling:** NO — BET-1 removed bookmaker/Omen/coin-toss; inert
  save fields only; deterministic 25g shrine alms; story dice-cheat chapter
  is narrative, not a mechanic.
- **Target audience:** 18+ / not child-directed.
- **IARC content rating pre-answers:** fantasy violence YES (armed duels, no
  gore/dismemberment), sexual content NO, language NO, controlled substances
  NO, gambling NO, user-generated content NO, location sharing NO, digital
  purchases NO, ads NO. Expected Teen / PEGI 12–16 — unverified until Walter
  runs the questionnaire in Console.
- **News / health / financial / government app:** No.
- **App access for reviewers:** Play as Guest, no credentials needed.

## Crashlytics delta (apply when VITE_CRASHLYTICS=1 ships)

Firebase Crashlytics (native Android only) adds, collected automatically at
crash time: stack traces, relevant app state, device metadata, and the
Crashlytics installation UUID (Firebase Play data-disclosure page).
Data safety answers to add: **App info and performance → Crash logs +
Diagnostics** and **Device or other IDs → Device or other IDs** — collected,
not shared, required (no per-player opt-out), purpose app functionality /
analytics, encrypted in transit. No user ID is set and no save data is sent.
Until the flag ships, collection is disabled in the manifest
(`firebase_crashlytics_collection_enabled=false`) and these rows stay OUT
of the form.
