package com.ahmedeliwa.yawmi;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

/**
 * Shared plumbing for the home-screen widgets: one fixed dark palette that never reads the
 * app's theme, one layout per widget whose lower sections are hidden as the card gets smaller,
 * and a tap on the card that opens the app on the page that card belongs to.
 */
public abstract class WidgetBase extends AppWidgetProvider {

    static final String ACTION_REFRESH = "com.ahmedeliwa.yawmi.WIDGET_REFRESH";

    protected abstract int layout();

    /** Fill the card for one size bucket: 0 small, 1 medium, 2 large. */
    protected abstract void fill(Context context, RemoteViews views, int size, JSONObject snap);

    /** Where a tap on the card lands inside the app ("go:tasks"); null opens the app as it was. */
    protected String dest() {
        return null;
    }

    /** Nothing pushed yet: say so instead of showing zeros. */
    protected void fillEmpty(Context context, RemoteViews views, int size, String hint) {
        views.setTextViewText(R.id.big, "—");
        views.setTextViewText(R.id.sub, hint);
    }

    static void show(RemoteViews v, int id, boolean on) {
        v.setViewVisibility(id, on ? View.VISIBLE : View.GONE);
    }

    /** The headline shrinks with the card, so a number never crowds a 2x2 corner. */
    static void bigSize(RemoteViews v, int size) {
        v.setTextViewTextSize(R.id.big, TypedValue.COMPLEX_UNIT_SP, size == 0 ? 20 : size == 1 ? 23 : 26);
    }

    /** Same, but a headline that is a word ("طوال اليوم") rather than a number drops a step so
     *  it is never cut off on the smallest card. */
    static void bigFit(RemoteViews v, int size, String s) {
        int n = s == null ? 0 : s.length();
        int sp = size == 0 ? (n > 7 ? 17 : 20) : size == 1 ? (n > 11 ? 20 : 23) : 26;
        v.setTextViewTextSize(R.id.big, TypedValue.COMPLEX_UNIT_SP, sp);
    }

    static void text(RemoteViews v, int id, String s) {
        v.setTextViewText(id, s == null || s.isEmpty() ? "—" : s);
    }

    /** 0 = small, 1 = medium, 2 = large, from what the launcher says the card measures. */
    static int sizeOf(AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        int w = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 0);
        if (w == 0 && h == 0) return 2;
        if (h <= 120) return 0;
        if (h <= 175) return 1;
        return 2;
    }

    static int piFlags() {
        int f = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) f |= PendingIntent.FLAG_IMMUTABLE;
        return f;
    }

    /** Tapping the card opens يومي; tapping ابدأ الرحلة opens it ready to start the ride. */
    static PendingIntent openApp(Context c, int req, String action) {
        Intent i = new Intent(c, MainActivity.class);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (action != null) i.putExtra("yawmi_do", action);
        return PendingIntent.getActivity(c, req, i, piFlags());
    }

    RemoteViews build(Context c, int id) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout());
        int size = sizeOf(AppWidgetManager.getInstance(c), id);
        v.setOnClickPendingIntent(R.id.root, openApp(c, 7000 + id, dest()));
        JSONObject snap = WidgetStore.snap(c);
        try {
            fill(c, v, size, snap);
        } catch (Exception e) {
            fillEmpty(c, v, size, "افتح يومي");
        }
        return v;
    }

    static void refresh(Context c, WidgetBase provider) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, provider.getClass()));
        for (int id : ids) m.updateAppWidget(id, provider.build(c, id));
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, build(c, id));
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle options) {
        m.updateAppWidget(id, build(c, id));
    }

    @Override
    public void onReceive(Context c, Intent intent) {
        super.onReceive(c, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) refresh(c, this);
    }

    /** Numbers the app already formats in Arabic; this only guards against empty values. */
    static String nz(String s, String fallback) {
        return s == null || s.isEmpty() ? fallback : s;
    }
}
