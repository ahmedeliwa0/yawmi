package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.content.Intent;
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

    private boolean isExempt() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        PowerManager pm = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
        return pm != null && pm.isIgnoringBatteryOptimizations(getContext().getPackageName());
    }
}
