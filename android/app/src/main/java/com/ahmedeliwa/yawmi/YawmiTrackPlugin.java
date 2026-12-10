package com.ahmedeliwa.yawmi;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Trip tracking for the web layer: start it, read the running total, stop it, and — the part that
 * matters when a ride measures nothing — say what the phone actually did.
 *
 * All of the measuring happens in {@link TripService}, so it keeps going with the screen off.
 */
@CapacitorPlugin(
        name = "YawmiTrack",
        permissions = {
                @Permission(
                        strings = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},
                        alias = "location"
                ),
                @Permission(
                        strings = {Manifest.permission.ACCESS_BACKGROUND_LOCATION},
                        alias = "background"
                )
        }
)
public class YawmiTrackPlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        if (!hasLocation()) {
            requestPermissionForAlias("location", call, "startWithPermission");
            return;
        }
        doStart(call);
    }

    @PermissionCallback
    private void startWithPermission(PluginCall call) {
        if (!hasLocation()) {
            call.reject("permission denied");
            return;
        }
        doStart(call);
    }

    private boolean hasLocation() {
        Context c = getContext();
        return c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
                || c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    private void doStart(PluginCall call) {
        Context c = getContext();
        Intent i = new Intent(c, TripService.class);
        i.putExtra("reset", call.getBoolean("reset", Boolean.TRUE));
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(i);
            else c.startService(i);
            call.resolve(stats(c));
        } catch (Exception e) {
            call.reject("could not start tracking: " + e.getMessage());
        }
    }

    @PluginMethod
    public void stats(PluginCall call) {
        call.resolve(stats(getContext()));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Context c = getContext();
        try {
            c.stopService(new Intent(c, TripService.class));
        } catch (Exception ignored) {
        }
        TripService.markStopped(c);
        call.resolve(stats(c));
    }

    @PluginMethod
    public void reset(PluginCall call) {
        TripService.reset(getContext());
        call.resolve();
    }

    /**
     * Everything the ride page needs to explain itself: the permission level, whether the
     * providers are on, how many fixes arrived, how many were thrown away, and whether the
     * subscription had to be retried.
     */
    @PluginMethod
    public void status(PluginCall call) {
        Context c = getContext();
        JSObject o = stats(c);
        o.put("fine", c.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED);
        o.put("coarse", c.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED);
        o.put("bg", Build.VERSION.SDK_INT < Build.VERSION_CODES.Q
                || c.checkSelfPermission(Manifest.permission.ACCESS_BACKGROUND_LOCATION) == PackageManager.PERMISSION_GRANTED);
        LocationManager lm = (LocationManager) c.getSystemService(Context.LOCATION_SERVICE);
        boolean gps = false, net = false;
        try {
            gps = lm != null && lm.isProviderEnabled(LocationManager.GPS_PROVIDER);
        } catch (Exception ignored) {
        }
        try {
            net = lm != null && lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
        } catch (Exception ignored) {
        }
        o.put("gpsOn", gps);
        o.put("netOn", net);
        PowerManager pm = (PowerManager) c.getSystemService(Context.POWER_SERVICE);
        o.put("batteryOk", pm != null && pm.isIgnoringBatteryOptimizations(c.getPackageName()));
        call.resolve(o);
    }

    /** The ride page's one-tap fix: ask for "allow all the time" so a locked screen keeps measuring. */
    @PluginMethod
    public void askBackground(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.resolve(stats(getContext()));
            return;
        }
        requestPermissionForAlias("background", call, "afterBackground");
    }

    @PermissionCallback
    private void afterBackground(PluginCall call) {
        call.resolve(stats(getContext()));
    }

    @PluginMethod
    public void openLocationSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    private JSObject stats(Context c) {
        SharedPreferences sp = TripService.prefs(c);
        boolean running = sp.getBoolean("running", false);
        long start = sp.getLong("start", 0L);
        long end = sp.getLong("end", 0L);
        if (end == 0L) end = System.currentTimeMillis();
        JSObject o = new JSObject();
        o.put("running", running);
        o.put("distM", (double) sp.getFloat("dist", 0f));
        o.put("points", sp.getInt("points", 0));
        if (sp.getFloat("accuracy", 0f) > 0) o.put("accuracy", (double) sp.getFloat("accuracy", 0f));
        o.put("lastFixAt", sp.getLong("lastFixAt", 0L));
        o.put("startedAt", start);
        o.put("elapsedMs", start > 0 ? Math.max(0L, end - start) : 0L);
        o.put("fixes", sp.getInt("fixes", 0));
        o.put("rej", sp.getInt("rej", 0));
        o.put("skip", sp.getInt("skip", 0));
        o.put("best", sp.getFloat("best", 0f));
        o.put("subs", sp.getInt("subs", 0));
        o.put("retries", sp.getInt("retries", 0));
        o.put("prov", sp.getString("prov", ""));
        o.put("provErr", sp.getString("provErr", ""));
        o.put("path", sp.getString("path", ""));
        return o;
    }
}
