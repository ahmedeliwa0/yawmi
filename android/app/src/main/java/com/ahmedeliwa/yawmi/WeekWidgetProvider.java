package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.widget.RemoteViews;

import org.json.JSONObject;

/** إنجاز الأسبوع: the week's score, the days counted, and what made it up. */
public class WeekWidgetProvider extends WidgetBase {

    @Override
    protected int layout() {
        return R.layout.widget_week;
    }

    static void refresh(Context c) {
        refresh(c, new WeekWidgetProvider());
    }

    @Override
    protected String dest() {
        return "go:week";
    }

    @Override
    protected void fill(Context c, RemoteViews v, int size, JSONObject snap) {
        bigSize(v, size);
        show(v, R.id.bar, size >= 1);
        show(v, R.id.row1, size >= 1);
        show(v, R.id.row2, size >= 2);
        show(v, R.id.row3, size >= 2);
        JSONObject w = snap.optJSONObject("week");
        if (w == null) {
            fillEmpty(c, v, size, "افتح يومي مرة واحدة");
            return;
        }
        text(v, R.id.title, "إنجاز الأسبوع");
        text(v, R.id.big, nz(w.optString("big"), "لسه"));
        text(v, R.id.sub, nz(w.optString("sub"), "لسه مفيش أيام متسجلة"));
        v.setProgressBar(R.id.bar, 100, Math.max(0, Math.min(100, w.optInt("pct", 0))), false);
        text(v, R.id.row1, nz(w.optString("t1"), ""));
        text(v, R.id.row2, nz(w.optString("t2"), ""));
        text(v, R.id.row3, nz(w.optString("t3"), ""));
    }
}
