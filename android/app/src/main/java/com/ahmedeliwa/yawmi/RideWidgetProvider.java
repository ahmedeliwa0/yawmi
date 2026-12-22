package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.util.Locale;

/**
 * رحلات: today's kilometres, the last ride, the week and the month, and ابدأ الرحلة.
 * While a ride is running the card reads the numbers straight from TripService, so it keeps
 * counting with the app closed and the screen off.
 */
public class RideWidgetProvider extends WidgetBase {

    @Override
    protected int layout() {
        return R.layout.widget_ride;
    }

    static void refresh(Context c) {
        refresh(c, new RideWidgetProvider());
    }

    @Override
    protected String dest() {
        return "go:fun";
    }

    @Override
    protected void fill(Context c, RemoteViews v, int size, JSONObject snap) {
        bigSize(v, size);
        JSONObject r = snap.optJSONObject("ride");
        show(v, R.id.panel, size >= 2);
        show(v, R.id.totals, size >= 1);
        show(v, R.id.btn, size >= 2);

        SharedPreferences t = c.getSharedPreferences("yawmi_trip", Context.MODE_PRIVATE);
        boolean running = t.getBoolean("running", false);
        long start = t.getLong("start", 0L);
        if (running && start > 0) {
            float dist = t.getFloat("dist", 0f);
            long secs = Math.max(0L, (System.currentTimeMillis() - start) / 1000L);
            double km = dist / 1000.0;
            double spd = secs > 3 ? km / (secs / 3600.0) : 0;
            text(v, R.id.title, "رحلات · شغالة");
            text(v, R.id.big, km(km) + " كم");
            text(v, R.id.sub, hm(secs) + (secs > 3 ? " · " + km(spd) + " كم/س" : ""));
            text(v, R.id.lastHead, "الرحلة بدأت");
            text(v, R.id.lastLine, clock(start));
            text(v, R.id.lastWhen, "القياس شغال والشاشة مقفولة");
            text(v, R.id.btn, "الرحلة شغالة · افتح");
            v.setOnClickPendingIntent(R.id.btn, openApp(c, 7200, "startride"));
            if (r != null) text(v, R.id.totals, "النهاردة قبل كده " + nz(r.optString("today"), "—"));
            return;
        }

        if (r == null) {
            fillEmpty(c, v, size, "افتح يومي مرة واحدة");
            return;
        }
        text(v, R.id.title, "رحلات");
        text(v, R.id.big, nz(r.optString("today"), "0 كم"));
        text(v, R.id.sub, nz(r.optString("sub"), "مفيش ركوب النهاردة"));
        JSONObject last = r.optJSONObject("last");
        if (last == null) {
            text(v, R.id.lastHead, "آخر رحلة");
            text(v, R.id.lastLine, "لسه مفيش");
            text(v, R.id.lastWhen, "أول ما تركب هتظهر هنا");
        } else {
            text(v, R.id.lastHead, "آخر رحلة");
            text(v, R.id.lastLine, nz(last.optString("line"), "—"));
            text(v, R.id.lastWhen, nz(last.optString("when"), ""));
        }
        text(v, R.id.totals, "الأسبوع " + nz(r.optString("week"), "0 كم") + " · الشهر " + nz(r.optString("month"), "0 كم"));
        text(v, R.id.btn, "▶ ابدأ الرحلة");
        v.setOnClickPendingIntent(R.id.btn, openApp(c, 7200, "startride"));
    }

    static String km(double d) {
        return String.format(Locale.US, "%.1f", Math.round(d * 10) / 10.0);
    }

    static String hm(long secs) {
        long m = secs / 60;
        if (m < 60) return m + " دقيقة";
        return (m / 60) + " س " + (m % 60) + " د";
    }

    static String clock(long ms) {
        java.util.Calendar c = java.util.Calendar.getInstance();
        c.setTimeInMillis(ms);
        int h = c.get(java.util.Calendar.HOUR_OF_DAY), m = c.get(java.util.Calendar.MINUTE);
        int h12 = h % 12;
        if (h12 == 0) h12 = 12;
        return h12 + ":" + (m < 10 ? "0" + m : String.valueOf(m)) + (h < 12 ? " ص" : " م");
    }
}
