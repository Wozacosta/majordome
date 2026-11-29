# Majordome on Android

`scripts/majordome-android-apk.sh` builds the Android app from this checkout, signed with
Majordome's key. It runs on the owner's Mac, not in CI: the key is kept there.

```sh
vp run mobile:apk                       # builds release/Majordome.apk, installed from GitHub
vp run mobile:apk --release v1.2.3      # also attaches it to that GitHub Release
vp run mobile:aab                       # builds release/Majordome.aab, uploaded to Google Play
```

The version shown is the newest release tag. The number Android compares is the commit count, so
a later build always installs over an earlier one. Play refuses a bundle whose number it already
has: build from a later commit than the last upload.

## The Google Play build

Play takes the bundle, not the APK. In Play Console, open the app, then Test and release, a
track (the closed test first), Create new release, and drop `release/Majordome.aab` there. The
first upload asks about Play App Signing: choose to use the app's existing key, export it with
Play's `pepk` tool from `release.jks`, and upload what it makes. With a key Play makes itself, a
phone that has the GitHub APK must remove it before installing from Play.

The bundle differs from the APK in one setting: its update channel is `play`, not
`production`. The app reads it from the binary (`PLAY_BUILD` in
`apps/mobile/src/majordome/hostedSignup.ts`), and since the channel is native, an over-the-air
update cannot change it. Play's Payments policy wants a subscription used in the app paid through
Play Billing and forbids pointing to another way to pay, so the Play build sells the server with
Play Billing only, the way the iPhone app sells it with Apple: the same screen, Restore purchases,
and Manage subscription opening Google Play's subscriptions page. The broker takes these
purchases once its Google Play secret is set (`infra/broker/README.md`, "Google Play, once");
until then the Play build shows no offer, and an account that has a server still connects to it.

Play Billing is Google's own library in a small module,
`apps/mobile/modules/majordome-play-billing`, which answers to the same calls as the iPhone's
StoreKit module. It is in every Android build, the APK too, but only the Play build uses it.
Google refuses builds on a library more than about two years old: bump its version in that
module's `build.gradle` when Play Console warns.

`vp run mobile:ship` sends an over-the-air update to the `play` channel as well, while the Play
build's native side still matches the checkout. When it does not, it says to build and upload a
new bundle.

## What it needs on the Mac

Android Studio, for its JDK and the SDK (`~/Library/Android/sdk`), and
`~/.majordome/android.env`, which is never committed:

```sh
ANDROID_KEYSTORE="$HOME/.majordome/android/release.jks"
ANDROID_KEYSTORE_PASSWORD=...
ANDROID_KEY_ALIAS=majordome
CLERK_PUBLISHABLE_KEY=...   # the account service's public key
ANDROID_GOOGLE_SERVICES_FILE="$HOME/.majordome/android/google-services.json"   # optional
```

`ANDROID_GOOGLE_SERVICES_FILE` is the Firebase project's file, which notifications need
([Notifications for the phone apps](./majordome-push.md)). Without the line the app builds as
before and its Notifications page says it can't get any.

**The keystore is the app's identity.** Android refuses an update signed with another key, so
losing `release.jks` or its password means everyone reinstalls and pairs again. Keep a copy of
both somewhere that is not this Mac.

## The voice

Replies read aloud and talking with the assistant use sherpa-onnx's own Android build. Gradle
fetches it before each build and checks its SHA-256
(`apps/mobile/modules/majordome-speech/scripts/fetch-android.sh`, 52 MB, kept in
`~/.cache/majordome/sherpa-onnx/`), so the first build needs the network. Only the two ABIs the
APK ships are kept; an x86 emulator has no voice and the app hides it there.

## What Android does not have yet

- Opening a `majord.link` address in the app. It needs the broker to serve
  `/.well-known/assetlinks.json` with the release key's SHA-256, and an intent filter in
  `apps/mobile/majordome/identity.ts`.
- A public store listing. Play needs a closed test of 12 testers for 14 days first.

## Buying a server

Google's billing only runs in an app installed from the Play Store, so the APK sells
the server on Majordome's own page: it asks the broker for the account's Stripe checkout
(`/v1/billing/checkout`, `startedOn: "phone"`), opens it in a browser tab, and when the person
comes back asks the broker whether the payment is in before making the server
(`buyOnWeb` in `apps/mobile/src/majordome/hostedSignup.ts`). Google Pay shows on that page when
it is on in the Stripe account and the phone has a card. The Play build uses Play Billing instead
(above).

## Looking at a change

`vp run mobile:install android <serial>` builds and installs the development app
(`io.github.wozacosta.majordome.dev`). An emulator reaches Metro and a server on this Mac at
`10.0.2.2`. Give the emulator 4 GB of memory; with 2 GB it freezes while the app loads.
