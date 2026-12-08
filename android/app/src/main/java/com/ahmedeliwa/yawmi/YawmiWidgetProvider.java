package com.ahmedeliwa.yawmi;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

/**
 * Home-screen widget: the next prayer, taken from the prayer list the web app hands us.
 *
 * The app pushes 30 days of {d: "2026-12-06", n: "الفجر", t: "05:05"} entries; the widget picks
 * whichever comes next, so it keeps working with the app closed and the phone offline. A single
 * exact alarm is re-armed for the next prayer boundary so the card flips on time instead of waiting
 * for the 30-minute update period.
 */
public class YawmiWidgetProvider extends AppWidgetProvider {

    static final String PREFS = "yawmi_widget";
    static final String KEY = "upcoming";
    static final String TICK = "com.ahmedeliwa.yawmi.WIDGET_TICK";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        RemoteViews views = buildViews(context);
        for (int id : ids) manager.updateAppWidget(id, views);
        scheduleNextRefresh(context);
    }

    @Override
    public void onEnabled(Context context) {
        refreshAll(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (TICK.equals(intent.getAction())) refreshAll(context);
    }

    /** Repaint every placed widget and re-arm the alarm for the next boundary. */
    static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, YawmiWidgetProvider.class));
        if (ids.length > 0) {
            RemoteViews views = buildViews(context);
            for (int id : ids) manager.updateAppWidget(id, views);
        }
        scheduleNextRefresh(context);
    }

    static class Next {
        String name;
        Date at;
    }

    /** The next prayer that has not passed yet, or null when we have no usable list. */
    static Next next(Context context) {
        SharedPreferences sp = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String raw = sp.getString(KEY, null);
        if (raw == null) return null;
        try {
            JSONArray arr = new JSONArray(raw);
            SimpleDateFormat fmt = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US);
            long now = System.currentTimeMillis();
            Next best = null;
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                String d = o.optString("d", "");
                String t = o.optString("t", "");
                String n = o.optString("n", "");
                if (d.isEmpty() || t.isEmpty() || n.isEmpty()) continue;
                Date at;
                try {
                    at = fmt.parse(d + " " + t);
                } catch (Exception e) {
                    continue;
                }
                if (at == null || at.getTime() <= now) continue;
                if (best == null || at.before(best.at)) {
                    best = new Next();
                    best.name = n;
                    best.at = at;
                }
            }
            return best;
        } catch (Exception e) {
            return null;
        }
    }

    static String clock(Date at) {
        Calendar c = Calendar.getInstance();
        c.setTime(at);
        int h = c.get(Calendar.HOUR_OF_DAY);
        int m = c.get(Calendar.MINUTE);
        int h12 = h % 12;
        if (h12 == 0) h12 = 12;
        return h12 + ":" + (m < 10 ? "0" + m : String.valueOf(m)) + (h < 12 ? " ص" : " م");
    }

    static String dayHint(Date at) {
        Calendar today = Calendar.getInstance();
        Calendar when = Calendar.getInstance();
        when.setTime(at);
        boolean sameDay = today.get(Calendar.YEAR) == when.get(Calendar.YEAR)
                && today.get(Calendar.DAY_OF_YEAR) == when.get(Calendar.DAY_OF_YEAR);
        if (sameDay) return "";
        today.add(Calendar.DAY_OF_YEAR, 1);
        boolean tomorrow = today.get(Calendar.YEAR) == when.get(Calendar.YEAR)
                && today.get(Calendar.DAY_OF_YEAR) == when.get(Calendar.DAY_OF_YEAR);
        return tomorrow ? " · بكرة" : " · " + when.get(Calendar.DAY_OF_MONTH) + "/" + (when.get(Calendar.MONTH) + 1);
    }

    static RemoteViews buildViews(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_yawmi);
        Next n = next(context);
        if (n == null) {
            views.setTextViewText(R.id.w_name, "يومي");
            views.setTextViewText(R.id.w_time, "افتح التطبيق");
        } else {
            views.setTextViewText(R.id.w_name, n.name);
            views.setTextViewText(R.id.w_time, clock(n.at) + dayHint(n.at));
        }
        Intent open = new Intent(context, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        /* the prayer card opens the prayer page, not just the app */
        open.putExtra("yawmi_do", "go:pray");
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        views.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(context, 0, open, flags));
        return views;
    }

    /** One alarm at the next prayer, so the widget flips on time rather than on the 30-minute tick. */
    static void scheduleNextRefresh(Context context) {
        Next n = next(context);
        if (n == null) return;
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) flags |= PendingIntent.FLAG_IMMUTABLE;
        Intent tick = new Intent(context, YawmiWidgetProvider.class).setAction(TICK);
        PendingIntent pi = PendingIntent.getBroadcast(context, 1, tick, flags);
        long when = n.at.getTime() + 1000L;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pi);
            } else {
                am.setExact(AlarmManager.RTC_WAKEUP, when, pi);
            }
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC_WAKEUP, when, pi);
        }
    }
}
