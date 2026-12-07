#!/usr/bin/env bash
# Builds the signed APK: Gradle release build (minify off), zipalign, then apksigner
# with v1+v2+v3 so it installs on any Android from 6 up.
#
# Keystore comes from the environment:
#   YAWMI_KEYSTORE       path to the .jks
#   YAWMI_KEYSTORE_PASS  store password (also used for the key)
#   YAWMI_KEY_ALIAS      key alias
set -euo pipefail
cd "$(dirname "$0")/.."

: "${ANDROID_HOME:?ANDROID_HOME is not set}"
# The keystore is not in this repo any more. Fail loudly instead of falling back
# to a committed key: a build signed with anything but the real key is unusable.
: "${YAWMI_KEYSTORE:?YAWMI_KEYSTORE is not set (decode the YAWMI_KEYSTORE_B64 secret to a file and pass its path)}"
: "${YAWMI_KEYSTORE_PASS:?YAWMI_KEYSTORE_PASS is not set}"
: "${YAWMI_KEY_ALIAS:?YAWMI_KEY_ALIAS is not set}"
[ -f "$YAWMI_KEYSTORE" ] || { echo "keystore not found at $YAWMI_KEYSTORE" >&2; exit 1; }
BT="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)"
OUT="dist"
mkdir -p "$OUT"

node scripts/sync-web.mjs
npx cap sync android
# Capacitor drops two empty cordova stubs into the web assets; they are not needed
rm -f android/app/src/main/assets/public/cordova.js android/app/src/main/assets/public/cordova_plugins.js

(cd android && ./gradlew assembleRelease --no-daemon)

UNSIGNED=android/app/build/outputs/apk/release/app-release-unsigned.apk
"$BT/zipalign" -p -f 4 "$UNSIGNED" "$OUT/app-aligned.apk"
"$BT/apksigner" sign \
  --ks "$YAWMI_KEYSTORE" \
  --ks-pass "pass:$YAWMI_KEYSTORE_PASS" \
  --key-pass "pass:$YAWMI_KEYSTORE_PASS" \
  --ks-key-alias "$YAWMI_KEY_ALIAS" \
  --min-sdk-version 23 \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out "$OUT/yawmi.apk" "$OUT/app-aligned.apk"
rm -f "$OUT/app-aligned.apk"

"$BT/apksigner" verify --verbose --print-certs "$OUT/yawmi.apk"
echo "APK: $OUT/yawmi.apk ($(stat -c%s "$OUT/yawmi.apk") bytes)"
