package com.ahmed.yawmi.domain

import android.content.ContentUris
import android.content.ContentValues
import android.content.Context
import android.provider.CalendarContract
import java.io.BufferedReader
import java.io.InputStreamReader
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.Locale

/** The phone calendar, read and written the way the web app's calendar tab does it. */
object DeviceCal {
    data class Ev(val id: Long, val title: String, val start: Long, val end: Long)

    fun canRead(ctx: Context) = ctx.checkSelfPermission(android.Manifest.permission.READ_CALENDAR) ==
        android.content.pm.PackageManager.PERMISSION_GRANTED

    fun canWrite(ctx: Context) = ctx.checkSelfPermission(android.Manifest.permission.WRITE_CALENDAR) ==
        android.content.pm.PackageManager.PERMISSION_GRANTED

    /** Every instance between two instants, repeating events included. */
    fun events(ctx: Context, fromMs: Long, toMs: Long): List<Ev> {
        val out = ArrayList<Ev>()
        if (!canRead(ctx)) return out
        val uri = CalendarContract.Instances.CONTENT_URI.buildUpon()
            .appendPath(fromMs.toString())
            .appendPath(toMs.toString())
            .build()
        val cols = arrayOf(
            CalendarContract.Instances.EVENT_ID,
            CalendarContract.Instances.TITLE,
            CalendarContract.Instances.BEGIN,
            CalendarContract.Instances.END
        )
        try {
            ctx.contentResolver.query(uri, cols, null, null, CalendarContract.Instances.BEGIN)?.use { c ->
                while (c.moveToNext()) {
                    out.add(
                        Ev(
                            id = c.getLong(0),
                            title = c.getString(1) ?: "",
                            start = c.getLong(2),
                            end = c.getLong(3)
                        )
                    )
                }
            }
        } catch (e: Exception) {
            // a phone with no calendar provider just returns nothing
        }
        return out
    }

    private fun writableCalendar(ctx: Context): Long? {
        val uri = CalendarContract.Calendars.CONTENT_URI
        val cols = arrayOf(CalendarContract.Calendars._ID, CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL)
        try {
            ctx.contentResolver.query(uri, cols, null, null, null)?.use { c ->
                while (c.moveToNext()) {
                    if (c.getInt(1) >= CalendarContract.Calendars.CAL_ACCESS_CONTRIBUTOR) return c.getLong(0)
                }
            }
        } catch (e: Exception) {
        }
        return null
    }

    fun addEvent(ctx: Context, title: String, startMs: Long, endMs: Long): Boolean {
        if (!canWrite(ctx)) return false
        val cal = writableCalendar(ctx) ?: return false
        val values = ContentValues().apply {
            put(CalendarContract.Events.DTSTART, startMs)
            put(CalendarContract.Events.DTEND, if (endMs > startMs) endMs else startMs + 30 * 60 * 1000L)
            put(CalendarContract.Events.TITLE, title)
            put(CalendarContract.Events.CALENDAR_ID, cal)
            put(CalendarContract.Events.EVENT_TIMEZONE, java.util.TimeZone.getDefault().id)
        }
        return try {
            ctx.contentResolver.insert(CalendarContract.Events.CONTENT_URI, values) != null
        } catch (e: Exception) {
            false
        }
    }

    fun deleteEvent(ctx: Context, id: Long): Boolean {
        if (!canWrite(ctx)) return false
        val uri = ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, id)
        return try {
            ctx.contentResolver.delete(uri, null, null) > 0
        } catch (e: Exception) {
            false
        }
    }
}

/** The Moodle calendar feed: a plain ICS file behind a URL, read without any account. */
object Ics {
    data class Item(val title: String, val day: String, val time: String?)

    fun fetch(url: String): List<Item> = parse(fetchRaw(url))

    /** The file itself, so one reader serves the link, the file and the pasted text. */
    fun fetchRaw(url: String): String = try {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 20000
        conn.readTimeout = 30000
        conn.setRequestProperty("User-Agent", "yawmi")
        BufferedReader(InputStreamReader(conn.inputStream)).use { it.readText() }
    } catch (e: Exception) {
        ""
    }

    fun parse(raw: String): List<Item> {
        val lines = ArrayList<String>()
        raw.split("\r\n", "\n").forEach { line ->
            if ((line.startsWith(" ") || line.startsWith("\t")) && lines.isNotEmpty()) {
                lines[lines.size - 1] = lines[lines.size - 1] + line.trim()
            } else lines.add(line)
        }
        val out = ArrayList<Item>()
        var title: String? = null
        var start: String? = null
        fun flush() {
            val d = start ?: return
            val day = d.take(8)
            if (day.length == 8 && day.all { it.isDigit() }) {
                val key = "${day.substring(0, 4)}-${day.substring(4, 6)}-${day.substring(6, 8)}"
                val time = if (d.length >= 13 && d[8] == 'T') {
                    d.substring(9, 11) + ":" + d.substring(11, 13)
                } else null
                out.add(Item(title?.trim().orEmpty().ifBlank { "موعد" }, key, time))
            }
        }
        lines.forEach { line ->
            when {
                line.startsWith("BEGIN:VEVENT") -> {
                    title = null; start = null
                }
                line.startsWith("SUMMARY") -> title = line.substringAfter(':').trim()
                line.startsWith("DTSTART") -> start = line.substringAfter(':').trim()
                line.startsWith("END:VEVENT") -> flush()
            }
        }
        return out
    }

    fun stamp(day: String, time: String?): Long {
        val fmt = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US)
        val d = try {
            fmt.parse(day + " " + (time ?: "09:00"))
        } catch (e: Exception) {
            null
        }
        return d?.time ?: System.currentTimeMillis()
    }
}
