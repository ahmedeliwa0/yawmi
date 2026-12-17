package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * The one thing the shell needs from the OS beyond notifications: whether Android is allowed to
 * freeze the app. Honor's battery manager is aggressive, and a frozen app cannot reschedule, so the
 * app offers a button that opens the system dialog for it.
 */
@CapacitorPlugin(name = "YawmiShell")
public class YawmiShellPlugin extends Plugin {

    /** { exempt: true } when the app is already off the battery-optimization list. */
    @PluginMethod
    public void batteryStatus(PluginCall call) {
        JSObject out = new JSObject();
        out.put("exempt", isExempt());
        call.resolve(out);
    }

    /**
     * Opens the system dialog that takes the app off the battery-optimization list. Some builds
     * refuse the direct request, so it falls back to the full list of apps.
     */
    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        Context context = getContext();
        String pkg = context.getPackageName();
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !isExempt()) {
                Intent direct = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:" + pkg));
                direct.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(direct);
                call.resolve();
                return;
            }
            Intent list = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            list.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(list);
            call.resolve();
        } catch (Exception e) {
            try {
                Intent details = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + pkg));
                details.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(details);
                call.resolve();
            } catch (Exception ignored) {
                call.reject("could not open battery settings");
            }
        }
    }

    /**
     * Opens Study in its own Android task (its own card in Recents) instead of navigating
     * Yawmi's WebView to the Study page. { url } is the Study page to show.
     */
    @PluginMethod
    public void openStudy(PluginCall call) {
        String url = call.getString("url", "https://ahmedeliwa0.github.io/Study-preview/");
        try {
            Context context = getContext();
            Intent i = new Intent(context, StudyActivity.class);
            i.putExtra(StudyActivity.EXTRA_URL, url);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("could not open study: " + e.getMessage());
        }
    }

    /**
     * The installed build, read from the package itself (not from the web layer), so the number
     * shown in the menu is always the APK that is actually on the phone.
     */
    @PluginMethod
    public void appInfo(PluginCall call) {
        try {
            Context context = getContext();
            PackageManager pm = context.getPackageManager();
            PackageInfo info = pm.getPackageInfo(context.getPackageName(), 0);
            JSObject out = new JSObject();
            out.put("versionName", info.versionName == null ? "" : info.versionName);
            out.put("versionCode", Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                    ? info.getLongVersionCode() : (long) info.versionCode);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("could not read the app version");
        }
    }

    private boolean isExempt() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        return pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
    }
}
