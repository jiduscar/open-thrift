# Publishing Open Thrift to Google Play

## 1. Create a Google Play developer account
- https://play.google.com/console/signup, one-time US$25 fee. Choose "Organization" (Exploits Mediatech) or "Personal".
- Verify your identity (ID, and a D-U-N-S number for organisations). Personal accounts created after Nov 2023 must run a **closed test with 12+ testers for 14 days** before they can apply for production access.

## 2. Create a release signing key (once, keep it safe)
On your PC (Java installed):
```
keytool -genkeypair -v -storetype PKCS12 -keystore openthrift-upload.keystore -alias upload -keyalg RSA -keysize 2048 -validity 10000
```
Back it up outside the project. In GitHub → Settings → Secrets → Actions add:
`ANDROID_KEYSTORE_B64` (output of `base64 -w0 openthrift-upload.keystore`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` (= upload), `ANDROID_KEY_PASSWORD`.
Then run the **Build Play Store bundle** workflow (Actions tab → Run workflow) to get `app-release.aab`.

## 3. Create the app in Play Console
All apps → Create app: name **Open Thrift**, default language English, App, Free. Accept the declarations.
Turn on **Play App Signing** at first upload (default).

## 4. Complete the Dashboard tasks
- **Privacy policy URL** – publish one at https://openthriftapp.com/privacy (must cover accounts, photos, location, phone numbers, notifications).
- **App access** – provide a test account if reviewers can't browse without login (Explore is open; Sell/Inbox need login).
- **Ads** – No. **Content rating** – questionnaire (user-generated content: yes; moderation and reporting present).
- **Target audience** – 18+.
- **Data safety** – collected: name, email, phone, photos, approximate/precise location, purchase history, device ID (push). Shared: none sold. Encrypted in transit: yes. Users can request deletion: yes (provide a URL/email).
- **Account deletion** – required: add a web page/email process for deletion.
- **Government/financial/health apps** – No.

## 5. Store listing
Short description (80 chars), full description (4000), app icon 512×512, feature graphic 1024×500, at least 2 phone screenshots (take them from the installed APK).

## 6. In-app products (token packs)
Monetize → Products → In-app products: create `tokens_5`, `tokens_15`, `tokens_30` (managed products), set prices in NGN, activate.
Server verification: Play Console → Setup → API access → link your Google Cloud project, give the existing Firebase service account **View financial data** + **Manage orders** permissions. Enable "Google Play Android Developer API" in that Cloud project.
Note: Google requires Play Billing for digital goods such as tokens; the app does not use Paystack inside the Android app.

## 7. Test, then release
1. Testing → **Internal testing** → create release → upload the `.aab` → add testers' Gmail addresses → share the opt-in link. Test purchases with a licence-tester account (Setup → License testing).
2. Personal accounts: run **Closed testing** with 12+ testers for 14 days, then **Apply for production**.
3. Production → create release → roll out. First review usually takes a few days; later updates are faster.
4. For every update increase the versionCode (CI does this automatically from the run number) and upload a new bundle.

## 8. Google sign-in note
v1 supports email + password and fingerprint/face login. If you later add Google sign-in, add the Play App Signing SHA-1 and SHA-256 (Play Console → Setup → App signing) to the Firebase Android app.
