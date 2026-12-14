package com.ahmed.yawmi.notify

import android.content.Context
import com.ahmed.yawmi.data.AppDatabase
import com.ahmed.yawmi.data.ApptEntity
import com.ahmed.yawmi.data.CampEntity
import com.ahmed.yawmi.data.GoalEntity
import com.ahmed.yawmi.data.SettingsEntity
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.domain.Habits
import com.ahmed.yawmi.domain.Prayer
import org.json.JSONObject
import java.time.LocalDate
import java.util.Calendar

/** Everything the phone should buzz for, built from the data on the device. */
object Reminders {
    data class Item(val id: String, val at: Long, val title: String, val body: String)

    private fun atMillis(k: String, hours: Double): Long {
        val d = LocalDate.parse(k)
        val cal = Calendar.getInstance()
        cal.set(d.year, d.monthValue - 1, d.dayOfMonth, 0, 0, 0)
        cal.set(Calendar.MILLISECOND, 0)
        return cal.timeInMillis + (hours * 3600000.0).toLong()
    }

    private fun atHM(k: String, hm: String): Long? {
        val p = hm.split(":")
        if (p.size != 2) return null
        val h = p[0].toIntOrNull() ?: return null
        val m = p[1].toIntOrNull() ?: return null
        if (h !in 0..23 || m !in 0..59) return null
        return atMillis(k, h + m / 60.0)
    }

    private fun wirdTimes(json: String?): Map<String, String> {
        val out = HashMap<String, String>()
        try {
            val o = JSONObject(json ?: "{}")
            o.keys().forEach { key ->
                val v = o.optString(key)
                if (v.isNotBlank()) out[key] = v
            }
        } catch (e: Exception) {
        }
        return out
    }

    suspend fun build(ctx: Context, db: AppDatabase): List<Item> {
        val out = ArrayList<Item>()
        val today = Dates.todayKey()
        val s: SettingsEntity = db.settingsDao().get() ?: SettingsEntity()
        val wt = wirdTimes(s.wirdTimesJson)
        val habits = db.habitDao().list()
        val now = System.currentTimeMillis()

        for (i in 0..2) {
            val k = Dates.addDays(today, i.toLong())
            Catalog.WRD.forEach { w ->
                val t = wt[w.first] ?: return@forEach
                val at = atHM(k, t) ?: return@forEach
                if (at <= now) return@forEach
                val done = db.wirdDao().get(k, w.first)?.done == true
                if (done) return@forEach
                out.add(Item("wird:$k:${w.first}", at, "📖 ${w.second}", "تذكير الورد والأذكار"))
            }
        }

        val appts: List<ApptEntity> = db.apptDao().upcoming(today)
        appts.forEach { a ->
            val at = atHM(a.dayKey, a.remindAt ?: a.startTime) ?: return@forEach
            if (at <= now) return@forEach
            out.add(Item("appt:${a.id}", at, "📅 " + a.title, a.startTime + (a.endTime?.let { " ← $it" } ?: "")))
        }

        val camp: CampEntity? = db.campDao().get()
        if (camp != null && camp.remindAt != null) {
            for (i in 0..6) {
                val k = Dates.addDays(today, i.toLong())
                if (!com.ahmed.yawmi.domain.Camp.active(camp, k)) continue
                val at = atHM(k, camp.remindAt) ?: continue
                if (at <= now) continue
                val n = com.ahmed.yawmi.domain.Camp.dayNo(camp, k)
                out.add(Item("camp:$k", at, "🏕️ " + camp.name, "يوم $n من ${camp.days}"))
            }
        }

        val goals: List<GoalEntity> = db.goalDao().list()
        goals.forEach { g ->
            val hm = g.remindAt ?: return@forEach
            if (g.doneAt != null) return@forEach
            for (i in 0..6) {
                val k = Dates.addDays(today, i.toLong())
                val at = atHM(k, hm) ?: continue
                if (at <= now) continue
                out.add(Item("goal:${g.id}:$k", at, "✨ " + g.text, "هدف Glow up"))
            }
        }

        val tasks = db.taskDao().pending(today, Dates.addDays(today, 2))
        tasks.forEach { t ->
            val hm = t.remindAt ?: return@forEach
            val at = atHM(t.dayKey, hm) ?: return@forEach
            if (at <= now) return@forEach
            out.add(Item("task:${t.id}", at, "⏰ " + t.text, "تذكير مهمة"))
        }

        habits.forEach { h ->
            val t = h.remindAt ?: return@forEach
            if (t.isBlank()) return@forEach
            val end = Habits.endKey(h)
            for (i in 0..6) {
                val k = Dates.addDays(today, i.toLong())
                if (!Habits.active(h, k)) continue
                if (end != null && k > end) continue
                val at = atHM(k, t) ?: continue
                if (at <= now) continue
                out.add(
                    Item(
                        "habit:${h.id}:$k", at,
                        (if (h.quit) "🚫 " else "🔁 ") + h.text,
                        if (h.quit) "تذكير: كمّل امتناعك" else "تذكير عادة"
                    )
                )
            }
        }
        return out
    }
}
