package com.ahmed.yawmi.domain

import java.time.LocalDate
import java.util.Locale

/** Day keys, Arabic dates and the small number/clock formatters the screens use. */
object Dates {
    val WEEKDAYS = listOf("السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة")
    val MONTHS = listOf(
        "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
        "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
    )

    fun key(d: LocalDate): String = String.format(Locale.US, "%04d-%02d-%02d", d.year, d.monthValue, d.dayOfMonth)
    fun todayKey(): String = key(LocalDate.now())
    fun parse(k: String): LocalDate = LocalDate.parse(k)
    fun addDays(k: String, n: Long): String = key(parse(k).plusDays(n))

    /** Saturday is 0, like the week strip in the web app. */
    fun wdIndex(d: LocalDate): Int = when (d.dayOfWeek.value) {
        6 -> 0; 7 -> 1; 1 -> 2; 2 -> 3; 3 -> 4; 4 -> 5; else -> 6
    }

    fun longDate(k: String): String {
        val d = parse(k)
        return "${WEEKDAYS[wdIndex(d)]} ${d.dayOfMonth} ${MONTHS[d.monthValue - 1]}"
    }

    fun shortDate(k: String): String {
        val d = parse(k)
        return "${d.dayOfMonth} ${MONTHS[d.monthValue - 1]}"
    }

    fun weekStart(k: String): String = addDays(k, -wdIndex(parse(k)).toLong())
    fun weekKeys(k: String): List<String> {
        val s = weekStart(k)
        return (0L until 7L).map { addDays(s, it) }
    }

    fun p2(n: Int): String = if (n < 10) "0$n" else n.toString()

    fun hm(ms: Long): String {
        val cal = java.util.Calendar.getInstance()
        cal.timeInMillis = ms
        val h = cal.get(java.util.Calendar.HOUR_OF_DAY)
        val m = cal.get(java.util.Calendar.MINUTE)
        return "${if (h % 12 == 0) 12 else h % 12}:${p2(m)} ${if (h >= 12) "م" else "ص"}"
    }

    fun nowHM(): String {
        val cal = java.util.Calendar.getInstance()
        return p2(cal.get(java.util.Calendar.HOUR_OF_DAY)) + ":" + p2(cal.get(java.util.Calendar.MINUTE))
    }

    fun dur(ms: Long): String {
        val t = Math.max(0, Math.round(ms / 60000.0)).toInt()
        val h = t / 60
        val m = t % 60
        return if (h > 0) (if (m > 0) "$h س و$m د" else "$h س") else "$m د"
    }

    fun num(x: Double): String {
        val r = Math.round(x * 10) / 10.0
        return if (r == Math.floor(r)) r.toLong().toString() else r.toString()
    }
}
