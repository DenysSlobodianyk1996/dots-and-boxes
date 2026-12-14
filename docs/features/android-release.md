# Android release on Google Play: spec

Terms follow [GLOSSARY.md](../../GLOSSARY.md). User stories carry IDs **AR-n** for commits. Builds on the PWA rules (PWA-1..PWA-6, I18N) in [requirements](../dots-and-boxes/requirements.md). This spec changes the shipped decision "Packaging as a native app (Capacitor, TWA) … out of scope" in the [visual refresh spec](./visual-refresh.md).

**Status**: shipped. Live on Google Play: https://play.google.com/store/apps/details?id=app.dotsandboxes since 2026-12-13 (closed test 2026-11-26 → 2026-12-09, then production review). Agreed in a grilling session on 2026-11-18. Player-facing stories are folded into [requirements AR](../dots-and-boxes/requirements.md#ar-android-app). Issues #51, #60.

## Problem Statement

The game is an installable PWA, but children and parents look for games in Google Play, not in a browser. Publishing there needs four things:
- a native Android wrapper;
- a signed App Bundle;
- store texts in English and Ukrainian, plus the Play Console form answers;
- screenshots for phone and both tablet sizes.

The developer account is a personal one, so Play requires a closed test with at least 12 testers for 14 days before production. Today none of this exists, and each manual step is easy to get wrong or forget.

## Solution

- **Wrapper**: Capacitor wraps the existing Vite build as the Android app **`app.dotsandboxes.connected`**, titled **Dots and Boxes: Connected**. The `android/` project is committed.
- **Native touches**:
  - the hardware back button closes the rules panel or a dialog before it leaves the app;
  - the status bar follows the theme;
  - a cream splash screen and an adaptive icon come from the existing logo.
- **Language**: on first launch the app follows the device language (Ukrainian on Ukrainian devices, English otherwise), on the web too.
- **Signing**: a wizard script walks the developer through the steps only a person can do: create the upload keystore, create a Play service account, and store both in GitHub secrets.
- **CI**: as in teach-clock, every merge to `master` that changes the app builds a signed AAB, uploads it to Play's closed testing track (`alpha`) and tags the commit with its version; a merge that touches only docs, tooling or other workflows releases nothing, on Android or the web. Pushing a version tag (`npm run release`) still releases a commit by hand. Promotion to production stays manual.
- **Store package**: `docs/store/` holds everything the developer pastes into Play Console, in both languages:
  - listing texts;
  - release notes;
  - content rating, Data safety, ads, app access and target audience answers;
  - tester invitation;
  - privacy policy (hosted on GitHub Pages);
  - feature graphic;
  - screenshots made by a script for phone, 7" and 10" tablets.

## User Stories

### App

1. **AR-1**: As an Android user, I want to install "Dots and Boxes: Connected" from Google Play, so that I get it where I get every other game.
2. **AR-2**: As a player, I want the Android app to work fully offline from the first launch, so that I can play on a plane.
3. **AR-3**: As a player, I want the back button to close the language menu, the rules panel or the Stop dialog first, in that order, then go from the privacy screen or History (HS-9) back to where I opened it and from Settings to Welcome (like Home, SP-7), and only then leave the app, so that I don't exit by accident.
4. **AR-4**: As a player, I want the status bar to match the light or dark theme, so that the app looks native.
5. **AR-5**: As a player, I want a cream splash screen with the logo and an adaptive launcher icon, so that the app looks finished on my home screen.
6. **AR-6**: As a new player, I want the game on first launch in the first language on my device's list that the app has, otherwise in English (LG-6), so that I don't have to find the language menu first.
7. **AR-7**: As a returning player, I want my language choice to win over the device language once I've used the language menu, so that my choice sticks.
8. **AR-8**: As a player, I want the app to work in portrait and landscape on phones and tablets, so that I can hold the device any way.
20. **AR-20**: As a player, I want the Android app to tell me when a newer version is on Google Play and let me update without leaving the game, so that I always play the latest version.
21. **AR-21**: As a player on an older phone whose system WebView was never updated (Chrome 88 and up, such as a Samsung S8), I want the app to look and work the same as on a new phone, so that I can play it at all.

### Release pipeline

9. **AR-9**: As the developer, I want a wizard that walks me through creating the upload keystore and the Play service account and saves them as GitHub secrets, so that I do the one-time setup correctly once.
10. **AR-10**: As the developer, I want every merge to `master` that changes the app (not only docs) to build a signed AAB, upload it to the closed testing track (`alpha`, so testers get every update, as in teach-clock) with short release notes in both listing languages and tag the commit with its version, so that releasing needs no step at all; a version tag pushed by hand (`npm run release`) still releases its commit.
11. **AR-11**: As the developer, I want `versionName` and `versionCode` derived from the tag, so that I never edit Gradle files to release.
12. **AR-12**: As the developer, I want `npm run android:build` and `npm run android:open` locally, so that I can build and debug without CI.

