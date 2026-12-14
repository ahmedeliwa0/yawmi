package com.ahmed.yawmi.trip

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

/** The ride being measured: distance, when it started, and the last accepted fix. */
object TripTracker {
    private const val PREF = "trip_state"

    var running by mutableStateOf(false)
        private set
    var km by mutableStateOf(0.0)
        private set
    var startedAt by mutableStateOf(0L)
        private set
    var lastFixAt by mutableStateOf(0L)
        private set
    var accuracy by mutableStateOf(0.0)
        private set
    var fixes by mutableStateOf(0)
        private set

    private var lastLat = Double.NaN
    private var lastLon = Double.NaN
    private var lastT = 0L

    fun elapsedMs(): Long = if (startedAt == 0L) 0L else System.currentTimeMillis() - startedAt

    fun avgKmh(): Double {
        val h = elapsedMs() / 3600000.0
        return if (h > 0.0008) km / h else 0.0
    }

    fun load(ctx: Context) {
        val sp = ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE)
        running = sp.getBoolean("running", false)
        km = sp.getFloat("km", 0f).toDouble()
        startedAt = sp.getLong("startedAt", 0L)
        lastFixAt = sp.getLong("lastFixAt", 0L)
        accuracy = sp.getFloat("acc", 0f).toDouble()
        fixes = sp.getInt("fixes", 0)
        lastLat = sp.getFloat("lat", Float.NaN).toDouble()
        lastLon = sp.getFloat("lon", Float.NaN).toDouble()
        lastT = sp.getLong("t", 0L)
    }

    private fun save(ctx: Context) {
        ctx.getSharedPreferences(PREF, Context.MODE_PRIVATE).edit()
            .putBoolean("running", running)
            .putLong("startedAt", startedAt)
            .putLong("lastFixAt", lastFixAt)
            .putFloat("km", km.toFloat())
            .putFloat("acc", accuracy.toFloat())
            .putInt("fixes", fixes)
            .putFloat("lat", lastLat.toFloat())
            .putFloat("lon", lastLon.toFloat())
            .putLong("t", lastT)
            .apply()
    }

    fun begin(ctx: Context) {
        km = 0.0
        startedAt = System.currentTimeMillis()
        lastFixAt = 0L
        accuracy = 0.0
        fixes = 0
        lastLat = Double.NaN
        lastLon = Double.NaN
        lastT = 0L
        running = true
        save(ctx)
    }

    fun finish(ctx: Context) {
        running = false
        save(ctx)
    }

    /** One reading: drop weak fixes, noise under 5 m, and jumps no bike makes. */
    fun onFix(ctx: Context, lat: Double, lon: Double, acc: Double, ts: Long) {
        if (acc <= 0 || acc > 25) return
        accuracy = acc
        lastFixAt = ts
        fixes += 1
        if (lastLat.isNaN()) {
            lastLat = lat
            lastLon = lon
            lastT = ts
            save(ctx)
            return
        }
        val d = meters(lastLat, lastLon, lat, lon)
        val dt = ts - lastT
        if (dt > 0 && dt < 3000 && d > 60) { save(ctx); return }
        if (dt > 0 && d / dt > 45) { save(ctx); return }
        if (d < 5) { save(ctx); return }
        km += d / 1000.0
        lastLat = lat
        lastLon = lon
        lastT = ts
        save(ctx)
    }

    private fun meters(lat1: Double, lon1: Double, lat2: Double, lon2: Double): Double {
        val r = 6371000.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLon = Math.toRadians(lon2 - lon1)
        val a = sin(dLat / 2) * sin(dLat / 2) +
            cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLon / 2) * sin(dLon / 2)
        return 2 * r * asin(min(1.0, sqrt(a)))
    }
}
