#!/usr/bin/env bash
# Gets this checkout's phone app onto phones the fastest way that works.
#
# Usage: vp run mobile:ship [--build | --dry-run]
#
# A change to the app's JavaScript alone goes over the air: phones download it the next time the
# app opens, in about a minute, with no build. A change to anything native (a module, a
# permission, an Expo upgrade) changes the app's native fingerprint, and then both apps are
# built, at the same time: the iPhone one goes to TestFlight and the Android one is installed on
# a plugged-in phone. --build forces the builds.
#
# Reads ~/.majordome/expo.env (EXPO_TOKEN, a token of the majordome-app organization at expo.dev)
# and what the two build scripts read.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
. "$ROOT/scripts/lib/majordome-mobile-env.sh"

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

if [ -n "$dry" ]; then
  [ -z "$changed" ] && echo "Would send over the air." || echo "Would build."
  exit 0
fi

if [ -z "$changed" ]; then
  EXPO_ENV="${MAJORDOME_EXPO_ENV:-$HOME/.majordome/expo.env}"
  [ -f "$EXPO_ENV" ] || { echo "Missing $EXPO_ENV with EXPO_TOKEN." >&2; exit 1; }
  set -a && . "$EXPO_ENV" && set +a
  message="$(git -C "$ROOT" log -1 --format=%s)"
  echo "Nothing native changed: sending the update over the air..."
  for platform in ios android; do
    runtime="$(cat "$(majordome_shipped_runtime_file "$platform")")"
    (majordome_mobile_env "$platform" && export MAJORDOME_RUNTIME_VERSION="$runtime" &&
      cd "$ROOT/apps/mobile" &&
      npx --yes eas-cli@latest update --channel production --platform "$platform" \
        --message "$message" --non-interactive) | tail -12
  done
  echo "Sent. Phones get it the next time Majordome is opened, and use it the time after."
  exit 0
fi

echo "Building both apps at once (about fifteen minutes)..."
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
