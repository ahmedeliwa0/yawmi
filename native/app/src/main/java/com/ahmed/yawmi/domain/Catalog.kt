package com.ahmed.yawmi.domain

import com.ahmed.yawmi.data.HabitEntity
import com.ahmed.yawmi.data.HabitLogEntity
import org.json.JSONArray

/** The fixed lists the app shows, in the same order as the web app. */
object Catalog {
    val PR = listOf(
        "fajr" to "الفجر", "dhuhr" to "الظهر", "asr" to "العصر",
        "maghrib" to "المغرب", "isha" to "العشاء"
    )
    val WRD = listOf(
        "quran" to "ورد القرآن", "am" to "أذكار الصباح", "pm" to "أذكار المساء",
        "sl" to "أذكار النوم", "sn" to "السنن الرواتب", "du" to "الضحى", "wt" to "الوتر"
    )
    val SPC = listOf(
        "transport" to "مواصلات", "tea" to "شاي", "gum" to "لبان",
        "tissue" to "مناديل", "water" to "مياه", "other" to "أخرى"
    )

    fun spName(c: String): String = SPC.firstOrNull { it.first == c }?.second ?: "أخرى"

    fun level(score: Int): String = when {
        score >= 90 -> "ممتاز"
        score >= 70 -> "كويس"
        score >= 50 -> "مقبول"
        else -> "محتاج شغل"
    }
}

/** Habit maths: when a habit runs, its streak, and its level ladder. */
object Habits {
    data class Level(val n: String, val d: Int)

    fun levels(h: HabitEntity): List<Level> {
        val raw = h.levelsJson ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i ->
                val o = arr.getJSONObject(i)
                Level(o.optString("n"), Math.max(1, o.optInt("d", 14)))
            }
        } catch (e: Exception) {
            emptyList()
        }
    }

    fun endKey(h: HabitEntity): String? =
        if (!h.permanent && h.start != null && h.days != null) Dates.addDays(h.start, (h.days - 1).toLong()) else null

    fun active(h: HabitEntity, k: String): Boolean {
        if (h.start != null && k < h.start) return false
        val e = endKey(h)
        return !(e != null && k > e)
    }

    fun done(h: HabitEntity, logs: List<HabitLogEntity>, k: String): Boolean =
        active(h, k) && logs.any { it.habitId == h.id && it.dayKey == k }

    fun streak(h: HabitEntity, logs: List<HabitLogEntity>): Int =
        logs.filter { it.habitId == h.id }.map { it.dayKey }.toSet()
            .count { active(h, it) }

    fun best(h: HabitEntity, logs: List<HabitLogEntity>): Int {
        val ks = logs.filter { it.habitId == h.id }.map { it.dayKey }.toSet().sorted()
        var b = 0
        var c = 0
        var prev: String? = null
        for (k in ks) {
            c = if (prev != null && Dates.addDays(prev, 1) == k) c + 1 else 1
            if (c > b) b = c
            prev = k
        }
        return b
    }

    fun last30(h: HabitEntity, logs: List<HabitLogEntity>): Int {
        val tk = Dates.todayKey()
        return (0L until 30L).count { done(h, logs, Dates.addDays(tk, -it)) }
    }

    /** Which level of the ladder the habit is on, by total days done. */
    fun stage(h: HabitEntity, logs: List<HabitLogEntity>): Pair<Int, Boolean>? {
        val l = levels(h)
        if (l.isEmpty()) return null
        val t = streak(h, logs)
        var cum = 0
        for (i in l.indices) {
            if (t < cum + l[i].d) return Pair(i, false)
            cum += l[i].d
        }
        return Pair(l.size - 1, true)
    }
}
