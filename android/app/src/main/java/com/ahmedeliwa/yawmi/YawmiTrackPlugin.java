package com.ahmedeliwa.yawmi;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Trip tracking for the web layer: start it, read the running total, stop it.
 * All of the measuring happens in {@link TripService}, so it keeps going with the screen off.
 */
@CapacitorPlugin(
        name = "YawmiTrack",
        permissions = @Permission(
                strings = {Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION},
                alias = "location"
        )
)
public class YawmiTrackPlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            requestPermissionForAlias("location", call, "startWithPermission");
            return;
        }
        doStart(call);
    }

    @PermissionCallback
    private void startWithPermission(PluginCall call) {
        if (getPermissionState("location") != PermissionState.GRANTED) {
            call.reject("permission denied");
            return;
        }
        doStart(call);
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
        return o;
    }
}
