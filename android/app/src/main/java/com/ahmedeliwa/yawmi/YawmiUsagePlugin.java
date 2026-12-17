package com.ahmedeliwa.yawmi;

import android.app.AppOpsManager;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Process;
import android.provider.Settings;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

/**
 * How long each app was on screen, for the tab inside الإعدادات.
 *
 * Android keeps this behind the "Usage access" special permission (PACKAGE_USAGE_STATS).
 * It is not a runtime permission: there is no dialog to accept and the app cannot grant
 * it to itself. The only way is for him to switch يومي on in Settings › Apps › Special
 * access › Usage access, so this plugin answers whether that switch is on and opens
 * exactly that screen for him. Nothing here reads anything without it.
 */
@CapacitorPlugin(name = "YawmiUsage")
public class YawmiUsagePlugin extends Plugin {

    /** the Settings switch for this app is on */
    private boolean granted() {
        try {
            AppOpsManager ops = (AppOpsManager) getContext().getSystemService(Context.APP_OPS_SERVICE);
            if (ops == null) return false;
            String op = AppOpsManager.OPSTR_GET_USAGE_STATS;
            int mode;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                mode = ops.unsafeCheckOpNoThrow(op, Process.myUid(), getContext().getPackageName());
            } else {
                mode = ops.checkOpNoThrow(op, Process.myUid(), getContext().getPackageName());
            }
            return mode == AppOpsManager.MODE_ALLOWED;
        } catch (Exception e) {
            return false;
        }
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("granted", granted());
        call.resolve(r);
    }

    /** the one screen that can turn it on: Settings › Usage access */
    @PluginMethod
    public void openSettings(PluginCall call) {
        boolean opened = false;
        try {
            Intent i = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            opened = true;
        } catch (Exception ignored) {
        }
        if (!opened) {
            // some builds hide that screen behind the app's own details page
            try {
                Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                i.setData(android.net.Uri.parse("package:" + getContext().getPackageName()));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                opened = true;
            } catch (Exception ignored) {
            }
        }
        JSObject r = new JSObject();
        r.put("opened", opened);
        call.resolve(r);
    }

    /**
     * Foreground time per app over the last `days` days (one day when not given), longest
     * first. Anything under a minute is left out: the question is where the hours went, not
     * which service blinked. يومي itself is left out too.
     *
     * This is the only place the usage log is read, and the answer goes straight back to the
     * page that asked for it: it is not written to storage, not logged, not cached and not
     * sent anywhere. He asked to see his history inside يومي, not to hand it over.
     */
    @PluginMethod
    public void stats(PluginCall call) {
        JSObject out = new JSObject();
        if (!granted()) {
            out.put("granted", false);
            out.put("apps", new JSArray());
            call.resolve(out);
            return;
        }
        Integer asked = call.getInt("days", 1);
        int days = asked == null ? 1 : asked.intValue();
        if (days < 1) days = 1;
        if (days > 30) days = 30;

        long end = System.currentTimeMillis();
        long begin = end - (long) days * 86400000L;

        List<UsageStats> list = new ArrayList<>();
        try {
            UsageStatsManager usm = (UsageStatsManager) getContext().getSystemService(Context.USAGE_STATS_SERVICE);
            if (usm != null) {
                Map<String, UsageStats> map = usm.queryAndAggregateUsageStats(begin, end);
                if (map != null) list.addAll(map.values());
            }
        } catch (Exception ignored) {
        }

        PackageManager pm = getContext().getPackageManager();
        String self = getContext().getPackageName();
        List<JSObject> rows = new ArrayList<>();
        for (UsageStats s : list) {
            if (s == null) continue;
            String pkg = s.getPackageName();
            if (pkg == null || pkg.equals(self)) continue;
            long ms = s.getTotalTimeInForeground();
            if (ms < 60000L) continue;
            String label = pkg;
            try {
                ApplicationInfo ai = pm.getApplicationInfo(pkg, 0);
                CharSequence cs = pm.getApplicationLabel(ai);
                if (cs != null && cs.length() > 0) label = cs.toString();
            } catch (Exception ignored) {
            }
            JSObject o = new JSObject();
            o.put("pkg", pkg);
            o.put("label", label);
            o.put("ms", ms);
            o.put("last", s.getLastTimeUsed());
            rows.add(o);
        }
        Collections.sort(rows, new Comparator<JSObject>() {
            @Override
            public int compare(JSObject a, JSObject b) {
                long x = a.optLong("ms", 0L), y = b.optLong("ms", 0L);
                return x == y ? 0 : (x < y ? 1 : -1);
            }
        });

        JSArray arr = new JSArray();
        for (int i = 0; i < rows.size() && i < 40; i++) arr.put(rows.get(i));

        out.put("granted", true);
        out.put("apps", arr);
        out.put("from", begin);
        out.put("to", end);
        out.put("days", days);
        call.resolve(out);
    }
}
