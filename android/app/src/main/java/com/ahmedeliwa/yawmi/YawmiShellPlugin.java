package com.ahmedeliwa.yawmi;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import android.view.WindowManager;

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
    /**
     * بيفتح تاب مذاكرة في نافذة جوه يومي. يومي بيفضل شغال في الخلفية، والرجوع بيقفل النافذة
     * بس ويرجع له — بدل ما الصفحة تتنقّل في نفس الـWebView ويضيع تاريخ يومي.
     */
    @PluginMethod
    public void openStudy(PluginCall call) {
        try {
            Intent i = new Intent(getContext(), StudyActivity.class);
            String url = call.getString("url");
            if (url != null && !url.isEmpty()) i.putExtra(StudyActivity.EXTRA_URL, url);
            /* its own taskAffinity + NEW_TASK = its own card in Recents beside Yawmi */
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            JSObject out = new JSObject();
            out.put("opened", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("open_failed: " + e.getMessage());
        }
    }

    /** يفتح تاب مذاكرة جوه نافذة الإدارة نفسها (مش Activity منفصلة). */
    @PluginMethod
    public void openStudyTab(PluginCall call) {
        try {
            Activity a = getActivity();
            if (a instanceof MainActivity) {
                ((MainActivity) a).showStudyTab(call.getString("apiKey"));
                JSObject out = new JSObject();
                out.put("opened", true);
                call.resolve(out);
            } else {
                call.reject("no_activity");
            }
        } catch (Exception e) {
            call.reject("open_failed: " + e.getMessage());
        }
    }

    /** يقفل تاب مذاكرة ويرجع لواجهة الإدارة. */
    @PluginMethod
    public void closeStudyTab(PluginCall call) {
        try {
            Activity a = getActivity();
            if (a instanceof MainActivity) ((MainActivity) a).hideStudyTab();
            JSObject out = new JSObject();
            out.put("closed", true);
            call.resolve(out);
        } catch (Exception e) {
            call.reject("close_failed: " + e.getMessage());
        }
    }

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
     * منع الاسكرين شوت على تاب العادات بس.
     *
     * الصفحة بتقول «التاب اتفتح» فبيتحط FLAG_SECURE على نافذة التطبيق، وبتقول «خرجت منه»
     * فبيتشال تاني. المنع على مستوى النافذة، مش على مستوى الصفحة، فبيفضل شغال مهما كان
     * اللي معروض جوه التاب — بس بيختفي أول ما يخرج، فباقي التطبيق بيتصوّر عادي.
     *
     * وهو شغال كمان بيمنع تسجيل الشاشة، وبيخلي صورة التطبيق في «التطبيقات الأخيرة» سودة.
     */
    @PluginMethod
    public void setSecure(final PluginCall call) {
        final boolean on = Boolean.TRUE.equals(call.getBoolean("on", Boolean.FALSE));
        final Activity act = getActivity();
        if (act == null) {
            call.reject("no_activity");
            return;
        }
        act.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    if (on) {
                        act.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    } else {
                        act.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    }
                    JSObject out = new JSObject();
                    out.put("secure", on);
                    call.resolve(out);
                } catch (Exception e) {
                    call.reject("secure_failed: " + e.getMessage());
                }
            }
        });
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
