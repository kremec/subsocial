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

Push to `main` to build Android and iOS and refresh both unlisted update files. Before the first release:

1. Initialize [Expo Hosting](https://docs.expo.dev/eas/hosting/deployments-and-aliases/) **once** in this app directory. Each platform gets its own random URL. Keep both URLs unchanged for installed apps.

   ```sh
   domain="subsocial-$(openssl rand -hex 5)"
   android="android-$(openssl rand -hex 16).json"
   ios="ios-$(openssl rand -hex 16).json"
   mkdir -p ".expo/$domain"
   echo '{}' > ".expo/$domain/$android"
   echo '{}' > ".expo/$domain/$ios"
   eas deploy --prod --dev-domain "$domain" --export-dir ".expo/$domain" &&
     eas env:set production --name ANDROID_UPDATE_URL --visibility sensitive --value "https://$domain.expo.app/$android" &&
     eas env:set production --name IOS_UPDATE_URL --visibility sensitive --value "https://$domain.expo.app/$ios"
   ```

2. Connect GitHub in EAS (root: `.`) and allow unauthenticated internal builds. Keep the existing Android keystore.
3. Join the Apple Developer Program, run `eas device:create` for each iPhone, then `eas credentials:configure-build -p ios -e production` for `com.subbyte.subsocial` and `eas credentials:configure-build -p android -e production`.
4. Share only the [EAS install link](https://docs.expo.dev/build/internal-distribution/) with friends. The APK contains only the Android update URL. Anyone with an iOS update or install link can download the IPA (including registered device IDs), but only registered iPhones can install it. [Export data](#export-and-import-data) before uninstalling a Play build, then install the APK, import and sign in again.

Use `X.Y.Z` and integer EAS build counters. For a new iPhone, run `eas device:create`, then `eas build:resign -p ios -e production` with all devices selected. Send the new install link to that friend. For annual renewal, refresh Ad Hoc profiles with `eas credentials -p ios`, rebuild and update before expiry. If [downloads expire](https://expo.dev/security), run `eas workflow:run .eas/workflows/release.yml` from a clean `main` checkout.

## License

This project is source available under the [Sustainable Use License, version 1.0](LICENSE.md).
