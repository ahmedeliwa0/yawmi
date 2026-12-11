#!/usr/bin/env bash
# Builds the signed Android App Bundle for Google Play.
#
# Play does not accept APKs for apps created after Aug 2021, so this is the store
# artifact. It is signed with the UPLOAD key; Play App Signing keeps the real app
# signing key on Google's side and re-signs for distribution. The APK path
# (scripts/build-apk.sh) stays as it is for side-loading.
#
# Upload key comes from the environment, never from this repo:
#   YAWMI_UPLOAD_KEYSTORE       path to the .jks
#   YAWMI_UPLOAD_KEYSTORE_PASS  store password (also used for the key)
#   YAWMI_UPLOAD_KEY_ALIAS      key alias
set -euo pipefail
cd "$(dirname "$0")/.."

: "${ANDROID_HOME:?ANDROID_HOME is not set}"
: "${YAWMI_UPLOAD_KEYSTORE:?YAWMI_UPLOAD_KEYSTORE is not set (decode the YAWMI_UPLOAD_KEYSTORE_B64 secret to a file and pass its path)}"
: "${YAWMI_UPLOAD_KEYSTORE_PASS:?YAWMI_UPLOAD_KEYSTORE_PASS is not set}"
: "${YAWMI_UPLOAD_KEY_ALIAS:?YAWMI_UPLOAD_KEY_ALIAS is not set}"
[ -f "$YAWMI_UPLOAD_KEYSTORE" ] || { echo "upload keystore not found at $YAWMI_UPLOAD_KEYSTORE" >&2; exit 1; }

OUT="dist"
mkdir -p "$OUT"

node scripts/sync-web.mjs
npx cap sync android
rm -f android/app/src/main/assets/public/cordova.js android/app/src/main/assets/public/cordova_plugins.js

(cd android && ./gradlew bundleRelease -PyawmiTargetSdk=36 --no-daemon)

# Play needs targetSdk 36 for new apps; the merged manifest is the proof that the
# -PyawmiTargetSdk=36 override actually took.
MERGED="$(find android/app/build/intermediates -name AndroidManifest.xml -path '*release*' 2>/dev/null | head -1)"
if [ -n "$MERGED" ]; then
  grep -q 'targetSdkVersion="36"' "$MERGED" || { echo "AAB targetSdk is not 36 ($MERGED)" >&2; exit 1; }
  echo "targetSdk 36 confirmed: $MERGED"
else
  echo "warning: merged manifest not found under build/intermediates; targetSdk unverified" >&2
fi

AAB=android/app/build/outputs/bundle/release/app-release.aab
[ -f "$AAB" ] || { echo "gradle did not produce $AAB" >&2; exit 1; }
cp "$AAB" "$OUT/yawmi.aab"

jarsigner \
  -keystore "$YAWMI_UPLOAD_KEYSTORE" \
  -storepass "$YAWMI_UPLOAD_KEYSTORE_PASS" \
  -keypass "$YAWMI_UPLOAD_KEYSTORE_PASS" \
  -sigalg SHA256withRSA -digestalg SHA-256 \
  "$OUT/yawmi.aab" "$YAWMI_UPLOAD_KEY_ALIAS"

jarsigner -verify "$OUT/yawmi.aab" | grep -q "jar verified" || { echo "AAB signature did not verify" >&2; exit 1; }
echo "AAB: $OUT/yawmi.aab ($(stat -c%s "$OUT/yawmi.aab") bytes)"
sha256sum "$OUT/yawmi.aab"
