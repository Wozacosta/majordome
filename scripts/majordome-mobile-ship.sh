#!/usr/bin/env bash
# Gets this checkout's phone app onto phones the fastest way that works.
#
# Usage: vp run mobile:ship [--build | --dry-run]
#
# A change to the app's JavaScript alone goes over the air: phones download it the next time the
# app opens, in about a minute, with no build. A change to anything native (a module, a
# permission, an Expo upgrade) changes the app's native fingerprint, and then both apps are
# built, at the same time: the iPhone one goes to TestFlight and the Android one is installed on
# a plugged-in phone. --build forces the builds. Phones on the App Store's build then get no more
# updates until the new build is released there.
#
# The Google Play build (vp run mobile:aab) has its own channel. It gets the same update while its
# native side matches this checkout; otherwise it waits for a new bundle uploaded to Play.
#
# Reads ~/.majordome/expo.env (EXPO_TOKEN, a token of the majordome-app organization at expo.dev)
# and what the two build scripts read.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
. "$ROOT/scripts/lib/majordome-mobile-env.sh"
majordome_mobile_install

changed=""
[ "${1:-}" = "--build" ] && changed="asked"
dry=""
[ "${1:-}" = "--dry-run" ] && dry=1
if [ -z "$changed" ]; then
  for platform in ios android; do
    shipped="$(cat "$(majordome_shipped_fingerprint_file "$platform")" 2>/dev/null || true)"
    now="$(majordome_mobile_env "$platform" && majordome_fingerprint "$platform")"
    if [ "$shipped" != "$now" ]; then
      changed="$platform"
      echo "The $platform app's native side changed since its last build (or has none): ${shipped:-none} then ${now:-unreadable}."
    fi
  done
fi

# The file of the Play build's runtime versions. Empty when that build is behind this checkout,
# or was never built on this Mac.
play_runtime=""
play_shipped="$(cat "$(majordome_shipped_fingerprint_file android-play)" 2>/dev/null || true)"
if [ -n "$play_shipped" ]; then
  play_now="$(majordome_mobile_env android && MAJORDOME_UPDATE_CHANNEL=play majordome_fingerprint android)"
  if [ "$play_shipped" = "$play_now" ]; then
    play_runtime="$(majordome_shipped_runtime_file android-play)"
  else
    echo "The Play build's native side changed: build it with vp run mobile:aab and upload it to Play."
  fi
fi

if [ -n "$dry" ]; then
  [ -z "$changed" ] && echo "Would send over the air." || echo "Would build."
  [ -z "$changed" ] && [ -n "$play_runtime" ] && echo "Would send it to the Play build too."
  exit 0
fi

if [ -z "$changed" ]; then
  EXPO_ENV="${MAJORDOME_EXPO_ENV:-$HOME/.majordome/expo.env}"
  [ -f "$EXPO_ENV" ] || { echo "Missing $EXPO_ENV with EXPO_TOKEN." >&2; exit 1; }
  set -a && . "$EXPO_ENV" && set +a
  message="$(git -C "$ROOT" log -1 --format=%s)"
  echo "Nothing native changed: sending the update over the air..."
  send() {
    (majordome_mobile_env "$1" && export MAJORDOME_RUNTIME_VERSION="$2" &&
      cd "$ROOT/apps/mobile" &&
      npx --yes eas-cli@latest update --channel "$3" --platform "$1" \
        --message "$message" --non-interactive) | tail -12
  }
  # Every build with this native side gets it: $1 platform, $2 file of runtimes, $3 channel.
  send_each() {
    local runtime
    while read -r runtime; do
      # Without its own input the command would read the rest of the list.
      [ -z "$runtime" ] || send "$1" "$runtime" "$3" </dev/null
    done <"$2"
  }
  for platform in ios android; do
    send_each "$platform" "$(majordome_shipped_runtime_file "$platform")" production
  done
  [ -z "$play_runtime" ] || send_each android "$play_runtime" play
  echo "Sent. Phones get it the next time Majordome is opened, and use it the time after."
  exit 0
fi

echo "Building both apps at once (about fifteen minutes)..."
echo "Phones on the App Store's build get no updates from here on, until this one is released there."
bash "$ROOT/scripts/majordome-testflight.sh" >"${TMPDIR:-/tmp}/majordome-ship-ios.log" 2>&1 &
ios=$!
bash "$ROOT/scripts/majordome-android-apk.sh" >"${TMPDIR:-/tmp}/majordome-ship-android.log" 2>&1 &
android=$!
failed=0
wait "$ios" || failed=1
tail -2 "${TMPDIR:-/tmp}/majordome-ship-ios.log"
wait "$android" || failed=1
tail -2 "${TMPDIR:-/tmp}/majordome-ship-android.log"
[ "$failed" = 0 ] || { echo "A build failed; its log is in ${TMPDIR:-/tmp}/majordome-ship-*.log" >&2; exit 1; }

ADB="${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb"
phone="$("$ADB" devices | awk 'NR>1 && $2=="device" && $1 !~ /^emulator/ {print $1; exit}')"
if [ -n "$phone" ]; then
  "$ADB" -s "$phone" install -r "$ROOT/release/Majordome.apk" | tail -1
else
  echo "No Android phone plugged in: the app is at $ROOT/release/Majordome.apk."
fi