### Store

13. **AR-13**: As the developer, I want the store listing (title, short description, full description, release notes) ready in English and Ukrainian, so that I can paste it into Play Console.
14. **AR-14**: As the developer, I want ready answers for content rating, Data safety, ads, app access and target audience, so that the Play Console forms take minutes.
15. **AR-15**: As a parent, I want a privacy policy that says plainly the app collects no data, so that I can trust it.
16. **AR-16**: As the developer, I want store screenshots for phone, 7" tablet and 10" tablet in both languages, generated by a script, so that I can regenerate them after UI changes.
17. **AR-17**: As the developer, I want a 1024×500 feature graphic and a 512×512 icon, so that the listing is complete.
18. **AR-18**: As the developer, I want a publishing checklist covering the first manual upload, the 12-tester and 14-day closed test, and the production access application, so that I don't miss a Play requirement.
19. **AR-19**: As the developer, I want a tester invitation text in both languages, so that I can recruit closed-test testers quickly.

## Implementation Decisions

### Capacitor (AR-1..AR-5, AR-8, AR-12)

- Use the current stable Capacitor with `@capacitor/android`, `@capacitor/app`, `@capacitor/status-bar` and `@capacitor/splash-screen`.
- `capacitor.config.ts`: `appId: 'app.dotsandboxes.connected'`, `appName: 'Dots and Boxes: Connected'`, `webDir: 'dist'`.
- The `android/` folder is committed, minus build output and secrets.
- **Native build mode**: `vite build --mode capacitor`: base `/` (the mode forces it, so no `BASE_PATH` is needed) and the PWA plugin disabled (no service worker, no manifests). Capacitor bundles the files, which covers offline play (AR-2). `npm run android:build` runs the web build, then `cap sync android`, then `gradlew bundleRelease`.
- **Back button**: one `App.addListener('backButton')` in a small native-only module (`src/native/`), loaded only in the capacitor-mode build (a compile-time flag, so the web build has no Capacitor code) and only when `Capacitor.isNativePlatform()`. Order of handling:
  1. close the rules panel (`useRulesPanel().close()`);
  2. otherwise close the Stop dialog (`useStopDialog().close()`, its open state shared like the rules panel's);
  3. otherwise `App.exitApp()`.
- **Status bar**: the native module watches `useTheme().theme` and sets the status bar style and background to `--wc-paper` (read from the tokens) whenever the theme changes, so `useTheme` stays web-only. targetSdk 36 makes the app edge-to-edge on Android 15+, where the background call does nothing, so the page runs under the system bars (`viewport-fit=cover`) and pads the app shell and full-screen layers by the safe-area insets (`p-safe-*` in `styles.css`, from Capacitor's `--safe-area-inset-*` or `env(safe-area-inset-*)`); the page's `--wc-paper` then shows behind the status bar. Harmless on the web, where the insets are 0 or the notch's.
- **Icons and splash**: `@capacitor/assets` generates them from the logo source (`src/shared/logo.ts`, through `scripts/generate-icons.ts` output). That gives an adaptive icon (logo foreground on a cream background) and a splash screen on cream in both themes (the launch theme's `windowSplashScreenBackground` and `windowSplashScreenAnimatedIcon` for Android 12+, the bitmap splash below).
- **SDK**: targetSdk is whatever API level Play requires at release time; minSdk is Capacitor's default. Orientation is unspecified (any).
- Web deploys (GitHub Pages) don't change.

### In-app update (AR-20)

- Android only: `@capawesome/capacitor-app-update`, called from `src/native/` like the other native touches, so the web build has no plugin code. The PWA keeps updating itself (`autoUpdate`).
- Google Play's own UI, no in-app banner of ours. At launch the app asks Play for update info once:
  - an update is available and the flexible flow is allowed → `startFlexibleUpdate()`: Play shows its default update prompt, and the download runs in the background while the player keeps playing; "No thanks" in Play's prompt is respected until the next launch;
  - only the immediate flow is allowed → `performImmediateUpdate()` (Play's full-screen update);
  - a flexible update already downloaded (the player left before it installed) → `completeFlexibleUpdate()`.
- When a flexible download finishes (`onFlexibleUpdateStateChange` → `DOWNLOADED`), the app calls `completeFlexibleUpdate()`: Play installs and restarts the app. The current game is saved after every move and restored on launch, so nothing is lost.
- Any plugin failure (no Play Store, a sideloaded debug APK, no network) is reported with `console.warn` and the app plays on.
- Only builds installed from Google Play see updates; test it through internal app sharing or the internal track.

### Old system WebViews (AR-21)

- The Android app draws with the phone's system WebView, which a never-updated phone keeps at the version it shipped with. On Chromium 92 the app was unstyled: Tailwind v4 puts its CSS in `@layer` (Chrome 99), and an older browser drops a whole `@layer` block. On Chromium 104 the chosen color had no ring (Tailwind's `var(--x,)` empty fallbacks void the declaration), and on both the board lost its tints (`color-mix()`, Chrome 111).
- **The floor is Chrome 88** (`OLDEST_CHROME`, `src/static/oldest-chrome.ts`): Tailwind's base styles need `:where()`/`:is()` (Chrome 88). Vite's `build.target` and `build.cssTarget` follow it.
- `oldWebViewCss()` in `vite.config.ts` runs `lowerForOldWebView` (`scripts/css-floor.ts`) on the final CSS files, after the minifier and before Workbox hashes them: `@csstools/postcss-cascade-layers` flattens `@layer` into specificity that keeps the layer order, and `var(--x,)` becomes `var(--x, )`.
- App code avoids what Tailwind can't lower: no `color-mix()` in inline styles (`tint()` in `src/utils/tint.ts` gives `rgba()`), no opacity modifier on a theme color (its fallback is the opaque color; use an alpha-hex token such as `bg-accent-tint` or `bg-backdrop`), and `transform` rather than the `scale`/`translate` properties (Chrome 104). Tailwind doesn't scan `docs/` (`@source not` in `styles.css`).

### Device language (AR-6, AR-7)

- When there is no saved `LOCALE`, `src/i18n` picks `uk` if `navigator.language` starts with `uk`, otherwise `en`. This changes the shipped I18N default (Ukrainian) on the web too. Update the I18N rule in `requirements.md`.
- A saved `LOCALE` always wins.

### Signing and CI (AR-9..AR-11)

- **Wizard**: `scripts/android-release-wizard.sh`, generated with `/wizard`. Steps:
  1. create the upload keystore with `keytool`;
  2. base64-encode it;
  3. open the Play Console and Google Cloud pages to create the service account and grant it release rights;
  4. capture the JSON key;
  5. write the GitHub secrets with `gh secret set`.
- **Secrets**: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `PLAY_SERVICE_ACCOUNT_JSON`.
- **Repository variable**: `ANDROID_PACKAGE_ID` (`app.dotsandboxes`), the Play package the release job uploads to. The wizard sets it from `applicationId`; the job fails at its first step when it is empty.
- Play App Signing stays on, and the keystore is never committed (`.gitignore`).
- **Workflow**: `.github/workflows/android-release.yml` runs on pushes to `master` that change the app (a `paths` list of what goes into it: `src/`, `public/`, `index.html`, build config, `package*.json`, `scripts/`, `android/`, `capacitor.config.ts` and the workflow itself; the Pages deploy uses the same list without the Android parts) and on tags `v*.*.*`. On a `master` push whose version is already tagged it releases nothing. Steps:
  1. `npm ci`, then tests;
  2. web build in capacitor mode, then `cap sync`;
  3. JDK setup;
  4. decode the keystore;
  5. `gradlew bundleRelease`;
  6. upload to the `alpha` (closed testing) track with a maintained Play upload action, with "What's new" set to "Improvements and fixes" (`en-US`) and «Покращення та виправлення» (`uk`);
  7. attach the AAB as a workflow artifact;
  8. on a `master` push, tag the commit `vX.Y.Z` (the tag starts no second run).
- **Versions**: `versionName` = the tag without `v`; `versionCode` = `major*10000 + minor*100 + patch`. Gradle reads both from env vars, with local defaults.
- The first AAB must be uploaded by hand in Play Console (the API can't create the app). The checklist covers it.

### Store package (AR-13..AR-19)

- **Location**: `docs/store/`. Files:
  - `<lang>/listing.md`: listing texts;
  - `play-console.md`: form answers;
  - `publishing-checklist.md`;
  - `tester-invite.md`;
  - `<lang>/<device>/NN-<screen>.png` (`phone`, `tablet-7`, `tablet-10`);
  - `<lang>/feature-graphic.png`;
  - `icon-512.png`.
- **Listing**:
  - title "Dots and Boxes: Connected" / «Крапки й квадрати: ланцюжок» (≤30 characters);
  - short description ≤80 characters;
  - full description ≤4000 characters, covering the classic game, the connected-line rule, vs computer (Easy/Normal) and two players, offline, no ads, no data;
  - category **Board**;
  - first-release notes.
- **Form answers**:
  - Content rating (IARC questionnaire): no violence, no user interaction, no purchases.
  - Data safety: no data collected or shared. Local storage on the device isn't collection.
  - Ads: none.
  - App access: none required.
  - **Target audience**: the game is meant for children. Ticking an under-13 age group puts the app under Google Play's Families policy. The app qualifies (no ads, no data, no external links). The developer confirms the age groups when filling the form; `play-console.md` lists the Families requirements and how the app meets each.
- **Privacy policy**: one text, two pages (PV-1..PV-4, as in teach-clock). The text is i18n (`privacy.*`) rendered by `src/shared/components/PrivacyContent.vue`. In the app it is the `/privacy-policy` route (`src/pages/privacy/`), opened from the footer. For the store listing, `privacyPage()` in `vite.config.ts` renders `src/privacy-static.ts` (Vue SSR through a throwaway Vite server, `ssrLoadModule`) to `privacy/index.html` in every build, linking the app's final stylesheet and adding the dark theme under `prefers-color-scheme`; no script. The dev server renders it at `/privacy/`. Its "Updated" date is the date of the commit being built: `vite.config.ts` sets `VITE_PRIVACY_UPDATED` from `scripts/privacy-updated.ts` (an existing value wins; without git, today in UTC), read as `PRIVACY_UPDATED` (`src/static/privacy.ts`). Served at `<pages>/dots-and-boxes/privacy/`; it matches the precache patterns, and the in-app route's name differs from the folder so the service worker keeps serving the static page there.
- **Screenshots**: `scripts/store-screenshots.ts` (Playwright as a dev dependency, run with `npm run store:screenshots`).
  - Seeds localStorage with fixture games, then captures 5 screens: setup vs computer, a mid-game vs computer, the hero result card, the rules panel, and dark-theme play.
  - Captures them for phone (1080×1920 CSS×DPR), 7" tablet (1200×1920) and 10" tablet (1600×2560), in en and uk. That's 30 PNGs, within Play's limit of 8 per device type.
  - **Feature graphic**: rendered by the same script from an HTML template with the logo and the title on cream (1024×500, en and uk).
- **Publishing checklist**:
  1. create the app in Play Console;
  2. fill the listing;
  3. fill the forms;
  4. first manual AAB upload to internal testing;
  5. a closed test track with ≥12 opted-in testers for 14 continuous days;
  6. apply for production access;
  7. promote the release.

## Testing Decisions

- **Unit tests** (Vitest):
  - device-language default: `uk-UA` → uk, `en-US` and `de` → en, a saved `LOCALE` wins;
  - back-button order, with the Capacitor `App` plugin faked at the module boundary: rules panel open → closes it; Stop dialog open → closes it; neither → exit;
  - the version-code formula;
  - old WebViews (AR-21): `scripts/__tests__/css-floor.spec.ts` builds the Android CSS and fails on anything newer than `OLDEST_CHROME` without a fallback, and on `color-mix()` or a theme-color opacity modifier in app code. A real old browser is a manual check: `npx @puppeteer/browsers install chromium@882387 --platform mac_arm` (Chromium 92; 1012729 is 104), then load the `build:capacitor` output (`npx vite preview`) in it with Playwright's `executablePath`. Playwright's locators need Chrome 105, so drive the page with plain DOM calls.
  - in-app update (AR-20), with the plugin faked: update available → flexible update starts; none → nothing; only immediate allowed → immediate update; already downloaded or download finishing → install; a failing plugin doesn't break the other native touches.
- **Build checks**:
  - `npm run android:build` produces an AAB locally;
  - the capacitor-mode `dist/` has no `sw.js` or manifest;
  - the Pages build still has them.
- **Device QA** on one phone and one tablet (or emulators): install from internal testing, check offline, the back button, the status bar in both themes, the splash, the icon, rotation, and the language on first launch.
- The screenshot script is checked by running it and reviewing the images, not by tests.

## Out of Scope

- iOS / App Store.
- In-app purchases, ads, analytics and crash reporting (Data safety stays "no data").
- A PR-time Android debug build in CI (only tag-triggered release builds for now).
- Automated promotion to production (teach-clock's "Run workflow" production upload would reuse the alpha release's versionCode here, which Play rejects).
- Store localisations other than en and uk.

## Further Notes

- Work on `feat/android-release` from `master` after the UI polish parent has merged.
- After release, fold AR-n into `requirements.md` (new APP/PWA/I18N rules or a new `AND` section) and mark this spec as shipped in `docs/README.md`.
