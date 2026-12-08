package com.ahmedeliwa.yawmi;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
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
 * Keeps measuring a bike trip.
 *
 * The web layer cannot do this on its own: Android freezes a backgrounded WebView, so a trip
 * started in the app would stop counting the moment the screen locked. This foreground service
 * holds the GPS open, accumulates distance with the same filters the web code uses (drop weak
 * fixes, drop moves under 5 m, drop jumps no bike makes), and writes the running total to
 * SharedPreferences so the app can read it whenever it comes back.
 *
 * It also keeps a small record of what actually happened — fixes received, fixes thrown away,
 * the best accuracy seen, which provider answered, and whether the subscription itself failed —
 * so a ride that measures nothing can say why instead of just showing 0.
 */
public class TripService extends Service implements LocationListener {

    static final String PREFS = "yawmi_trip";
    static final String CHANNEL = "yawmi-trip";
    static final int NID = 4242;
    static final String ACTION_START = "com.ahmedeliwa.yawmi.TRIP_START";

    private static final float MAX_ACCURACY = 40f;        // metres, with a precise location grant
    private static final float MAX_ACCURACY_COARSE = 100f; // metres, when only approximate was given
    private static final double MIN_SEGMENT = 5;           // metres
    private static final double MAX_JUMP = 60;             // metres in under 3 s
    private static final double MAX_SPEED = 45;            // m/s, about 162 km/h
    private static final int RESYNC_AFTER = 8;             // skipped fixes in a row before re-anchoring
    private static final double MIN_PATH = 12;             // metres between stored route points

