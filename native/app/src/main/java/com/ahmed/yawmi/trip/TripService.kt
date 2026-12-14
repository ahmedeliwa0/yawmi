package com.ahmed.yawmi.trip

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.IBinder
import android.os.Looper
import androidx.core.app.ServiceCompat
import androidx.core.content.ContextCompat
import com.ahmed.yawmi.MainActivity
import com.ahmed.yawmi.R

/** Measures the ride in the background, so the phone can stay in the pocket. */
class TripService : Service() {

    private var manager: LocationManager? = null

    private val listener = LocationListener { loc: Location ->
        TripTracker.onFix(
            applicationContext,
            loc.latitude, loc.longitude,
            if (loc.hasAccuracy()) loc.accuracy.toDouble() else 0.0,
            if (loc.time > 0) loc.time else System.currentTimeMillis()
        )
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopMeasuring()
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE)
            stopSelf()
            return START_NOT_STICKY
        }
        startMeasuring()
        return START_STICKY
    }

    private fun startMeasuring() {
        val n = notification()
        if (Build.VERSION.SDK_INT >= 29) {
            ServiceCompat.startForeground(
                this, NOTIF_ID, n,
                if (Build.VERSION.SDK_INT >= 29) android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION else 0
            )
        } else {
            startForeground(NOTIF_ID, n)
        }
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) return
        val lm = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        manager = lm
        try {
            lm.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, listener, Looper.getMainLooper())
        } catch (e: Exception) {
        }
        try {
            lm.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 1000L, 0f, listener, Looper.getMainLooper())
        } catch (e: Exception) {
        }
    }

    private fun stopMeasuring() {
        try {
            manager?.removeUpdates(listener)
        } catch (e: Exception) {
        }
        manager = null
    }

    private fun notification(): Notification {
        val mgr = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26 && mgr.getNotificationChannel(CHANNEL) == null) {
            mgr.createNotificationChannel(NotificationChannel(CHANNEL, "قياس الرحلة", NotificationManager.IMPORTANCE_LOW))
        }
        val open = PendingIntent.getActivity(
            this, 0, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        return androidx.core.app.NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle("يومي بيسجّل الرحلة")
            .setContentText("المسافة والوقت بيتقاسوا، والشاشة ممكن تقفل")
            .setOngoing(true)
            .setContentIntent(open)
            .build()
    }

    companion object {
        const val ACTION_START = "com.ahmed.yawmi.TRIP_START"
        const val ACTION_STOP = "com.ahmed.yawmi.TRIP_STOP"
        private const val CHANNEL = "trip"
        private const val NOTIF_ID = 42

        fun start(ctx: Context) {
            TripTracker.begin(ctx)
            val i = Intent(ctx, TripService::class.java).setAction(ACTION_START)
            if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(i) else ctx.startService(i)
        }

        fun stop(ctx: Context) {
            TripTracker.finish(ctx)
            val i = Intent(ctx, TripService::class.java).setAction(ACTION_STOP)
            try {
                ctx.startService(i)
            } catch (e: Exception) {
            }
        }
    }
}
