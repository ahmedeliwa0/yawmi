package com.ahmedeliwa.yawmi;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

/**
 * Keeps measuring a bike trip while the screen is off.
 *
 * The web layer cannot do this on its own: Android freezes a backgrounded WebView, so a trip
 * started in the app would stop counting the moment the screen locked. This foreground service
 * holds the GPS open, accumulates distance with the same filters the web code uses (drop fixes
 * worse than 25 m, drop moves under 5 m, drop jumps no bike makes), and writes the running total
 * to SharedPreferences so the app can read it whenever it comes back.
 */
public class TripService extends Service implements LocationListener {

    static final String PREFS = "yawmi_trip";
    static final String CHANNEL = "yawmi-trip";
    static final int NID = 4242;
    static final String ACTION_START = "com.ahmedeliwa.yawmi.TRIP_START";

    private static final float MAX_ACCURACY = 25f;   // metres
    private static final double MIN_SEGMENT = 5;     // metres
    private static final double MAX_JUMP = 60;       // metres in under 3 s
    private static final double MAX_SPEED = 45;      // m/s, about 162 km/h

    private LocationManager lm;
    private PowerManager.WakeLock lock;
    private SharedPreferences sp;
    private long lastNotify = 0;
    private long lastWidget = 0;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void markStopped(Context c) {
        prefs(c).edit().putBoolean("running", false).putLong("end", System.currentTimeMillis()).apply();
    }

    static void reset(Context c) {
        prefs(c).edit().clear().apply();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        sp = prefs(this);
        channel();
        startForegroundCompat(build("يومي بيسجّل الرحلة", "بنحسب المسافة من الـ GPS"));
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            lock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "yawmi:trip");
            try {
                lock.acquire(6 * 60 * 60 * 1000L);
            } catch (Exception ignored) {
            }
        }
        lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        try {
            if (lm != null && lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 0f, this);
            }
            if (lm != null && lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 3000, 0f, this);
            }
        } catch (Exception ignored) {
            // permission revoked while a trip runs: the service keeps the notification, no fixes
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        boolean reset = intent != null && intent.getBooleanExtra("reset", false);
        if (reset) {
            sp.edit().putFloat("dist", 0f).putInt("points", 0)
                    .putLong("start", System.currentTimeMillis()).putLong("end", 0L)
                    .putLong("lastT", 0L).putLong("lastFixAt", 0L).putFloat("accuracy", 0f)
                    .putBoolean("hasPoint", false)
                    .putBoolean("running", true).apply();
        } else {
            sp.edit().putBoolean("running", true).apply();
        }
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        try {
            if (lm != null) lm.removeUpdates(this);
        } catch (Exception ignored) {
        }
        if (lock != null && lock.isHeld()) {
            try {
                lock.release();
            } catch (Exception ignored) {
            }
        }
        super.onDestroy();
    }

    @Override
    public void onLocationChanged(Location l) {
        if (l == null) return;
        float acc = l.hasAccuracy() ? l.getAccuracy() : 999f;
        long t = l.getTime() > 0 ? l.getTime() : System.currentTimeMillis();
        SharedPreferences.Editor e = sp.edit();
        e.putFloat("accuracy", acc).putLong("lastFixAt", t);

        if (acc > MAX_ACCURACY) {
            e.apply();
            return;
        }

        double lat = l.getLatitude(), lon = l.getLongitude();
        boolean changed = false;
        if (sp.getBoolean("hasPoint", false)) {
            double plat = Double.longBitsToDouble(sp.getLong("lat", 0L));
            double plon = Double.longBitsToDouble(sp.getLong("lon", 0L));
            long pt = sp.getLong("lastT", 0L);
            float[] out = new float[1];
            Location.distanceBetween(plat, plon, lat, lon, out);
            double d = out[0];
            long dt = t - pt;
            boolean keep = true;
            if (dt > 0 && dt < 3000 && d > MAX_JUMP) keep = false;
            if (dt > 0 && d / (dt / 1000.0) > MAX_SPEED) keep = false;
            if (d < MIN_SEGMENT) keep = false;
            if (keep) {
                e.putFloat("dist", sp.getFloat("dist", 0f) + (float) d);
                e.putInt("points", sp.getInt("points", 0) + 1);
                e.putLong("lat", Double.doubleToRawLongBits(lat));
                e.putLong("lon", Double.doubleToRawLongBits(lon));
                e.putLong("lastT", t);
                changed = true;
            }
        } else {
            e.putLong("lat", Double.doubleToRawLongBits(lat));
            e.putLong("lon", Double.doubleToRawLongBits(lon));
            e.putLong("lastT", t);
            e.putBoolean("hasPoint", true);
            changed = true;
        }
        e.apply();

        long now = System.currentTimeMillis();
        // the home-screen card shows the running ride, so let it keep up about once a minute
        if (changed && now - lastWidget > 60000) {
            lastWidget = now;
            try {
                RideWidgetProvider.refresh(this);
            } catch (Exception ignored) {
            }
        }
        if (changed && now - lastNotify > 5000) {
            lastNotify = now;
            float km = sp.getFloat("dist", 0f) / 1000f;
            notifyText("يومي بيسجّل الرحلة", "المسافة " + (Math.round(km * 10) / 10.0) + " كم · القياس شغال");
        }
    }

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {
    }

    @Override
    public void onProviderEnabled(String provider) {
    }

    @Override
    public void onProviderDisabled(String provider) {
    }

    private void channel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel ch = new NotificationChannel(CHANNEL, "تسجيل الرحلة", NotificationManager.IMPORTANCE_LOW);
        ch.setDescription("إشعار ثابت طول ما الرحلة شغالة");
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
    }

    private Notification build(String title, String text) {
        Intent open = new Intent(this, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int pf = Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0;
        PendingIntent pi = PendingIntent.getActivity(this, 0, open, pf | PendingIntent.FLAG_UPDATE_CURRENT);
        return new NotificationCompat.Builder(this, CHANNEL)
                .setContentTitle(title)
                .setContentText(text)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setContentIntent(pi)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .build();
    }

    private void notifyText(String title, String text) {
        try {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) nm.notify(NID, build(title, text));
        } catch (Exception ignored) {
        }
    }

    private void startForegroundCompat(Notification n) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        } else {
            startForeground(NID, n);
        }
    }
}
