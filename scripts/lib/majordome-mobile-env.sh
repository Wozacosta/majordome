# Sourced by the phone build and update scripts. Sets the environment one platform's app is made
# with. The app's native fingerprint depends on it, so a build and the updates sent to it later
# must be made with the same one.
#
#   majordome_mobile_env ios|android     exports that platform's environment
#   majordome_mobile_install             makes the installed packages match the lockfile
#   majordome_fingerprint ios|android    prints the native fingerprint of this checkout
#   majordome_shipped_fingerprint_file ios|android   where the last build's fingerprint is kept
#   majordome_shipped_runtime_file ios|android       the runtime versions updates go to, one a line
#   majordome_record_shipped ios|android <fingerprint>   writes both after a build

majordome_mobile_env() {
  export PATH="$HOME/.local/share/vite-plus/bin:$PATH"
  export APP_VARIANT=production EXPO_NO_GIT_STATUS=1 CI=1
  local root config
  root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
  case "$1" in
    ios)
      config="${MAJORDOME_TESTFLIGHT_ENV:-$HOME/.majordome/testflight.env}"
      [ -f "$config" ] || { echo "Missing $config. See docs/operations/majordome-testflight.md." >&2; return 1; }
      . "$config"
      : "${ASC_KEY_ID:?}" "${ASC_ISSUER_ID:?}" "${ASC_KEY_PATH:?}" "${ASC_APP_ID:?}" "${CLERK_PUBLISHABLE_KEY:?}"
      : "${DIST_KEYCHAIN:?}" "${DIST_KEYCHAIN_PASSWORD_ITEM:?}"
      ;;
    android)
      config="${MAJORDOME_ANDROID_ENV:-$HOME/.majordome/android.env}"
      [ -f "$config" ] || { echo "Missing $config. See docs/operations/majordome-android.md." >&2; return 1; }
      . "$config"
      : "${ANDROID_KEYSTORE:?}" "${ANDROID_KEYSTORE_PASSWORD:?}" "${ANDROID_KEY_ALIAS:?}" "${CLERK_PUBLISHABLE_KEY:?}"
      export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
      export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
      local tag
      tag="${MAJORDOME_RELEASE_TAG:-$(git -C "$root" describe --tags --abbrev=0 --match 'v*')}"
      export T3CODE_MOBILE_VERSION="${tag#v}"
      export MAJORDOME_ANDROID_VERSION_CODE="$(git -C "$root" rev-list --count HEAD)"
      export MAJORDOME_ANDROID_KEYSTORE="$ANDROID_KEYSTORE"
      export MAJORDOME_ANDROID_KEYSTORE_PASSWORD="$ANDROID_KEYSTORE_PASSWORD"
      export MAJORDOME_ANDROID_KEY_ALIAS="$ANDROID_KEY_ALIAS"
      if [ -n "${ANDROID_GOOGLE_SERVICES_FILE:-}" ]; then
        [ -f "$ANDROID_GOOGLE_SERVICES_FILE" ] ||
          { echo "ANDROID_GOOGLE_SERVICES_FILE names no file: $ANDROID_GOOGLE_SERVICES_FILE" >&2; return 1; }
        export T3CODE_ANDROID_GOOGLE_SERVICES_FILE="$ANDROID_GOOGLE_SERVICES_FILE"
      else
        echo "No ANDROID_GOOGLE_SERVICES_FILE in $config: this build gets no notifications." >&2
      fi
      ;;
    *) echo "majordome_mobile_env: ios or android" >&2; return 1 ;;
  esac
  export T3CODE_CLERK_PUBLISHABLE_KEY="$CLERK_PUBLISHABLE_KEY"
}

# The fingerprint reads the installed packages, not the lockfile. A checkout that has not been
# installed since a native patch changed gives the fingerprint from before it, and a build made
# there splits off from every other build: updates then reach one or the other, never both.
majordome_mobile_install() {
  local root
  root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
  (cd "$root" && PATH="$HOME/.local/share/vite-plus/bin:$PATH" vp install --frozen-lockfile >/dev/null 2>&1) ||
    { echo "The packages do not install from the lockfile: run vp install and look." >&2; return 1; }
}

majordome_fingerprint() {
  local root
  root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
  # Taken without the runtime version a build or an update names, which would change it.
  (cd "$root/apps/mobile" && env -u MAJORDOME_RUNTIME_VERSION \
    vp exec expo-updates fingerprint:generate --platform "$1" 2>/dev/null) |
    node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{const h=JSON.parse(s).hash;if(!h)process.exit(1);console.log(h)})'
}

majordome_shipped_fingerprint_file() {
  echo "${MAJORDOME_OTA_STATE:-$HOME/.majordome/ota}/$1.fingerprint"
}

# The runtime versions updates are sent to, one a line: the one inside the last build, and those
# of earlier builds with the same native side that phones still run (the App Store keeps
# serving a build after a newer one is in TestFlight).
majordome_shipped_runtime_file() {
  echo "${MAJORDOME_OTA_STATE:-$HOME/.majordome/ota}/$1.runtime"
}

# Call once a build is out: what it was made from, and the runtime version inside it. A build
# with the native side of the one before joins it; one with another native side replaces it.
majordome_record_shipped() {
  local fingerprint runtime
  fingerprint="$(majordome_shipped_fingerprint_file "$1")"
  runtime="$(majordome_shipped_runtime_file "$1")"
  mkdir -p "$(dirname "$fingerprint")"
  if [ "$(cat "$fingerprint" 2>/dev/null)" = "$2" ]; then
    grep -qxF "$2" "$runtime" 2>/dev/null || echo "$2" >>"$runtime"
  else
    echo "$2" >"$runtime"
  fi
  echo "$2" >"$fingerprint"
}
