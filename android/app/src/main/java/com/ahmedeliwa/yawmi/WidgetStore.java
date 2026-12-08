package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONObject;

/** The one snapshot the web app pushes for the home-screen widgets. */
final class WidgetStore {

    static final String PREFS = "yawmi_widget";
    static final String KEY = "snap";

    private WidgetStore() {
    }

    static JSONObject snap(Context c) {
        try {
            SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            return new JSONObject(sp.getString(KEY, "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static void save(Context c, String json) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit().putString(KEY, json == null ? "{}" : json).apply();
    }
}
