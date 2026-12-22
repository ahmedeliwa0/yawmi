package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Receives the prayer list from the web app (native.js) and stores it for the widget.
 * Called as Capacitor.Plugins.YawmiWidget.setUpcoming({ entries: [...] }).
 */
@CapacitorPlugin(name = "YawmiWidget")
public class YawmiWidgetPlugin extends Plugin {

    @PluginMethod
    public void setUpcoming(PluginCall call) {
        JSArray entries = call.getArray("entries");
        if (entries == null) {
            call.reject("entries is required");
            return;
        }
        Context context = getContext();
        SharedPreferences sp = context.getSharedPreferences(YawmiWidgetProvider.PREFS, Context.MODE_PRIVATE);
        sp.edit().putString(YawmiWidgetProvider.KEY, entries.toString()).apply();
        YawmiWidgetProvider.refreshAll(context);
        call.resolve();
    }

    /**
     * One snapshot for the four home-screen widgets: rides, tasks, appointments and the week.
     * The app pushes it whenever its data changes, so the cards read from the last thing the
     * app knew and keep working with the app closed.
     */
    @PluginMethod
    public void setSnapshot(PluginCall call) {
        String snap = call.getString("snap");
        if (snap == null) {
            call.reject("snap is required");
            return;
        }
        Context context = getContext();
        WidgetStore.save(context, snap);
        RideWidgetProvider.refresh(context);
        TasksWidgetProvider.refresh(context);
        CalWidgetProvider.refresh(context);
        WeekWidgetProvider.refresh(context);
        call.resolve();
    }
}
