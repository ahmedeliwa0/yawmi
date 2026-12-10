package com.ahmedeliwa.yawmi;

import android.content.Context;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

/** مهام: how many of today's tasks are done, and what is next. */
public class TasksWidgetProvider extends WidgetBase {

    @Override
    protected int layout() {
        return R.layout.widget_tasks;
    }

    static void refresh(Context c) {
        refresh(c, new TasksWidgetProvider());
    }

    @Override
    protected String dest() {
        return "go:tasks";
    }

    @Override
    protected void fill(Context c, RemoteViews v, int size, JSONObject snap) {
        bigSize(v, size);
        show(v, R.id.panel, size >= 2);
        JSONObject t = snap.optJSONObject("tasks");
        if (t == null) {
            fillEmpty(c, v, size, "افتح يومي مرة واحدة");
            return;
        }
        text(v, R.id.title, "المهام");
        text(v, R.id.big, nz(t.optString("big"), "0 من 0"));
        text(v, R.id.sub, nz(t.optString("sub"), "النهاردة"));
        JSONObject next = t.optJSONObject("next");
        if (next == null) {
            text(v, R.id.nextHead, "اللي بعده");
            text(v, R.id.nextLine, t.optBoolean("allDone") ? "كل المهام خلصت" : "مفيش مهام");
            text(v, R.id.nextWhen, "");
        } else {
            text(v, R.id.nextHead, "اللي بعده");
            text(v, R.id.nextLine, nz(next.optString("t"), "—"));
            text(v, R.id.nextWhen, nz(next.optString("w"), ""));
        }
        JSONArray rows = t.optJSONArray("rows");
        for (int i = 1; i <= 2; i++) {
            int id = i == 1 ? R.id.row1 : R.id.row2;
            String s = rows != null && rows.length() >= i ? rows.optString(i - 1, "") : "";
            text(v, id, s);
            /* a 4x3 card shows the first task after the next one; a 4x4 shows both */
            show(v, id, size >= (i == 1 ? 1 : 2) && !s.isEmpty());
        }
    }
}
