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

# This path ships what he actually runs, and that build has always been targetSdk 35.
# The Play bundle overrides to 36 on its own; if this APK ever starts coming out at 36
# it is a mistake, so check the merged manifest instead of trusting variables.gradle.
MERGED="$(find android/app/build/intermediates -name AndroidManifest.xml -path '*release*' 2>/dev/null | head -1)"
if [ -n "$MERGED" ]; then
  grep -q 'targetSdkVersion="35"' "$MERGED" || { echo "APK targetSdk is not 35 ($MERGED)" >&2; exit 1; }
  VC="$(grep -o 'versionCode="[0-9]*"' "$MERGED" | head -1)"
  echo "targetSdk 35 confirmed: $MERGED ($VC)"
else
  echo "warning: merged manifest not found under build/intermediates; targetSdk unverified" >&2
fi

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

"$BT/apksigner" verify --verbose --print-certs "$OUT/yawmi.apk" | tee "$OUT/verify.txt"

# --- gates: the phone must accept this file ---------------------------------
echo "== zip integrity"
unzip -t "$OUT/yawmi.apk" > /dev/null
DUPS="$(zipinfo -1 "$OUT/yawmi.apk" | sort | uniq -d)"
[ -z "$DUPS" ] || { echo "duplicate zip entries: $DUPS" >&2; exit 1; }

echo "== manifest readback"
BADGING=""
if [ -x "$BT/aapt2" ]; then BADGING="$("$BT/aapt2" dump badging "$OUT/yawmi.apk")"; fi
if [ -z "$BADGING" ] && [ -x "$BT/aapt" ]; then BADGING="$("$BT/aapt" dump badging "$OUT/yawmi.apk")"; fi
[ -n "$BADGING" ] || { echo "no aapt/aapt2 could read the manifest" >&2; exit 1; }
echo "$BADGING" | head -6
# the package line is printed above for the record; the org name is masked in the log, so the
# gates compare the version numbers and the minSdk instead of the package string
echo "$BADGING" | grep -q "versionCode='56'" || { echo "wrong versionCode" >&2; exit 1; }
echo "$BADGING" | grep -q "versionName='0.1.125'" || { echo "wrong versionName" >&2; exit 1; }
# aapt2 prints minSdkVersion:'23', aapt prints sdkVersion:'23'
echo "$BADGING" | grep -Eq "(minSdkVersion|sdkVersion):'23'" || { echo "unexpected minSdk" >&2; exit 1; }

echo "== signature schemes"
grep -q "Verified using v1 scheme" "$OUT/verify.txt" || { echo "v1 signature missing" >&2; exit 1; }
grep -q "Verified using v2 scheme" "$OUT/verify.txt" || { echo "v2 signature missing" >&2; exit 1; }
grep -q "Verified using v3 scheme" "$OUT/verify.txt" || { echo "v3 signature missing" >&2; exit 1; }
grep -E "certificate SHA-256 digest" "$OUT/verify.txt" | head -1 || true

echo "APK OK: $OUT/yawmi.apk ($(stat -c%s "$OUT/yawmi.apk") bytes)"
