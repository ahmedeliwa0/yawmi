package com.ahmed.yawmi.data

import android.content.Context
import com.ahmed.yawmi.YawmiApp
import com.ahmed.yawmi.domain.Camp
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Habits
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.SetOptions
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await
import org.json.JSONArray
import org.json.JSONObject

/**
 * The same documents the web app keeps: collection data/users/{uid}, one document per day
 * (d-YYYY-MM-DD), one for the goals and one for the state. So his old data lands here as is.
 */
object Sync {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val timers = HashMap<String, Job>()

    private fun col(): com.google.firebase.firestore.CollectionReference? {
        val uid = FirebaseAuth.getInstance().currentUser?.uid ?: return null
        return FirebaseFirestore.getInstance().collection("data/users/$uid")
    }

    fun start(ctx: Context) {
        scope.launch {
            try {
                pull(ctx)
            } catch (e: Exception) {
            }
            try {
                pushAll(ctx)
            } catch (e: Exception) {
            }
        }
    }

    /** Debounced: the last change wins, and a burst of taps is one write. */
    fun pushSoon(ctx: Context, dayKey: String?) {
        val app = ctx.applicationContext
        val key = dayKey ?: "goals"
        timers[key]?.cancel()
        timers[key] = scope.launch {
            delay(1200)
            try {
                if (dayKey != null) pushDay(app, dayKey) else pushGoals(app)
            } catch (e: Exception) {
            }
        }
    }

    suspend fun pull(ctx: Context) {
        val c = col() ?: return
        val db = (ctx.applicationContext as YawmiApp).db
        val snap = c.get().await()
        for (doc in snap.documents) {
            val id = doc.id
            val data = doc.data ?: continue
            when {
                id.startsWith("d-") -> applyDay(db, id.substring(2), data)
                id == "goals" -> applyGoals(db, data)
            }
        }
    }

    private suspend fun pushAll(ctx: Context) {
        val c = col() ?: return
        val db = (ctx.applicationContext as YawmiApp).db
        val days = db.dayDao().allKeys()
        days.forEach { k -> pushDay(ctx, k) }
        pushGoals(ctx)
    }

    suspend fun pushDay(ctx: Context, k: String) {
        val c = col() ?: return
        val db = (ctx.applicationContext as YawmiApp).db
        val day = db.dayDao().get(k)
        val tasks = db.taskDao().list(k)
        val notes = db.noteDao().list(k)
        val expenses = db.expenseDao().list(k)
        val trips = db.tripDao().list(k)
        val prayers = db.prayerDao().list(k)
        val wird = db.wirdDao().list(k)
        val appts = db.apptDao().list(k)
        val campLogs = db.campLogDao().list(k)
        val habitLogs = db.habitLogDao().list(k)

        val pray = HashMap<String, Boolean>()
        prayers.forEach { pray[it.name] = it.done }
        val wd = HashMap<String, Boolean>()
        wird.forEach { wd[it.item] = it.done }
        val hb = HashMap<String, Boolean>()
        habitLogs.forEach { hb[it.habitId] = true }
        val cg = HashMap<String, Boolean>()
        campLogs.forEach { cg[it.goalId] = true }

        val doc = hashMapOf<String, Any?>(
            "u" to System.currentTimeMillis(),
            "tasks" to tasks.map { mapOf("id" to it.id, "t" to it.text, "d" to it.done, "r" to it.remindAt) },
            "notes" to notes.map { mapOf("id" to it.id, "t" to it.text, "at" to it.at) },
            "expenses" to expenses.map {
                mapOf("id" to it.id, "c" to it.cat, "a" to it.amount, "n" to it.note, "at" to it.at)
            },
            "bike" to trips.map {
                mapOf("id" to it.id, "km" to it.km, "m" to it.minutes, "s" to it.startAt, "e" to it.endAt)
            },
            "evs" to appts.map {
                mapOf("id" to it.id, "t" to it.title, "s" to it.startTime, "e" to it.endTime)
            },
            "cash" to day?.cash,
            "pray" to pray,
            "wd" to wd,
            "hb" to hb,
            "cg" to cg
        )
        c.document("d-$k").set(doc).await()
    }

