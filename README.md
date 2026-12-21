<p align="center">
    <img src="assets/splash-icon.png" width="200" alt="subsocial icon">
</p>

# subsocial

A local-first mobile feed for Facebook, Instagram, Reddit, X, and YouTube.

Connect your accounts and read posts from your platforms in one chronological feed.
Saved posts and login sessions stay on your device. The app connects directly to platform websites
and has no server of its own.

## Usage

#### Connect platforms

Open the menu at the top of the feed and tap the globe icon next to a platform to sign in.
Close the browser to return to the feed. Connecting a new platform refreshes all connected platforms.

Use the eye icon next to a connected platform to show or hide its posts.

#### Feed

Scroll through posts, threads, images, and videos from your visible platforms.
Tap Show more to expand long posts, or tap an image to open it full screen.
Open an original post in the platform's app when installed, or in the built-in browser.

The feed refreshes automatically whenever you open the app. Pull down to refresh it manually.
Saved posts remain readable while new posts load. The header shows which platforms are still
refreshing.

Feed refreshes use direct requests with your on-device login session. If a platform needs you to
sign in again, a "needs attention" notice appears below the header. Tap its globe icon to handle
the page, then close it to retry. Other platforms can finish refreshing while you wait.
Rate-limited requests stop and respect the platform's retry delay.

Reddit loads your home feed of subscribed communities.

Your reading position is saved. When scrolling back up through the feed, use Back to top to return
to the newest posts.

#### Platform browser

Use the globe icon in the feed menu to browse a platform's website.
The browser toolbar also lets you open its installed app.

To disconnect a platform or switch accounts, use the logout button in the browser toolbar.
This deletes that platform's saved posts and login cookies from subsocial. Logging out of YouTube
also clears the Google sign-in cookies used by YouTube.

#### Export and import data

Tap the export icon at the top of the feed menu to share a backup of the feed database.
The backup includes saved posts and media metadata, but not login cookies or app preferences.
Tap the import icon to replace the saved feed with a backup using the current database schema.

The app keeps the newest 500 feed groups per platform, including complete threads.
Older posts are removed as new ones arrive, so the saved feed is a recent cache rather than an archive.

## Development

Database migrations live in `drizzle/`. After changing `src/db/schema.ts`, run
`bunx drizzle-kit generate --name <change>` and review the SQL before committing it.
The app applies pending migrations before mounting its screens. Imports copy validated data into
the current schema without replacing its migration journal or upgrading the backup.
The initial migration retains existing tables and rows while creating a missing Drizzle journal.
The initial migration's JSON index expressions are corrected for [Drizzle Kit #6062](https://github.com/drizzle-team/drizzle-orm/issues/6062);
review generated expression indexes until that fix reaches the stable tooling.

Bun patches Expo UI so the shared Slider supports release callbacks and colors, and Drizzle so
one-shot SQLite queries finalize their prepared statements. These patches are declared in package.json.

Gesture Handler stays above Expo SDK 58's recommended version for the
[Android startup crash fix](https://github.com/software-mansion/react-native-gesture-handler/issues/4523).
The `expo.install.exclude` entry keeps Expo from downgrading Gesture Handler.

Bun also patches expo-quick-actions 6.0.2 so an Android shortcut with a `targetUrl` param opens
that URL in the platform's own app, using the app's icon. Upstream shortcuts can only reopen
subsocial. Keep the patch until upstream supports external shortcut targets.

## Internal releases

Put optional, plain-text release notes in the body of the `feat: vX.Y.Z` version commit. The same text appears on GitHub and in the update dialog. Leave the body empty for a version-only prompt.

Push to `main` to build Android and iOS with EAS. GitHub Releases hosts only `update.json`, with the version, build numbers and EAS links. Anyone can use these links to download the APK and IPA, including the registered device IDs in the IPA. Only registered iPhones can install it.

1. Create a [fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new) scoped to the release repositories with **Contents: Read and write**. Save it as `RELEASE_TOKEN` (Secret) in each EAS project's **preview** environment. Only the publish job uses it. Renew it before expiry.
2. Connect GitHub in EAS (root: `.`) and allow unauthenticated internal builds. Keep the existing Android keystore.
3. Join the Apple Developer Program, run `eas device:create` for each iPhone, then `eas credentials:configure-build -p ios -e production` for `com.subbyte.subsocial` and `eas credentials:configure-build -p android -e production`.
4. Share the [EAS install link](https://docs.expo.dev/build/internal-distribution/) for the first install. The app checks for updates on launch. [Export data](#export-and-import-data) before uninstalling a Play build, then install the APK, import and sign in again.

Use `X.Y.Z` and integer EAS build counters. For a new iPhone, run `eas device:create`, then `eas build:resign -p ios -e production` with all devices selected. Send the new install link to that friend. For annual renewal, refresh Ad Hoc profiles with `eas credentials -p ios`, rebuild and update before expiry. If [downloads expire](https://expo.dev/security), rerun the release from GitHub after this workflow has reached `main`:

```sh
git fetch origin main
eas workflow:run .eas/workflows/release.yml --ref origin/main
```

## License

This project is source available under the [Sustainable Use License, version 1.0](LICENSE.md).
