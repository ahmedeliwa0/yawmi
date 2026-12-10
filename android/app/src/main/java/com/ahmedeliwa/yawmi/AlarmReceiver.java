package com.ahmedeliwa.yawmi;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationCompat;

/**
 * The alarm fires: post the appointment as a full-screen alert.
 *
 * The full-screen intent is the whole point. When the screen is off or locked, Android launches
 * FullScreenAlarmActivity and the appointment takes the screen. When the phone is unlocked and in
 * use, Android shows a heads-up notification instead; that is the system's own rule and no app can
 * override it.
 */
public class AlarmReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context c, Intent in) {
        if (c == null || in == null) return;
        String id = in.getStringExtra("id");
        String title = in.getStringExtra("title");
        String body = in.getStringExtra("body");
        if (id == null) id = "";
        if (title == null || title.isEmpty()) title = "يومي";
        if (body == null) body = "";
        post(c, id, title, body, in.getBooleanExtra("full", false));
    }

    static void post(Context c, String id, String title, String body, boolean full) {
        YawmiAlarmPlugin.ensureChannel(c);
        YawmiAlarmPlugin.ensureReminderChannel(c);
        try {
            YawmiAlarmPlugin.prefs(c).edit()
                    .putLong("lastFire", System.currentTimeMillis())
                    .putString("lastTitle", title)
                    .apply();
        } catch (Exception ignored) {
        }
        int code = YawmiAlarmPlugin.reqCode(id);

        Intent fullIntent = new Intent(c, FullScreenAlarmActivity.class);
        fullIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        fullIntent.putExtra("id", id);
        fullIntent.putExtra("title", title);
        fullIntent.putExtra("body", body);
        PendingIntent fullPi = PendingIntent.getActivity(c, code, fullIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        NotificationCompat.Builder b = new NotificationCompat.Builder(c, full ? YawmiAlarmPlugin.CHANNEL : YawmiAlarmPlugin.REMINDER_CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_yawmi)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setContentIntent(fullPi)
                .setAutoCancel(true)
                .setOnlyAlertOnce(false)
                .setOngoing(false);
        if (full) b.setFullScreenIntent(fullPi, true);
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(code, b.build());
        } catch (Exception ignored) {
        }
    }

    static void snooze(Context c, String id, String title, String body, int minutes) {
        long ms = System.currentTimeMillis() + minutes * 60000L;
        YawmiAlarmPlugin.schedule(c, id, title, body, ms, true);
    }

    static void clear(Context c, String id) {
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(YawmiAlarmPlugin.reqCode(id));
        } catch (Exception ignored) {
        }
    }
}
