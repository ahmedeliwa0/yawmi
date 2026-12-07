# Rotating the signing key off the public repo

Status: **done, 2026-12-07.** Builds are signed with a key that is not in this repository. The old key (`keys/yawmi-release.jks`, password in `keys/README.md`) was public from the first commit, so it was burned; `keys/` is gone from the branch and the releases signed with it (v0.1.1 to v0.1.5) and their build artifacts are deleted. The old key still sits in git history, which is harmless now: nothing signed with it can be installed over a build signed with the new key.

## The new key

- RSA 4096, alias `yawmi`, valid 10,000 days, generated outside this repo.
- Certificate SHA-256: `80:33:F2:78:A2:73:A1:5F:CB:DF:1C:94:A8:AA:FE:F0:07:9C:43:A0:14:E8:66:E6:12:BA:EF:16:1C:70:71:A1`
- It lives only in the repo's Actions secrets: `YAWMI_KEYSTORE_B64` (base64 of the .jks), `YAWMI_KEYSTORE_PASS`, `YAWMI_KEY_ALIAS`. Keep a copy of the .jks and its password somewhere private and backed up: lose it and the next build can only be installed after uninstalling the app again.

## How the build gets it

`.github/workflows/android.yml` has a "Restore signing key" step that decodes `YAWMI_KEYSTORE_B64` into `$RUNNER_TEMP/yawmi-release.jks` with `umask 077`, and the "Build signed APK" step passes `YAWMI_KEYSTORE`, `YAWMI_KEYSTORE_PASS` and `YAWMI_KEY_ALIAS` as env. `scripts/build-apk.sh` refuses to run without them, so a missing secret fails the build instead of falling back to something else.

Note: because `YAWMI_KEY_ALIAS` is the secret value `yawmi`, GitHub masks that word in build logs (paths show as `dist/***.apk`). That is cosmetic.

## Installing a new-key build

Android refuses an update whose signature does not match the installed app, so a key change costs one uninstall:

1. Open the installed app while online and leave it until sync finishes (the status dot shows متزامن, not جاري الاتصال).
2. Uninstall, install the new APK, sign in again with the same email and password.
3. Anything that only ever lived in `localStorage` and never reached Firestore is lost by the uninstall. That is the one real risk.

## If the key has to change again

Generate the key outside the repo, replace the three secrets, bump `versionCode`, and repeat the uninstall step above. Do not commit the keystore, and do not keep the password in a README.
