package com.ahmed.yawmi.notify

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.ahmed.yawmi.YawmiApp

/** Puts every reminder in the phone's alarm clock, so it rings with the app closed. */
object ReminderScheduler {
    private const val PREF = "yawmi_alarms"
    private const val ACTION = "com.ahmed.yawmi.REMIND"
    private const val EXTRA_TITLE = "title"
    private const val EXTRA_BODY = "body"

    private fun pi(ctx: Context, code: Int, title: String?, body: String?): PendingIntent {
        val i = Intent(ctx, ReminderReceiver::class.java).apply {
            action = ACTION
            if (title != null) putExtra(EXTRA_TITLE, title)
            if (body != null) putExtra(EXTRA_BODY, body)
        }
        return PendingIntent.getBroadcast(
            ctx, code, i,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
    }

    fun titleOf(i: Intent): String = i.getStringExtra(EXTRA_TITLE) ?: "يومي"
    fun bodyOf(i: Intent): String = i.getStringExtra(EXTRA_BODY) ?: ""

    suspend fun scheduleAll(ctx: Context) {
        val app = ctx.applicationContext
        val db = (app as YawmiApp).db
        val am = app.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val sp = app.getSharedPreferences(PREF, Context.MODE_PRIVATE)

        sp.getStringSet("codes", emptySet())?.forEach { c ->
            val code = c.toIntOrNull() ?: return@forEach
            am.cancel(pi(app, code, null, null))
        }

        val items = Reminders.build(app, db)
        val codes = HashSet<String>()
        items.forEach { it ->
            val code = it.id.hashCode()
            val p = pi(app, code, it.title, it.body)
            val exact = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
            if (exact) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, it.at, p)
            } else {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, it.at, p)
            }
            codes.add(code.toString())
        }
        sp.edit().putStringSet("codes", codes).apply()
        com.ahmed.yawmi.widget.PrayerWidget.refresh(app)
    }
}
