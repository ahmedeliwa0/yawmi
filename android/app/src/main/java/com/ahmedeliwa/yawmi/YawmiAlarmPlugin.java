package com.ahmedeliwa.yawmi;

import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Alarm-style alerts for appointments: the appointment takes over the screen with its details
 * and a way to dismiss or snooze it, the way an alarm clock does.
 *
 * The notifications plugin cannot do this: its builder never attaches a full-screen intent. So the
 * appointments are scheduled here, on the same AlarmManager the plugin uses, and the alert is
 * posted by AlarmReceiver with a full-screen intent that opens FullScreenAlarmActivity.
 *
 * The web layer calls sync() with the whole list of appointments every time it reschedules, so an
 * edit, a delete or a restart lands here the same way it lands in the plugin's own list.
 */
@CapacitorPlugin(name = "YawmiAlarm")
public class YawmiAlarmPlugin extends Plugin {

    static final String PREFS = "yawmi_alarms";
    static final String KEY = "list";
    static final String CHANNEL = "yawmi_alarm";
    static final String REMINDER_CHANNEL = "yawmi_reminders";

    /** Replace the whole set of appointment alarms with the list the app just computed. */
    @PluginMethod
    public void sync(PluginCall call) {
        Context c = getContext();
        String raw = call.getString("alarms", "[]");
        ensureChannel(c);
        cancelStored(c);
        prefs(c).edit().putString(KEY, raw).apply();
        int scheduled = 0;
        long now = System.currentTimeMillis();
        try {
            JSONArray arr = new JSONArray(raw);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                long ms = o.optLong("ms", 0);
                String id = o.optString("id", "");
                if (id.isEmpty() || ms < now + 2000) continue;
                schedule(c, id, o.optString("title", "يومي"), o.optString("body", ""), ms, o.optBoolean("full", false));
                scheduled++;
            }
        } catch (Exception ignored) {
        }
        JSObject out = new JSObject();
        out.put("scheduled", scheduled);
        call.resolve(out);
    }

    /** What the phone currently allows: exact alarms and the full-screen grant. */
    @PluginMethod
    public void state(PluginCall call) {
        call.resolve(stateOf(getContext()));
    }

    /** Open the one setting that is closed, starting with the full-screen one on Android 14+. */
    @PluginMethod
    public void openSettings(PluginCall call) {
        Context c = getContext();
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= 34 && !canFullScreen(c)) {
                i = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + c.getPackageName()));
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !exactAllowed(c)) {
                i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + c.getPackageName()));
            } else {
                i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                i.putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName());
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception ignored) {
        }
        call.resolve(stateOf(c));
    }

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean exactAllowed(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        try {
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        } catch (Exception e) {
            return false;
        }
    }

    static boolean canFullScreen(Context c) {
        if (Build.VERSION.SDK_INT < 34) return true;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            return nm != null && nm.canUseFullScreenIntent();
        } catch (Exception e) {
            return false;
        }
    }

    static JSObject stateOf(Context c) {
        JSObject o = new JSObject();
        o.put("sdk", Build.VERSION.SDK_INT);
        o.put("exact", exactAllowed(c));
        o.put("fullScreen", canFullScreen(c));
        int armed = 0;
        long next = 0;
        String nextTitle = "";
        long now = System.currentTimeMillis();
        try {
            JSONArray arr = new JSONArray(prefs(c).getString(KEY, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject it = arr.getJSONObject(i);
                long ms = it.optLong("ms", 0);
                if (ms < now) continue;
                armed++;
                if (next == 0 || ms < next) { next = ms; nextTitle = it.optString("title", ""); }
            }
        } catch (Exception ignored) {
        }
        o.put("armed", armed);
        o.put("next", next);
        o.put("nextTitle", nextTitle);
        o.put("lastFire", prefs(c).getLong("lastFire", 0));
        o.put("lastTitle", prefs(c).getString("lastTitle", ""));
        o.put("notif", !needsNotif(c));
        return o;
    }

    static boolean needsNotif(Context c) {
        if (Build.VERSION.SDK_INT < 33) return false;
        try {
            return c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED;
        } catch (Exception e) {
            return false;
        }
    }

    /** Arm one alert ten seconds from now, so he can see the whole thing without waiting for an appointment. */
    @PluginMethod
    public void test(PluginCall call) {
        Context c = getContext();
        ensureChannel(c);
        String id = "test-" + System.currentTimeMillis();
        long ms = System.currentTimeMillis() + 10000;
        schedule(c, id, "تجربة التنبيه", "لو شفت الشاشة دي، المنبه شغال", ms, true);
        JSObject o = stateOf(c);
        o.put("testAt", ms);
        call.resolve(o);
    }

    /** The channel the alert is posted to: alarm importance, alarm sound, visible on the lock screen. */
    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || nm.getNotificationChannel(CHANNEL) != null) return;
            NotificationChannel ch = new NotificationChannel(CHANNEL, "تنبيه المواعيد", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("المواعيد اللي بتاخد الشاشة كلها زي المنبه");
            ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0, 400, 200, 400});
            Uri snd = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (snd == null) snd = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            AudioAttributes att = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            ch.setSound(snd, att);
            nm.createNotificationChannel(ch);
        } catch (Exception ignored) {
        }
    }

    /** The channel for ordinary reminders (prayer, adhkar, tasks): high importance, public on the lock screen. */
    static void ensureReminderChannel(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        try {
            NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null || nm.getNotificationChannel(REMINDER_CHANNEL) != null) return;
            NotificationChannel ch = new NotificationChannel(REMINDER_CHANNEL, "تذكيرات يومي", NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription("الصلاة والأذكار والمهام");
            ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0, 250, 150, 250});
            Uri snd = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
            AudioAttributes att = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
            if (snd != null) ch.setSound(snd, att);
            nm.createNotificationChannel(ch);
        } catch (Exception ignored) {
        }
    }

    static int reqCode(String id) {
        return id.hashCode() & 0x7fffffff;
    }

    static PendingIntent fireIntent(Context c, String id, String title, String body, boolean full, int flags) {
        Intent i = new Intent(c, AlarmReceiver.class);
        i.setAction("com.ahmedeliwa.yawmi.ALARM");
        i.putExtra("id", id);
        i.putExtra("title", title);
        i.putExtra("body", body);
        i.putExtra("full", full);
        return PendingIntent.getBroadcast(c, reqCode(id), i, flags);
    }

    static void schedule(Context c, String id, String title, String body, long ms, boolean full) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = fireIntent(c, id, title, body, full, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            if (exactAllowed(c)) {
                Intent show = new Intent(c, MainActivity.class);
                show.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                PendingIntent showPi = PendingIntent.getActivity(c, reqCode(id) + 7, show,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                // setAlarmClock is what an alarm app is meant to use: it survives doze and shows
                // the phone's own alarm icon until it fires.
                am.setAlarmClock(new AlarmManager.AlarmClockInfo(ms, showPi), pi);
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, ms, pi);
            }
        } catch (Exception ignored) {
        }
    }

    static void cancelOne(Context c, String id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null || id == null || id.isEmpty()) return;
        PendingIntent pi = fireIntent(c, id, "", "", false, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        try {
            am.cancel(pi);
        } catch (Exception ignored) {
        }
    }

    /** Cancel everything this plugin scheduled, using the list it stored last time. */
    static void cancelStored(Context c) {
        try {
            JSONArray old = new JSONArray(prefs(c).getString(KEY, "[]"));
            for (int i = 0; i < old.length(); i++) cancelOne(c, old.getJSONObject(i).optString("id", ""));
        } catch (Exception ignored) {
        }
    }

    /** Put every stored alarm back on the AlarmManager (after a reboot or an app update). */
    static void rescheduleStored(Context c) {
        ensureChannel(c);
        long now = System.currentTimeMillis();
        try {
            JSONArray arr = new JSONArray(prefs(c).getString(KEY, "[]"));
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.getJSONObject(i);
                long ms = o.optLong("ms", 0);
                String id = o.optString("id", "");
                if (id.isEmpty() || ms < now + 2000) continue;
                schedule(c, id, o.optString("title", "يومي"), o.optString("body", ""), ms, o.optBoolean("full", false));
            }
        } catch (Exception ignored) {
        }
    }
}
