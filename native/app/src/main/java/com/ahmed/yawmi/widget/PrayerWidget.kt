package com.ahmed.yawmi.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import com.ahmed.yawmi.MainActivity
import com.ahmed.yawmi.R
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.domain.Prayer

/** The home-screen widget: the next prayer and its time, updated with the app and every half hour. */
class PrayerWidget : AppWidgetProvider() {

    override fun onUpdate(ctx: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { id -> manager.updateAppWidget(id, build(ctx)) }
    }

    companion object {
        fun build(ctx: Context): RemoteViews {
            val views = RemoteViews(ctx.packageName, R.layout.widget_prayer)
            val next = Prayer.next(Dates.todayKey(), Catalog.PR)
            if (next == null) {
                views.setTextViewText(R.id.wLabel, "الصلاة الجاية")
                views.setTextViewText(R.id.wName, "—")
                views.setTextViewText(R.id.wTime, "")
            } else {
                val left = if (next.third >= 60) "${next.third / 60} س ${next.third % 60} د" else "${next.third} د"
                views.setTextViewText(R.id.wLabel, "الصلاة الجاية · بعد $left")
                views.setTextViewText(R.id.wName, next.first)
                views.setTextViewText(R.id.wTime, Prayer.fmt(next.second) + " · مطاي")
            }
            val open = PendingIntent.getActivity(
                ctx, 0,
                Intent(ctx, MainActivity::class.java),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            views.setOnClickPendingIntent(R.id.wName, open)
            views.setOnClickPendingIntent(R.id.wTime, open)
            return views
        }

        fun refresh(ctx: Context) {
            val manager = AppWidgetManager.getInstance(ctx)
            val ids = manager.getAppWidgetIds(ComponentName(ctx, PrayerWidget::class.java))
            if (ids.isEmpty()) return
            ids.forEach { id -> manager.updateAppWidget(id, build(ctx)) }
        }
    }
}