    private LocationManager lm;
    private PowerManager.WakeLock lock;
    private SharedPreferences sp;
    private long lastNotify = 0;
    private long lastWidget = 0;
    private int skippedRun = 0;
    private boolean coarseOnly = false;
    private final android.os.Handler h = new android.os.Handler(android.os.Looper.getMainLooper());
    private Runnable watchdog;
    private int retries = 0;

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
        subscribe();
        seed();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        boolean reset = intent != null && intent.getBooleanExtra("reset", false);
        if (reset) {
            sp.edit().putFloat("dist", 0f).putInt("points", 0)
                    .putLong("start", System.currentTimeMillis()).putLong("end", 0L)
                    .putLong("lastT", 0L).putLong("lastFixAt", 0L).putFloat("accuracy", 0f)
                    .putBoolean("hasPoint", false)
                    .putInt("fixes", 0).putInt("rej", 0).putInt("skip", 0)
                    .putFloat("best", 999f).putString("prov", "").putString("provErr", "")
                    .putInt("subs", 0).putInt("retries", 0)
                    .putString("path", "").putInt("pN", 0).putInt("pLat", 0).putInt("pLon", 0)
                    .putBoolean("running", true).apply();
            skippedRun = 0;
            retries = 0;
            seed();
        } else {
            sp.edit().putBoolean("running", true).apply();
        }
        /* the request may have failed in onCreate (a provider that was off, a permission that
           was not there yet), so try again now that the trip is really starting */
        if (sp.getInt("subs", 0) == 0) subscribe();
        startWatchdog();
        return START_STICKY;
    }

    @Override
    public void onDestroy() {
        stopWatchdog();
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

    /**
     * Ask both providers for fixes, each one separately, and write down what went wrong.
     * This used to be a single try/catch that swallowed everything: one SecurityException on the
     * GPS provider also skipped the network provider, and nothing anywhere recorded it, so a whole
     * ride could measure nothing with no sign of why.
     */
    private void subscribe() {
        lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
        if (lm == null) {
            sp.edit().putString("provErr", "no location service").apply();
            return;
        }
        coarseOnly = getApplicationContext().checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)
                != PackageManager.PERMISSION_GRANTED;
        StringBuilder err = new StringBuilder();
        int ok = 0;
        String[] provs = {LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER};
        for (String p : provs) {
            boolean on;
            try {
                on = lm.isProviderEnabled(p);
            } catch (Exception e) {
                on = false;
            }
            if (!on) {
                err.append(p).append(" off; ");
                continue;
            }
            try {
                lm.requestLocationUpdates(p, 2000, 0f, this);
                ok++;
            } catch (Exception e) {
                err.append(p).append(": ").append(e.getClass().getSimpleName()).append("; ");
            }
        }
        sp.edit().putInt("subs", ok).putString("provErr", err.toString()).apply();
    }

    /** A first point straight away, so a ride that starts before the sky is in view still counts. */
    private void seed() {
        if (lm == null || sp.getBoolean("hasPoint", false)) return;
        String[] provs = {LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER};
        for (String p : provs) {
            try {
                Location l = lm.getLastKnownLocation(p);
                if (l == null) continue;
                float acc = l.hasAccuracy() ? l.getAccuracy() : 999f;
                long t = l.getTime() > 0 ? l.getTime() : System.currentTimeMillis();
                /* only a fresh last-known point is worth anything; an old one would be a jump */
                if (acc > MAX_ACCURACY_COARSE || System.currentTimeMillis() - t > 120000L) continue;
                int ilat = (int) Math.round(l.getLatitude() * 1e5);
                int ilon = (int) Math.round(l.getLongitude() * 1e5);
                sp.edit().putLong("lat", Double.doubleToRawLongBits(l.getLatitude()))
                        .putLong("lon", Double.doubleToRawLongBits(l.getLongitude()))
                        .putLong("lastT", t)
                        .putBoolean("hasPoint", true)
                        .putString("seed", p)
                        .putString("path", encChunk(ilat) + encChunk(ilon))
                        .putInt("pLat", ilat).putInt("pLon", ilon).putInt("pN", 1)
                        .apply();
                return;
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    public void onLocationChanged(Location l) {
        if (l == null) return;
        float acc = l.hasAccuracy() ? l.getAccuracy() : 999f;
        long t = l.getTime() > 0 ? l.getTime() : System.currentTimeMillis();
        float gate = coarseOnly ? MAX_ACCURACY_COARSE : MAX_ACCURACY;
        SharedPreferences.Editor e = sp.edit();
        e.putInt("fixes", sp.getInt("fixes", 0) + 1)
                .putFloat("accuracy", acc)
                .putLong("lastFixAt", t)
                .putString("prov", l.getProvider() == null ? "" : l.getProvider());
        if (acc < sp.getFloat("best", 999f)) e.putFloat("best", acc);

        if (acc > gate) {
            e.putInt("rej", sp.getInt("rej", 0) + 1).apply();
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
                addPath(e, lat, lon);
                skippedRun = 0;
                changed = true;
            } else {
                e.putInt("skip", sp.getInt("skip", 0) + 1);
                /* if the anchor is somewhere we can never come back from (a seeded point, a
                   tunnel, a fix the filter refused), move it instead of refusing every fix */
                if (++skippedRun >= RESYNC_AFTER) {
                    e.putLong("lat", Double.doubleToRawLongBits(lat));
                    e.putLong("lon", Double.doubleToRawLongBits(lon));
                    e.putLong("lastT", t);
                    skippedRun = 0;
                }
            }
        } else {
            e.putLong("lat", Double.doubleToRawLongBits(lat));
            e.putLong("lon", Double.doubleToRawLongBits(lon));
            e.putLong("lastT", t);
            e.putBoolean("hasPoint", true);
            addPath(e, lat, lon);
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

    /**
     * The shape of the ride, kept here rather than in the page: Android freezes the WebView when
     * the screen locks, so a route recorded in JavaScript would have a hole for exactly the part
     * of the ride he was not looking at. One point every 12 m, appended as an encoded polyline;
     * a long ride thins out instead of stopping, so even four hours fits in about 20 KB.
     */
    private void addPath(SharedPreferences.Editor e, double lat, double lon) {
        int ilat = (int) Math.round(lat * 1e5);
        int ilon = (int) Math.round(lon * 1e5);
        int n = sp.getInt("pN", 0);
        if (n > 0) {
            int plat = sp.getInt("pLat", 0), plon = sp.getInt("pLon", 0);
            float[] out = new float[1];
            Location.distanceBetween(plat / 1e5, plon / 1e5, lat, lon, out);
            double th = MIN_PATH;
            if (n >= 8000) th = 96;
            else if (n >= 6000) th = 48;
            else if (n >= 4000) th = 24;
            if (out[0] < th) return;
            e.putString("path", sp.getString("path", "") + encChunk(ilat - plat) + encChunk(ilon - plon));
        } else {
            e.putString("path", encChunk(ilat) + encChunk(ilon));
        }
        e.putInt("pLat", ilat).putInt("pLon", ilon).putInt("pN", n + 1);
    }

    /** One value of the encoded-polyline format the ride page decodes. */
    private static String encChunk(int v) {
        int u = v < 0 ? ~(v << 1) : (v << 1);
        StringBuilder sb = new StringBuilder();
        while (u >= 0x20) {
            sb.append((char) ((0x20 | (u & 0x1f)) + 63));
            u >>= 5;
        }
        sb.append((char) (u + 63));
        return sb.toString();
    }

    /**
     * If no fix has arrived for 45 s, the subscription is dead even though it was accepted
     * without an error. Ask again, up to five times, and count the retries so the ride page can
     * show that it had to. Without this a silently dead subscription measured a whole ride at 0.
     */
    private void startWatchdog() {
        stopWatchdog();
        watchdog = new Runnable() {
            @Override
            public void run() {
                if (!sp.getBoolean("running", false)) {
                    watchdog = null;
                    return;
                }
                long last = sp.getLong("lastFixAt", 0L);
                if (System.currentTimeMillis() - last > 45000L && retries < 5) {
                    retries++;
                    sp.edit().putInt("retries", retries).apply();
                    try {
                        if (lm != null) lm.removeUpdates(TripService.this);
                    } catch (Exception ignored) {
                    }
                    subscribe();
                }
                h.postDelayed(this, 15000);
            }
        };
        h.postDelayed(watchdog, 15000);
    }

    private void stopWatchdog() {
        if (watchdog != null) {
            h.removeCallbacks(watchdog);
            watchdog = null;
        }
    }

    @Override
    public void onStatusChanged(String provider, int status, Bundle extras) {
    }

    @Override
    public void onProviderEnabled(String provider) {
        /* he turned location back on mid-ride: pick it up without needing a new ride */
        if (sp.getInt("subs", 0) == 0) subscribe();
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
