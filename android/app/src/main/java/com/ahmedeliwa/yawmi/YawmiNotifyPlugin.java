package com.ahmedeliwa.yawmi;

import android.Manifest;
import android.app.AlarmManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import org.json.JSONObject;

/**
 * What an appointment alert needs from the phone, and the way back from the alert.
 *
 * The alert itself is scheduled by the notifications plugin (AlarmManager, exact and allowed in
 * doze), so this plugin only answers two questions the web layer cannot ask on its own: are
 * notifications allowed and can the app use exact alarms, and which appointment started the app
 * when the alert was tapped.
 */
@CapacitorPlugin(
        name = "YawmiNotify",
        permissions = {
                @Permission(strings = {Manifest.permission.POST_NOTIFICATIONS}, alias = "notif")
        }
)
public class YawmiNotifyPlugin extends Plugin {

    /* the two extras the notifications plugin puts on the intent a tap starts the app with */
    private static final String K_ID = "LocalNotificationId";
    private static final String K_OBJ = "LocalNotficationObject";

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(statusOf());
    }

    /** Ask for notifications at the moment they are first needed, then report what is allowed. */
    @PluginMethod
    public void ensure(PluginCall call) {
        if (needsNotifPermission()) {
            requestPermissionForAlias("notif", call, "afterNotif");
            return;
        }
        call.resolve(statusOf());
    }

    @PermissionCallback
    private void afterNotif(PluginCall call) {
        call.resolve(statusOf());
    }

    private boolean needsNotifPermission() {
        return Build.VERSION.SDK_INT >= 33
                && getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED;
    }

    /* Before Android 12 every app could set exact alarms; from 12 it is a user grant, and from 14
       a fresh install starts with it off, so this is the check that decides between an alert at
       the appointment's time and one Android may delay. */
    private boolean exactAllowed() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        try {
            AlarmManager am = (AlarmManager) getContext().getSystemService(Context.ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        } catch (Exception e) {
            return false;
        }
    }

    private JSObject statusOf() {
        JSObject o = new JSObject();
        o.put("notif", !needsNotifPermission());
        o.put("exact", exactAllowed());
        o.put("sdk", Build.VERSION.SDK_INT);
        return o;
    }

    /** Open the one setting that is still closed: the exact-alarm grant, or the app's notifications. */
    @PluginMethod
    public void openSettings(PluginCall call) {
        try {
            Context c = getContext();
            Intent i;
            if (!exactAllowed() && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                i = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + c.getPackageName()));
            } else {
                i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                i.putExtra(Settings.EXTRA_APP_PACKAGE, c.getPackageName());
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception ignored) {
        }
        call.resolve(statusOf());
    }

    /**
     * Which appointment the app was opened from. A tap while the app is running is reported by the
     * notifications plugin itself; a tap that starts a closed app is not, so the intent it was
     * born with is read here, and cleared so a later start does not reopen the same appointment.
     */
    @PluginMethod
    public void lastTap(PluginCall call) {
        JSObject o = new JSObject();
        o.put("ev", "");
        o.put("k", "");
        try {
            Intent it = getActivity() != null ? getActivity().getIntent() : null;
            if (it != null) {
                String src = it.getStringExtra(K_OBJ);
                int id = it.getIntExtra(K_ID, Integer.MIN_VALUE);
                if (src != null && id != Integer.MIN_VALUE) {
                    it.removeExtra(K_OBJ);
                    it.removeExtra(K_ID);
                    JSONObject ex = new JSONObject(src).optJSONObject("extra");
                    if (ex != null) {
                        o.put("ev", ex.optString("ev", ""));
                        o.put("k", ex.optString("k", ""));
                    }
                }
            }
        } catch (Exception ignored) {
        }
        call.resolve(o);
    }
}
