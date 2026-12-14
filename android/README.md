# Mallik Shaadi for Android

This project launches https://mallikshaadi.com/ as a Trusted Web Activity. It uses the installed browser and an internet connection. App updates to the site are visible without repackaging. The bundle contains the launcher, not a snapshot of the wedding.

## Build and sign

- Use Android Studio with JDK 21 and Android SDK 36. Open this android directory. Run `./gradlew :app:bundleRelease` for an unsigned build or download the Android bundle workflow artifact.
- Confirm the app name and package ID before uploading. The proposed ID is `com.mallikshaadi.planner`. Keep it stable for future releases. Increase versionCode on each upload.
- Use Build → Generate Signed Bundle / APK → Android App Bundle with a privately held upload key. Keep the keystore and passwords out of Git. Use Play App Signing. Never use the debug key for distribution.

## Before distribution

- Require server-side authorization for the plan, its updates and the assistant. Remove personal data from public static files, browser fallback data and version history. Restrict the repository. Test signed-out access. A Play tester list cannot secure a website.
- Create the app in Play Console, configure Play App Signing and get the **app signing certificate** SHA-256 fingerprint. The upload certificate may be different.
- Replace the example fingerprint below and serve the JSON at https://mallikshaadi.com/.well-known/assetlinks.json with HTTP 200, application/json and no redirects. For this Vite site the file belongs under public/.well-known/. Verify the response after deployment. Until verification the browser can display its address bar.

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "com.mallikshaadi.planner",
    "sha256_cert_fingerprints": ["REPLACE_WITH_PLAY_APP_SIGNING_SHA256"]
  }
}]
```

- Start with internal testing for approved accounts. Test the Play-installed version on Android, including login, the guided tour, maps, back navigation, restore and download, and offline behavior. Use synthetic wedding records for review and screenshots.
- Before a wider release, confirm Play Console eligibility, app access instructions, privacy policy, data safety (including AI processing), audience, rating, support contact and store listing. Public use requires isolated wedding data per authorized group.