    suspend fun pushGoals(ctx: Context) {
        val c = col() ?: return
        val db = (ctx.applicationContext as YawmiApp).db
        val habits = db.habitDao().list()
        val camp = db.campDao().get()
        val settings = db.settingsDao().get() ?: SettingsEntity()
        val doc = hashMapOf<String, Any?>(
            "u" to System.currentTimeMillis(),
            "pray" to settings.prayGoal,
            "taskRate" to settings.taskRate,
            "habs" to habits.map {
                mapOf(
                    "id" to it.id, "t" to it.text, "q" to it.quit, "perm" to it.permanent,
                    "s" to it.start, "n" to it.days, "r" to it.remindAt, "lv" to levelsOf(it)
                )
            },
            "camp" to camp?.let {
                mapOf("n" to it.name, "s" to it.start, "d" to it.days, "r" to it.remindAt, "gs" to campGoalsOf(it))
            },
            "wr" to wirdTimesOf(settings.wirdTimesJson)
        )
        c.document("goals").set(doc, SetOptions.merge()).await()
    }

    private fun levelsOf(h: HabitEntity): List<Map<String, Any>> =
        Habits.levels(h).map { mapOf("n" to it.n, "d" to it.d) }

    private fun campGoalsOf(c: CampEntity): List<Map<String, Any>> =
        Camp.goals(c.goalsJson).map { mapOf("id" to it.id, "t" to it.t) }

    private fun wirdTimesOf(json: String?): Map<String, String> {
        val out = HashMap<String, String>()
        try {
            val o = JSONObject(json ?: "{}")
            o.keys().forEach { k -> out[k] = o.optString(k) }
        } catch (e: Exception) {
        }
        return out
    }

    private suspend fun applyDay(db: AppDatabase, k: String, data: Map<String, Any?>) {
        val local = db.dayDao().get(k)
        val remoteU = (data["u"] as? Number)?.toLong() ?: 0L
        if (local != null && local.updatedAt > remoteU) return

        db.dayDao().ensure(DayEntity(k))
        db.dayDao().setCash(k, (data["cash"] as? Number)?.toDouble(), remoteU)

        db.taskDao().clear(k)
        (data["tasks"] as? List<*>)?.forEachIndexed { i, raw ->
            val m = raw as? Map<*, *> ?: return@forEachIndexed
            db.taskDao().upsert(
                TaskEntity(
                    id = m["id"] as? String ?: "t$i$k",
                    dayKey = k,
                    text = (m["t"] as? String) ?: "",
                    done = m["d"] == true,
                    remindAt = m["r"] as? String,
                    pos = i
                )
            )
        }

        db.noteDao().clear(k)
        (data["notes"] as? List<*>)?.forEachIndexed { i, raw ->
            val m = raw as? Map<*, *> ?: return@forEachIndexed
            db.noteDao().upsert(
                NoteEntity(
                    id = m["id"] as? String ?: "n$i$k", dayKey = k,
                    text = (m["t"] as? String) ?: "", at = (m["at"] as? String) ?: ""
                )
            )
        }

        db.expenseDao().clear(k)
        (data["expenses"] as? List<*>)?.forEachIndexed { i, raw ->
            val m = raw as? Map<*, *> ?: return@forEachIndexed
            db.expenseDao().upsert(
                ExpenseEntity(
                    id = m["id"] as? String ?: "s$i$k", dayKey = k,
                    cat = (m["c"] as? String) ?: "other",
                    note = m["n"] as? String,
                    amount = (m["a"] as? Number)?.toDouble() ?: 0.0,
                    at = (m["at"] as? String) ?: ""
                )
            )
        }

        db.tripDao().clear(k)
        (data["bike"] as? List<*>)?.forEachIndexed { i, raw ->
            val m = raw as? Map<*, *> ?: return@forEachIndexed
            db.tripDao().upsert(
                TripEntity(
                    id = m["id"] as? String ?: "r$i$k", dayKey = k,
                    km = (m["km"] as? Number)?.toDouble() ?: 0.0,
                    minutes = (m["m"] as? Number)?.toInt() ?: 0,
                    startAt = (m["s"] as? String) ?: "", endAt = (m["e"] as? String) ?: ""
                )
            )
        }

        db.apptDao().clear(k)
        (data["evs"] as? List<*>)?.forEachIndexed { i, raw ->
            val m = raw as? Map<*, *> ?: return@forEachIndexed
            db.apptDao().upsert(
                ApptEntity(
                    id = m["id"] as? String ?: "a$i$k", dayKey = k,
                    title = (m["t"] as? String) ?: "",
                    startTime = (m["s"] as? String) ?: "",
                    endTime = m["e"] as? String
                )
            )
        }

        (data["pray"] as? Map<*, *>)?.forEach { (name, v) ->
            if (name is String) db.prayerDao().upsert(PrayerEntity(k, name, v == true))
        }
        (data["wd"] as? Map<*, *>)?.forEach { (item, v) ->
            if (item is String) db.wirdDao().upsert(WirdEntity(k, item, v == true))
        }
        (data["hb"] as? Map<*, *>)?.forEach { (id, v) ->
            if (id is String && v == true) db.habitLogDao().insert(HabitLogEntity(id, k))
        }
        (data["cg"] as? Map<*, *>)?.forEach { (id, v) ->
            if (id is String && v == true) db.campLogDao().insert(CampLogEntity(k, id))
        }
    }

