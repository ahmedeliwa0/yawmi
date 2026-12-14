package com.ahmed.yawmi.domain

import java.time.LocalDate
import kotlin.math.abs
import kotlin.math.acos
import kotlin.math.asin
import kotlin.math.atan
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.tan

/** Prayer times for Matay (28.4167N, 30.7833E), the same maths the web app uses. */
object Prayer {
    private const val LA = 28.4167
    private const val LO = 30.7833
    private const val R = Math.PI / 180.0
    private val cache = HashMap<String, Map<String, Double>>()

    private fun fxm(a0: Double, b: Double): Double {
        var a = a0 - b * Math.floor(a0 / b)
        if (a < 0) a += b
        return a
    }

    private fun sp(jd: Double, t: Double): Pair<Double, Double> {
        val d = jd + t - 2451545.0
        val g = fxm(357.529 + 0.98560028 * d, 360.0)
        val q = fxm(280.459 + 0.98564736 * d, 360.0)
        val l = fxm(q + 1.915 * sin(g * R) + 0.02 * sin(2 * g * R), 360.0)
        val e = 23.439 - 3.6e-7 * d
        val ra = fxm(atan2v(cos(e * R) * sin(l * R), cos(l * R)) / R / 15.0, 24.0)
        val dec = asin(sin(e * R) * sin(l * R)) / R
        return Pair(dec, q / 15.0 - ra)
    }

    private fun atan2v(y: Double, x: Double): Double = Math.atan2(y, x)

    fun times(key: String): Map<String, Double> {
        cache[key]?.let { return it }
        val d = LocalDate.parse(key)
        val jd = d.toEpochDay().toDouble() + 2440587.5 - LO / 360.0
        fun md(t: Double): Double = fxm(12 - sp(jd, t).second, 24.0)
        fun sa(a: Double, t: Double, ccw: Boolean): Double {
            val dec = sp(jd, t).first
            val v = acos((-sin(a * R) - sin(dec * R) * sin(LA * R)) / (cos(dec * R) * cos(LA * R))) / R / 15.0
            return md(t) + (if (ccw) -v else v)
        }
        fun asr(t: Double): Double {
            val dec = sp(jd, t).first
            return sa(-atan(1.0 / (1.0 + tan(abs(LA - dec) * R))) / R, t, false)
        }
        val noon = java.util.Calendar.getInstance()
        noon.set(d.year, d.monthValue - 1, d.dayOfMonth, 12, 0, 0)
        val tz = java.util.TimeZone.getDefault().getOffset(noon.timeInMillis) / 3600000.0
        val o = tz - LO / 15.0
        val out = mapOf(
            "fajr" to sa(19.5, 5.0 / 24.0, true) + o,
            "dhuhr" to md(0.5) + o,
            "asr" to asr(13.0 / 24.0) + o,
            "maghrib" to sa(0.833, 0.75, false) + o,
            "isha" to sa(17.5, 0.75, false) + o
        )
        cache[key] = out
        return out
    }

    /** 5.8 -> "٥:٤٨ ص" as the web shows it: "5:48 ص". */
    fun fmt(h0: Double): String {
        val h = fxm(h0 + 0.5 / 60.0, 24.0)
        val hh = Math.floor(h).toInt()
        val m = Math.floor((h - hh) * 60).toInt()
        val ampm = if (hh < 12) "ص" else "م"
        return "${if (hh % 12 == 0) 12 else hh % 12}:${Dates.p2(m)} $ampm"
    }

    /** The next prayer for a day, in minutes from now, or null when the day is not today. */
    fun next(key: String, names: List<Pair<String, String>>): Triple<String, Double, Int>? {
        if (key != Dates.todayKey()) return null
        val t = times(key)
        val cal = java.util.Calendar.getInstance()
        val hn = cal.get(java.util.Calendar.HOUR_OF_DAY) + cal.get(java.util.Calendar.MINUTE) / 60.0
        for ((id, label) in names) {
            val at = t[id] ?: continue
            if (at > hn) return Triple(label, at, Math.round((at - hn) * 60).toInt())
        }
        val tomorrow = times(Dates.addDays(key, 1))["fajr"] ?: return null
        return Triple(names[0].second, tomorrow + 24, Math.round((tomorrow + 24 - hn) * 60).toInt())
    }
}
