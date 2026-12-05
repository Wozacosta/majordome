#!/usr/bin/env bash
# Builds the Majordome Android app on this Mac, signed with Majordome's key.
#
# Usage: vp run mobile:apk [--release v1.2.3]    the APK people install from GitHub
#        vp run mobile:aab                        the bundle uploaded to Google Play
#   --release attaches the APK to that GitHub Release as Majordome.apk.
#   --play builds the Play bundle instead: its own update channel, "play", tells the app it was
#     installed from Play and may not sell a server on the web (apps/mobile/src/majordome/hostedSignup.ts).
#
# Reads ~/.majordome/android.env (see docs/operations/majordome-android.md):
#   ANDROID_KEYSTORE, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS   the signing key
#   CLERK_PUBLISHABLE_KEY                                            the account service's public key
#   ANDROID_GOOGLE_SERVICES_FILE (optional)                          the Firebase project's
#     google-services.json; without it the app builds and gets no notifications
set -euo pipefail

RELEASE=""
PLAY=""
case "${1:-}" in
  --release) RELEASE="${2:?--release needs a tag such as v1.2.3}" ;;
  --play) PLAY=1 ;;
esac

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
[ -n "$RELEASE" ] && export MAJORDOME_RELEASE_TAG="$RELEASE"
. "$ROOT/scripts/lib/majordome-mobile-env.sh"
majordome_mobile_env android
majordome_mobile_install
if [ -n "$PLAY" ]; then
  export MAJORDOME_UPDATE_CHANNEL=play
  TASK=bundleRelease OUTPUT=bundle/release/app-release.aab OUT="$ROOT/release/Majordome.aab"
  SHIPPED=android-play
else
  TASK=assembleRelease OUTPUT=apk/release/app-release.apk OUT="$ROOT/release/Majordome.apk"
  SHIPPED=android
fi

MOBILE="$ROOT/apps/mobile"
LOG="$(mktemp -d "${TMPDIR:-/tmp}/majordome-apk.XXXXXX")"
# What over-the-air updates must match to reach this build (scripts/majordome-mobile-ship.sh).
FINGERPRINT="$(majordome_fingerprint android)"
export MAJORDOME_RUNTIME_VERSION="$FINGERPRINT"

echo "Preparing the Android project..."
(cd "$MOBILE" && vp exec expo prebuild --clean --platform android >"$LOG/prebuild.log" 2>&1) ||
  { tail -20 "$LOG/prebuild.log" >&2; exit 1; }

echo "Building $T3CODE_MOBILE_VERSION ($MAJORDOME_ANDROID_VERSION_CODE), about ten minutes..."
(cd "$MOBILE/android" && ./gradlew "app:$TASK" \
  -PreactNativeArchitectures=arm64-v8a,armeabi-v7a >"$LOG/build.log" 2>&1) ||
  { grep -E '^e: |What went wrong' -A4 "$LOG/build.log" | tail -30 >&2; echo "Log: $LOG/build.log" >&2; exit 1; }

mkdir -p "$(dirname "$OUT")"
cp "$MOBILE/android/app/build/outputs/$OUTPUT" "$OUT"
majordome_record_shipped "$SHIPPED" "$FINGERPRINT"
echo "Built $OUT"

if [ -n "$RELEASE" ]; then
  gh release upload "$RELEASE" "$OUT" --clobber --repo Wozacosta/majordome
  echo "Attached to $RELEASE."
fi
