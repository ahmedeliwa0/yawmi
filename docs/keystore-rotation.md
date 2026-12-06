# Rotating the signing key off the public repo

Status: **prepared, not applied.** The current builds are signed with `keys/yawmi-release.jks`, which is committed here together with its password. That is fine for a personal sideload app, but it means anyone can sign an APK that a phone treats as a legitimate update to يومي. This document is the whole job, so it takes about two minutes when it is time.

Do it only after a version signed with the current key is installed and confirmed working, because the swap costs one uninstall + reinstall.

## What he has to do (and why it costs a reinstall)

Android refuses to install an update whose signature does not match the installed app. A new key therefore means: uninstall يومي, install the new APK.

His data is safe if it is synced. The app is local-first and writes to Firestore while signed in, so:

1. Open يومي while online, on wifi, and leave it for a minute so pending writes flush.
2. Check the sync status on the main screen shows connected, not "جاري الاتصال".
3. Then uninstall, install the new APK, sign in again. `initStore()` pulls the days back from Firestore.

Anything that only ever lived in `localStorage` and never reached Firestore is lost by the uninstall. That is the one real risk and it is worth saying out loud to him.

## Steps

1. Generate the new key somewhere that is not this repo (his laptop, or a private folder):

   ```sh
   keytool -genkeypair -v -keystore yawmi-release.jks -alias yawmi \
     -keyalg RSA -keysize 4096 -validity 10000 \
     -storepass '<new password>' -keypass '<new password>' \
     -dname "CN=Ahmed Eliwa, O=yawmi, C=EG"
   ```

2. Store it as repo secrets (Settings -> Secrets and variables -> Actions, or `gh`):

   ```sh
   gh secret set YAWMI_KEYSTORE_B64 --repo ahmedeliwa0/yawmi < <(base64 -w0 yawmi-release.jks)
   gh secret set YAWMI_KEYSTORE_PASS --repo ahmedeliwa0/yawmi --body '<new password>'
   gh secret set YAWMI_KEY_ALIAS --repo ahmedeliwa0/yawmi --body yawmi
   ```

   The plain API needs a libsodium sealed box for the value, so `gh` (or the web UI) is the sane path.

3. Add this step to `.github/workflows/android.yml`, before "Build signed APK":

   ```yaml
         - name: Restore signing key
           env:
             KEYSTORE_B64: ${{ secrets.YAWMI_KEYSTORE_B64 }}
           run: |
             umask 077
             printf '%s' "$KEYSTORE_B64" | base64 -d > "$RUNNER_TEMP/yawmi-release.jks"
             echo "YAWMI_KEYSTORE=$RUNNER_TEMP/yawmi-release.jks" >> "$GITHUB_ENV"
             echo "YAWMI_KEYSTORE_PASS=${{ secrets.YAWMI_KEYSTORE_PASS }}" >> "$GITHUB_ENV"
             echo "YAWMI_KEY_ALIAS=${{ secrets.YAWMI_KEY_ALIAS }}" >> "$GITHUB_ENV"
   ```

4. In `scripts/build-apk.sh`, delete the three fallback defaults so a missing secret fails loudly instead of silently signing with a committed key:

   ```sh
   : "${YAWMI_KEYSTORE:?set YAWMI_KEYSTORE (the keystore is not in this repo)}"
   : "${YAWMI_KEYSTORE_PASS:?set YAWMI_KEYSTORE_PASS}"
   : "${YAWMI_KEY_ALIAS:?set YAWMI_KEY_ALIAS}"
   ```

5. Remove the key from the repo:

   ```sh
   git rm -r keys/
   ```

   Do not bother rewriting history. Once he reinstalls with the new key, the old one cannot sign anything his phone accepts, so the copy in git history is harmless. Rewriting a public repo's history to hide a key that has already been served is not worth the breakage.

6. Cut `v0.2.0-debug` from a build of the new key, and check `apksigner verify --print-certs` shows the new certificate digest before he downloads it. The old release asset can be deleted at the same time.

## Rollback

Nothing here touches the web app or the Cloudflare worker, so the PWA keeps working throughout. If the new key or the secret is wrong, the workflow fails at `Restore signing key` or at `apksigner`, before anything is uploaded.
