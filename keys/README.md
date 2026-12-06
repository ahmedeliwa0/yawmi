# Signing key

`yawmi-release.jks` signs the Android builds: alias `yawmi`, store and key password `yawmi2026`, RSA 2048, valid 10,000 days.

It is committed on purpose. Sideloaded updates are only accepted by Android if they carry the same signature as the installed app, so every build has to be signed with the same key, including the ones GitHub Actions builds. Keep it: lose it and the next APK can only be installed after uninstalling the app.

This is a sideload key for a personal app, not a Play Store upload key. If يومي ever goes to Play, generate a separate upload key and keep it out of the repo.
