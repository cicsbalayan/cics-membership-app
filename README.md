# CICS Membership

The CICS Student Council membership app for iOS and Android. Students of the
College of Informatics and Computing Sciences, BatStateU TNEU Balayan, sign up
with their school email, apply for membership, and carry a digital member ID
with a QR code the council can verify.

- **Apply** with your SR code, year level and section.
- **Track** your application while the council reviews it.
- **Show** your digital ID. Its QR opens a live check on the council's site,
  so a revoked ID can't pass as valid.
- **Use member services.** Perks, links and request desks the council runs.
  Members-only services stay locked until the council approves you.
- **Hear from the council.** Announcements, updates and personal messages
  arrive in the app's inbox and as phone notifications.
- **Stay current.** The app notices new builds and installs them (Android) or
  points to the download (iPhone).
- **Study helper.** See your Google Classroom assignments and due dates, and
  have an AI answer them, explain them or plan them. It works with any model
  (Gemini, Groq, OpenCode Zen, OpenRouter, xAI, OpenAI, Mistral, Cerebras,
  DeepSeek, or any OpenAI-compatible URL) and finds its own tools in your apps
  through Composio.

Built with Expo (SDK 58), Expo Router and Better Auth. Data lives in a Neon
Postgres database behind the council's admin platform,
[cics-membership-admin](https://github.com/cicsbalayan/cics-membership-admin). This app never talks to the database directly and holds no
secrets of the council's. The study helper's keys are the student's own and
stay on their phone.

## Run it locally

```bash
npm install
cp .env.example .env        # point EXPO_PUBLIC_API_URL at the admin platform
npx expo run:android        # or: npx expo run:ios (macOS only)
```

## Project layout

```
index.ts            entry: defines the background task, then loads Expo Router
src/app/(auth)/     sign in, sign up
src/app/(app)/      signed-in only: apply, service/[id], study/, and (tabs)/
src/app/(app)/(tabs)/  bottom navigation: home, services, digital ID, inbox, profile
src/app/maintenance.tsx  shown instead of the app while the council switches it off
src/app/update.tsx  app update screen (signed in or out)
src/components/     panels, buttons, grouped lists, the member card
src/lib/            API client, auth, membership, inbox, updates, offline cache
src/lib/study/      study helper: providers, model client, Composio, Classroom, agent
src/theme/          colors, fonts and shadows
plugins/            config plugins (CI sets the Android versionCode)
android/  ios/      native projects, generated from app.json
```

## How it works

**Feature flags.** The council can switch off the whole app (maintenance),
new accounts, membership applications, services or the study helper from the
admin console.
The app reads the switches from the public, cached `/api/v1/config` on
launch, on returning to the foreground and every two minutes, and keeps the
last copy on the phone. When the server refuses a request because a switch
is off (503 with a `flag`), the app follows it straight away
(`src/lib/flags.tsx`).

**Look.** A light, high-contrast theme (`src/theme/index.ts`): white
surfaces on a paper-grey canvas, IBM Plex Sans, CICS navy for actions and the
ID card, brass gold for perks. Depth comes from layered `boxShadow`s rather
than glows, and there is no full-screen backdrop, so screens stay cheap to
draw. Perks (services of type Perk) are listed on the ID tab under the card,
since they're claimed by showing it.

To review screens without a phone, run the web build against a stub API:
`EXPO_PUBLIC_API_URL=http://localhost:<port> npx expo start --web`. Web is
only for previews; `src/lib/secure-store.web.ts` keeps the session in memory
there.

**Members only.** The Services tab lists every service, but members-only ones
come back from the server locked, without their details or link, until the
student's membership is approved. The digital ID tab works the same way.
A service can carry a list of links (e.g. each capstone's Drive folder) and
a price list with a discount (e.g. ₱1 off every printed page), which the
service screen shows with a cost calculator. Locked students see the member
price and how many links there are, but not the links themselves.

**Online-first.** Every screen asks the admin platform for fresh data. The
last good copy of the membership and the inbox is saved on the phone
(`src/lib/cache.ts`) and only shown when the server can't be reached, with an
offline banner; the digital ID still opens without a connection. Everything
refreshes when the connection comes back. Signing out deletes the saved copy.

**Notifications.** Council admins send them from the admin console (to
everyone, active members, or chosen students), and students get one
automatically when their application is approved or rejected. There is no
push service: while the app is open it checks every minute, and a background
task (`expo-background-task`, at most every ~30 minutes, timing up to the OS)
checks while it's closed. Both first hit a cached "latest notification" stamp,
so idle checks don't wake the database. New items show as local phone
notifications on the "Council announcements" channel. Real push (instant,
through Firebase) would need a Firebase project and, on iPhone, a paid Apple
Developer account.

**Updates.** CI stamps each build with its run number
(`EXPO_PUBLIC_BUILD_NUMBER`) and publishes `latest-android.json` /
`latest-ios.json` next to it on the `app-latest` release. The app checks on
launch, when it comes back to the foreground, and in the background (then
notifies once per new build). On Android it downloads the APK and opens the
system installer, which always asks the student to confirm; the first time,
Android also asks to allow installs from CICS Membership. On iPhone it opens
the download page, since a sideloaded IPA has to be reinstalled. Local and
development builds are build 0 and never offer updates.

**Study helper.** Tadone's assignment helper, in the app (`src/lib/study/`,
`src/app/(app)/study/`). It runs entirely on the phone: there's no server
part and the council pays for nothing.

- *Any model.* Every provider is reached through the OpenAI-compatible
  `/chat/completions` API (`providers.ts`, `llm.ts`). Paste a key and the app
  recognises the provider from its prefix (`AIza`, `gsk_`, `sk-or-`, `xai-`,
  `csk-`…), or tries the likely ones, reads the key's model list, and picks a
  tool-capable model plus two fallbacks (free ones first on gateways that
  label them). A busy or rate-limited model gets one retry, then the
  fallbacks; the student can pick another model at any time.
- *Automatic tools.* The student signs in with their own Composio account
  (the `composio login` browser flow) and connects apps with one tap. The
  model gets three small tools: `find_app_tools` (Composio's tool router
  searches by meaning and returns a plan, pitfalls and input schemas, so no
  tools are set up by hand), `run_app_tool` and `connect_app`. Tool results
  are trimmed to fit free tiers' token limits (`agent-tools.ts`).
- *Asks before changes.* Read-only tools (Composio's `readOnlyHint`, or a
  read-style slug) run on their own; anything that creates, sends, edits or
  deletes waits for Allow in the chat. Students can turn this off in Study
  settings.
- *Assignments.* Classroom sync costs one Composio call plus two per class
  and is cached on the phone. "Answer with AI" starts a chat that knows the
  assignment's instructions and attachments. Google only lets the app that
  created an assignment attach files or turn it in, so the answer is saved as
  a Google Doc and the student attaches it in Classroom.
- Keys live in SecureStore under the signed-in account and are deleted on
  sign-out.
- The council's "Study helper" switch hides the Home and Services cards and
  replaces every study screen with the council's message
  (`src/components/study/study-gate.tsx`). There's no server part to block,
  so the app is what enforces this one.

`android/` and `ios/` are generated by Expo prebuild. Don't edit them by hand:
change `app.json` (or a config plugin), then regenerate and commit the result:

```bash
npm run prebuild
```

## Builds

GitHub Actions builds the app on every push to `main`:

| Workflow | Runs when these change | Produces |
| --- | --- | --- |
| `android.yml` | `android/`, `src/`, `assets/`, `app.json`, `package*.json` | Release APK |
| `ios.yml` | `ios/`, `src/`, `assets/`, `app.json`, `package*.json` | Unsigned IPA |

Both can also be started by hand from the Actions tab. Each build on `main` is
published to the rolling [`app-latest` release](../../releases/tag/app-latest),
which keeps the same public download links (the CICS main page uses them):

- Android: `releases/download/app-latest/cics-membership.apk`
- iPhone: `releases/download/app-latest/cics-membership-unsigned.ipa`
- Update manifests the app reads: `latest-android.json`, `latest-ios.json`

Every run's files are also under its **Artifacts** section for 30 days.

Set the repository variable **`API_URL`** (Settings → Secrets and variables →
Actions → Variables) to the admin platform's URL. It is baked into the app at
build time.

### Installing

- **Android:** open the APK on the phone and allow installs from that source.
  The APK is signed with the default debug key, which is fine for sideloading
  but not for the Play Store. Keep that key (`android/app/debug.keystore`):
  in-app updates only install over a build signed with the same key.
- **iOS:** the IPA is unsigned because the council has no Apple Developer
  account. Install it with [AltStore](https://altstore.io) or
  [Sideloadly](https://sideloadly.io), which sign it with a free Apple ID (the
  app then needs re-signing every 7 days). For TestFlight or the App Store, add
  an Apple Developer account and signing certificates to the workflow.