    private suspend fun applyGoals(db: AppDatabase, data: Map<String, Any?>) {
        (data["habs"] as? List<*>)?.forEach { raw ->
            val m = raw as? Map<*, *> ?: return@forEach
            val id = m["id"] as? String ?: return@forEach
            val lv = (m["lv"] as? List<*>)?.mapNotNull { it as? Map<*, *> }?.map {
                mapOf("n" to (it["n"] as? String ?: ""), "d" to ((it["d"] as? Number)?.toInt() ?: 14))
            }
            val levelsJson = lv?.let {
                val arr = JSONArray()
                it.forEach { e -> arr.put(JSONObject().put("n", e["n"]).put("d", e["d"])) }
                arr.toString()
            }
            db.habitDao().upsert(
                HabitEntity(
                    id = id,
                    text = (m["t"] as? String) ?: "",
                    quit = m["q"] == true,
                    permanent = m["perm"] != false,
                    start = m["s"] as? String,
                    days = (m["n"] as? Number)?.toInt(),
                    remindAt = m["r"] as? String,
                    levelsJson = levelsJson,
                    createdAt = (m["id"] as? String)?.hashCode()?.toLong() ?: 0L
                )
            )
        }
        (data["camp"] as? Map<*, *>)?.let { m ->
            val start = m["s"] as? String
            val days = (m["d"] as? Number)?.toInt() ?: 0
            if (start != null && days > 0) {
                val gs = (m["gs"] as? List<*>)?.mapNotNull { it as? Map<*, *> }?.map {
                    mapOf("id" to (it["id"] as? String ?: ""), "t" to (it["t"] as? String ?: ""))
                }
                val arr = JSONArray()
                gs?.forEach { e -> arr.put(JSONObject().put("id", e["id"]).put("t", e["t"])) }
                db.campDao().upsert(
                    CampEntity(
                        name = (m["n"] as? String) ?: "المعسكر",
                        start = start,
                        days = days,
                        remindAt = m["r"] as? String,
                        goalsJson = arr.toString()
                    )
                )
            }
        }
        (data["wr"] as? Map<*, *>)?.let { m ->
            val o = JSONObject()
            m.forEach { (k, v) -> if (k is String && v is String) o.put(k, v) }
            val cur = db.settingsDao().get() ?: SettingsEntity()
            db.settingsDao().upsert(cur.copy(wirdTimesJson = o.toString()))
        }
    }
}
