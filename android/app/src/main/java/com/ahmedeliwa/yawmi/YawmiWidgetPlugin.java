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
}
