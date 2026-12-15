# Open Thrift (Android, React Native)

Native Android app for [openthriftapp.com](https://openthriftapp.com). Same Firebase project (`open-thrift-72235`) and PHP API as the website.

## Get the APK
Every push to `main` builds the app on GitHub Actions and publishes it to the **latest** release:
<https://github.com/jiduscar/open-thrift/releases/tag/latest> → download `Open-Thrift.apk`, open it on your phone and allow "Install unknown apps".

## One-time setup
1. **Push notifications** – Firebase console → Project settings → Add app → Android, package `com.openthriftapp.app`. Download `google-services.json`, run `base64 -w0 google-services.json` and save the output as the repository secret `GOOGLE_SERVICES_JSON_B64` (Settings → Secrets and variables → Actions). Rebuild.
2. **Release signing (needed for Play Store)** – see `PLAY_STORE_GUIDE.md`.
3. **Google Play Billing** – create in-app products `tokens_5`, `tokens_15`, `tokens_30` (consumable) in Play Console; upload `api/_play.php` and the updated `api/fn.php` to the server.

## Develop
```
npm install --legacy-peer-deps
npx react-native start
npx react-native run-android
```
