package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * تقويم: the next appointment, picked from the list the app hands us, so the card moves on by
 * itself as the day goes by without needing the app open.
 */
public class CalWidgetProvider extends WidgetBase {

    @Override
    protected int layout() {
        return R.layout.widget_cal;
    }

    static void refresh(Context c) {
        refresh(c, new CalWidgetProvider());
    }

    @Override
    protected void fill(Context c, RemoteViews v, int size, JSONObject snap) {
        bigSize(v, size);
        show(v, R.id.nextLine, size >= 1);
        show(v, R.id.row1, size >= 2);
        show(v, R.id.row2, size >= 2);
        show(v, R.id.row3, size >= 2);
        JSONObject cal = snap.optJSONObject("cal");
        if (cal == null) {
            fillEmpty(c, v, size, "افتح يومي مرة واحدة");
            return;
        }

        JSONArray list = cal.optJSONArray("list");
        long now = System.currentTimeMillis();
        JSONObject next = null;
        int used = 0;
        java.util.List<JSONObject> later = new java.util.ArrayList<>();
        if (list != null) {
            for (int i = 0; i < list.length(); i++) {
                JSONObject o = list.optJSONObject(i);
                if (o == null) continue;
                if (o.optLong("at", 0L) <= now) continue;
                if (next == null) {
                    next = o;
                } else {
                    later.add(o);
                }
                used++;
            }
        }
        text(v, R.id.title, "التقويم");
        if (next == null) {
            text(v, R.id.big, "—");
            text(v, R.id.sub, "مفيش مواعيد جاية");
            text(v, R.id.nextLine, "");
            show(v, R.id.nextLine, false);
            show(v, R.id.row1, false);
            show(v, R.id.row2, false);
            show(v, R.id.row3, false);
            return;
        }
        text(v, R.id.big, nz(next.optString("when"), "—"));
        text(v, R.id.sub, nz(next.optString("day"), ""));
        text(v, R.id.nextLine, nz(next.optString("t"), "موعد"));
        int[] ids = {R.id.row1, R.id.row2, R.id.row3};
        for (int i = 0; i < ids.length; i++) {
            String s = i < later.size() ? later.get(i).optString("t", "") + " · " + later.get(i).optString("day", "") : "";
            text(v, ids[i], s);
            show(v, ids[i], size >= 2 && !s.isEmpty());
        }
    }
}
