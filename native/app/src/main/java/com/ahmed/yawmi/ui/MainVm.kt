package com.ahmed.yawmi.ui

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.ahmed.yawmi.YawmiApp
import com.ahmed.yawmi.data.DayEntity
import com.ahmed.yawmi.data.ApptEntity
import com.ahmed.yawmi.data.Auth
import com.ahmed.yawmi.data.Sync
import com.ahmed.yawmi.data.CampEntity
import com.ahmed.yawmi.data.CampRunEntity
import com.ahmed.yawmi.data.CampLogEntity
import com.ahmed.yawmi.data.ExpenseEntity
import com.ahmed.yawmi.data.GoalEntity
import com.ahmed.yawmi.data.MomentEntity
import com.ahmed.yawmi.data.NoteEntity
import com.ahmed.yawmi.data.HabitEntity
import com.ahmed.yawmi.data.HabitLogEntity
import com.ahmed.yawmi.data.Prefs
import com.ahmed.yawmi.data.SettingsEntity
import com.ahmed.yawmi.data.TaskEntity
import com.ahmed.yawmi.data.TripEntity
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.notify.ReminderScheduler
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.flow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.util.UUID

class MainVm(app: Application) : AndroidViewModel(app) {
    private val db = (app as YawmiApp).db
    private val prefs = Prefs(app)

    var route by mutableStateOf("day")
        private set
    var tab by mutableStateOf("pray")
        private set
    var dayKey by mutableStateOf(Dates.todayKey())
        private set
    var menuOpen by mutableStateOf(false)
        private set
    var exitAsk by mutableStateOf(false)
        private set
    var themeMode by mutableStateOf(prefs.themeMode)
        private set
    var account by mutableStateOf(Auth.user()?.email)
        private set
    var authBusy by mutableStateOf(false)
        private set
    var authError by mutableStateOf<String?>(null)
        private set

    // ---- navigation, WhatsApp style: back always steps one screen back ----
    fun openMenu() { menuOpen = true }
    fun closeMenu() { menuOpen = false }
    fun goTab(t: String) {
        tab = t
        route = "day"
        menuOpen = false
    }
    fun go(r: String) {
        route = r
        menuOpen = false
    }
    fun dismissExit() { exitAsk = false }
    fun setDay(k: String) { dayKey = k }
    fun shiftDay(n: Long) { dayKey = Dates.addDays(dayKey, n) }

    /** true when the back press was used up, false when the app should ask before leaving. */
    fun back(): Boolean {
        if (exitAsk) { exitAsk = false; return true }
        if (menuOpen) { menuOpen = false; return true }
        if (route != "day") { route = "day"; return true }
        if (tab != "pray") { tab = "pray"; return true }
        exitAsk = true
        return true
    }

    fun askExit() { exitAsk = true }

    // ---- reads ----
    fun dayFlow(k: String): Flow<DayEntity?> = db.dayDao().flow(k)
    fun tasks(k: String): Flow<List<TaskEntity>> = db.taskDao().flow(k)
    fun prayers(k: String): Flow<List<com.ahmed.yawmi.data.PrayerEntity>> = db.prayerDao().flow(k)
    fun prayersRange(a: String, b: String): Flow<List<com.ahmed.yawmi.data.PrayerEntity>> =
        db.prayerDao().range(a, b)
    fun wird(k: String): Flow<List<com.ahmed.yawmi.data.WirdEntity>> = db.wirdDao().flow(k)
    fun expenses(k: String): Flow<List<ExpenseEntity>> = db.expenseDao().flow(k)
    fun habits(): Flow<List<HabitEntity>> = db.habitDao().flow()
    fun habitLogs(k: String): Flow<List<HabitLogEntity>> = db.habitLogDao().flow(k)
    fun allHabitLogs(): Flow<List<HabitLogEntity>> = db.habitLogDao().all()
    fun trips(k: String): Flow<List<TripEntity>> = db.tripDao().flow(k)
    fun settings(): Flow<SettingsEntity?> = db.settingsDao().flow()
    fun notes(k: String): Flow<List<NoteEntity>> = db.noteDao().flow(k)
    fun wirdRange(a: String, b: String): Flow<List<com.ahmed.yawmi.data.WirdEntity>> = db.wirdDao().range(a, b)
    fun taskRange(a: String, b: String): Flow<List<TaskEntity>> = db.taskDao().range(a, b)
    fun expenseRange(a: String, b: String): Flow<List<ExpenseEntity>> = db.expenseDao().range(a, b)
    fun tripRange(a: String, b: String): Flow<List<TripEntity>> = db.tripDao().range(a, b)
    fun goals(): Flow<List<GoalEntity>> = db.goalDao().flow()
    fun camp(): Flow<CampEntity?> = db.campDao().flow()
    fun appts(k: String): Flow<List<ApptEntity>> = db.apptDao().flow(k)
    fun campLogs(k: String): Flow<List<CampLogEntity>> = db.campLogDao().flow(k)
    fun allCampLogs(): Flow<List<CampLogEntity>> = db.campLogDao().all()

    data class Hit(val kind: String, val dayKey: String, val text: String, val meta: String)

    var hits by mutableStateOf<List<Hit>>(emptyList())
        private set
    var searching by mutableStateOf(false)
        private set

    fun search(q0: String) {
        val q = q0.trim()
        if (q.length < 2) {
            hits = emptyList()
            searching = false
            return
        }
        searching = true
        viewModelScope.launch(Dispatchers.IO) {
            val out = ArrayList<Hit>()
            try {
                db.taskDao().search(q).forEach {
                    out.add(Hit("مهمة", it.dayKey, it.text, if (it.done) "خلصت" else "مفتوحة"))
                }
                db.noteDao().search(q).forEach {
                    out.add(Hit("ملاحظة", it.dayKey, it.text, it.at))
                }
                db.expenseDao().search(q).forEach {
                    out.add(Hit("مصروف", it.dayKey, it.note ?: "", Dates.num(it.amount) + " جنيه"))
                }
                db.goalDao().search(q).forEach {
                    out.add(Hit("هدف", it.start, it.text, if (it.doneAt != null) "اتحقق" else "شغال"))
                }
                db.apptDao().search(q).forEach {
                    out.add(Hit("موعد", it.dayKey, it.title, it.startTime))
                }
            } catch (e: Exception) {
            }
            hits = out.sortedByDescending { it.dayKey }
            searching = false
        }
    }

    // ---- writes ----
    private fun io(block: suspend () -> Unit) {
        viewModelScope.launch {
            withContext(Dispatchers.IO) { block() }
            Sync.pushSoon(getApplication(), dayKey)
        }
    }

    fun togglePrayer(name: String) = io { db.prayerDao().toggle(dayKey, name) }
    fun toggleWird(item: String) = io { db.wirdDao().toggle(dayKey, item) }
    fun toggleHabit(id: String) = io { db.habitLogDao().toggle(id, dayKey) }

    fun addTask(text: String, remindAt: String?) {
        val t = text.trim()
        if (t.isEmpty()) return
        io {
            val n = db.taskDao().count(dayKey)
            db.taskDao().upsert(
                TaskEntity(
                    id = uid("t"), dayKey = dayKey, text = t, done = false,
                    remindAt = remindAt?.ifBlank { null }, pos = n
                )
            )
        }
    }

    fun setTaskDone(id: String, done: Boolean) = io { db.taskDao().setDone(id, done) }
    fun delTask(id: String) = io { db.taskDao().delete(id) }

    fun addExpense(cat: String, amount: Double, note: String?) {
        if (amount <= 0) return
        io {
            db.expenseDao().upsert(
                ExpenseEntity(
                    id = uid("s"), dayKey = dayKey, cat = cat,
                    note = note?.trim()?.ifBlank { null }, amount = amount, at = Dates.nowHM()
                )
            )
        }
    }

    fun delExpense(id: String) = io { db.expenseDao().delete(id) }

    fun addNote(text: String) {
        val t = text.trim()
        if (t.isEmpty()) return
        io { db.noteDao().upsert(NoteEntity(uid("n"), dayKey, t, Dates.nowHM())) }
    }

    fun delNote(id: String) = io { db.noteDao().delete(id) }

    fun addGoal(text: String, deadline: String?, remindAt: String?) {
        val t = text.trim()
        if (t.isEmpty()) return
        io {
            db.goalDao().upsert(
                GoalEntity(
                    id = uid("g"), text = t, start = Dates.todayKey(),
                    deadline = deadline?.ifBlank { null }, remindAt = remindAt?.ifBlank { null }
                )
            )
            ReminderScheduler.scheduleAll(getApplication())
        }
    }

    fun toggleGoal(id: String, done: Boolean) = io {
        db.goalDao().setDone(id, if (done) Dates.todayKey() else null)
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun addStep(goalId: String, text: String) {
        val t = text.trim()
        if (t.isEmpty()) return
        io {
            val g = db.goalDao().get(goalId) ?: return@io
            val arr = try { org.json.JSONArray(g.stepsJson ?: "[]") } catch (e: Exception) { org.json.JSONArray() }
            arr.put(org.json.JSONObject().put("t", t).put("d", false))
            db.goalDao().upsert(g.copy(stepsJson = arr.toString()))
        }
    }

    fun toggleStep(goalId: String, index: Int) = io {
        val g = db.goalDao().get(goalId) ?: return@io
        val arr = try { org.json.JSONArray(g.stepsJson ?: "[]") } catch (e: Exception) { org.json.JSONArray() }
        if (index >= 0 && index < arr.length()) {
            val o = arr.getJSONObject(index)
            o.put("d", !o.optBoolean("d", false))
            arr.put(index, o)
            db.goalDao().upsert(g.copy(stepsJson = arr.toString()))
        }
    }

    fun delStep(goalId: String, index: Int) = io {
        val g = db.goalDao().get(goalId) ?: return@io
        val arr = try { org.json.JSONArray(g.stepsJson ?: "[]") } catch (e: Exception) { org.json.JSONArray() }
        if (index >= 0 && index < arr.length()) {
            val next = org.json.JSONArray()
            for (i in 0 until arr.length()) if (i != index) next.put(arr.get(i))
            db.goalDao().upsert(g.copy(stepsJson = next.toString()))
        }
    }

    fun addAppt(title: String, start: String, end: String?, remindAt: String?) {
        val t = title.trim()
        if (t.isEmpty() || start.isBlank()) return
        io {
            db.apptDao().upsert(
                ApptEntity(
                    id = uid("a"), dayKey = dayKey, title = t, startTime = start,
                    endTime = end?.ifBlank { null }, remindAt = remindAt?.ifBlank { start }
                )
            )
            ReminderScheduler.scheduleAll(getApplication())
        }
    }

    // ---- the assistant's hands: the same rows the screens write ----
    suspend fun assistantTasks(k: String): List<TaskEntity> = db.taskDao().list(k)
    suspend fun assistantAppts(k: String): List<ApptEntity> = db.apptDao().list(k)

    suspend fun assistantAddTask(k: String, text: String, time: String?) {
        val n = db.taskDao().count(k)
        db.taskDao().upsert(
            TaskEntity(id = uid("t"), dayKey = k, text = text, done = false, remindAt = time, pos = n)
        )
    }

    suspend fun assistantAddAppt(k: String, title: String, start: String) {
        db.apptDao().upsert(
            ApptEntity(id = uid("a"), dayKey = k, title = title, startTime = start, endTime = null, remindAt = start)
        )
        ReminderScheduler.scheduleAll(getApplication())
    }

    suspend fun assistantSetTaskDone(id: String, done: Boolean) = db.taskDao().setDone(id, done)
    suspend fun assistantDelTask(id: String) = db.taskDao().delete(id)
    suspend fun assistantDelAppt(id: String) = db.apptDao().delete(id)

    var syncAt by mutableStateOf(Prefs(getApplication()).lastSync)
        private set

    var counts by mutableStateOf<Map<String, Int>>(emptyMap())
        private set

    fun refreshCounts() {
        viewModelScope.launch(Dispatchers.IO) {
            counts = mapOf(
                "days" to db.dayDao().allKeys().size,
                "tasks" to db.taskDao().search("").size,
                "goals" to db.goalDao().search("").size,
                "expenses" to db.expenseDao().search("").size,
                "habits" to db.habitDao().flow().first().size,
                "trips" to db.tripDao().range("0000-01-01", "9999-12-31").first().size,
                "appts" to db.apptDao().upcoming("0000-01-01").size,
                "moments" to db.momentDao().all().first().size
            )
        }
    }

    fun syncNow() {
        Sync.start(getApplication())
        val p = Prefs(getApplication())
        p.lastSync = System.currentTimeMillis()
        syncAt = p.lastSync
        refreshCounts()
    }

    fun feeds(): List<com.ahmed.yawmi.data.IcsFeeds.Row> = com.ahmed.yawmi.data.IcsFeeds.read(Prefs(getApplication()))

    private fun writeFeeds(list: List<com.ahmed.yawmi.data.IcsFeeds.Row>) = com.ahmed.yawmi.data.IcsFeeds.write(Prefs(getApplication()), list)

    /** Imports a calendar from a link or pasted text; returns how many appointments landed. */
    suspend fun importCalendar(name: String, url: String?, text: String?): Int = withContext(Dispatchers.IO) {
        val raw = text?.takeIf { it.isNotBlank() }
            ?: url?.let { com.ahmed.yawmi.domain.Ics.fetchRaw(it) } ?: ""
        val items = com.ahmed.yawmi.domain.Ics.parse(raw)
        if (items.isEmpty()) return@withContext 0
        val id = uid("f")
        items.forEach { item ->
            db.apptDao().upsert(
                ApptEntity(
                    id = uid("a"), dayKey = item.day, title = item.title,
                    startTime = item.time ?: "09:00", endTime = null,
                    remindAt = item.time, src = id
                )
            )
        }
        ReminderScheduler.scheduleAll(getApplication())
        val list = feeds().filter { it.url != url } + com.ahmed.yawmi.data.IcsFeeds.Row(
            id = id, name = name.ifBlank { "تقويم" }, url = url ?: "",
            at = System.currentTimeMillis(), n = items.size
        )
        writeFeeds(list)
        items.size
    }

    suspend fun refreshFeed(feed: com.ahmed.yawmi.data.IcsFeeds.Row): Int = withContext(Dispatchers.IO) {
        if (feed.url.isBlank()) return@withContext 0
        val items = com.ahmed.yawmi.domain.Ics.parse(com.ahmed.yawmi.domain.Ics.fetchRaw(feed.url))
        if (items.isEmpty()) return@withContext 0
        db.apptDao().deleteBySrc(feed.id)
        items.forEach { item ->
            db.apptDao().upsert(
                ApptEntity(
                    id = uid("a"), dayKey = item.day, title = item.title,
                    startTime = item.time ?: "09:00", endTime = null,
                    remindAt = item.time, src = feed.id
                )
            )
        }
        ReminderScheduler.scheduleAll(getApplication())
        writeFeeds(feeds().map { if (it.id == feed.id) it.copy(at = System.currentTimeMillis(), n = items.size) else it })
        items.size
    }

    suspend fun deleteFeed(feed: com.ahmed.yawmi.data.IcsFeeds.Row) = withContext(Dispatchers.IO) {
        db.apptDao().deleteBySrc(feed.id)
        ReminderScheduler.scheduleAll(getApplication())
        writeFeeds(feeds().filter { it.id != feed.id })
    }

    fun moments(): Flow<List<MomentEntity>> = db.momentDao().all()

    fun addMoment(dayKey: String, file: String, note: String?) = io {
        db.momentDao().upsert(
            MomentEntity(
                id = uid("m"), dayKey = dayKey,
                at = Dates.hm(System.currentTimeMillis()),
                note = note?.trim()?.ifBlank { null },
                file = file, createdAt = System.currentTimeMillis()
            )
        )
    }

    fun delMoment(id: String, file: String) = io {
        db.momentDao().delete(id)
        try { java.io.File(file).delete() } catch (e: Exception) { }
    }

    fun delAppt(id: String) = io {
        db.apptDao().delete(id)
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun saveCamp(name: String, days: Int, start: String, remindAt: String?) = io {
        val old = db.campDao().get()
        db.campDao().upsert(
            CampEntity(
                name = name.trim().ifBlank { "المعسكر" },
                start = start,
                days = days.coerceIn(1, 365),
                remindAt = remindAt?.ifBlank { null },
                goalsJson = old?.goalsJson,
                big = old?.big
            )
        )
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun delCamp() = io {
        db.campDao().clear()
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun campRuns(): Flow<List<CampRunEntity>> = db.campRunDao().flow()

    /** Ends the camp: its numbers go to the history card before the row is cleared. */
    fun endCamp(progress: Int, summary: String) = io {
        val c = db.campDao().get() ?: return@io
        val end = com.ahmed.yawmi.domain.Camp.endKey(c)
        val today = Dates.todayKey()
        db.campRunDao().upsert(
            CampRunEntity(
                id = uid("cr"), name = c.name, start = c.start, end = end,
                len = com.ahmed.yawmi.domain.Camp.dayNo(c, if (today < end) today else end)
                    .coerceIn(1, c.days),
                days = c.days, progress = progress, big = c.big,
                goalsJson = c.goalsJson, summary = summary,
                savedAt = System.currentTimeMillis()
            )
        )
        db.campDao().clear()
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun delCampRun(id: String) = io { db.campRunDao().delete(id) }

    fun setCampBig(text: String) = io {
        val c = db.campDao().get() ?: return@io
        db.campDao().upsert(c.copy(big = text.trim().ifBlank { null }))
    }

    fun addCampGoal(text: String) {
        val t = text.trim()
        if (t.isEmpty()) return
        io {
            val c = db.campDao().get() ?: return@io
            db.campDao().upsert(c.copy(goalsJson = com.ahmed.yawmi.domain.Camp.withGoal(c.goalsJson, t)))
        }
    }

    fun delCampGoal(id: String) = io {
        val c = db.campDao().get() ?: return@io
        db.campDao().upsert(c.copy(goalsJson = com.ahmed.yawmi.domain.Camp.withoutGoal(c.goalsJson, id)))
    }

    fun toggleCampGoal(goalId: String) = io { db.campLogDao().toggle(dayKey, goalId) }

    fun delGoal(id: String) = io {
        db.goalDao().delete(id)
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun setCash(v: Double?) = io {
        db.dayDao().ensure(DayEntity(dayKey))
        db.dayDao().setCash(dayKey, v, System.currentTimeMillis())
    }

    fun setReview(e: Int?, m: Int?, f: Int?) = io {
        db.dayDao().ensure(DayEntity(dayKey))
        db.dayDao().setRv(dayKey, e, m, f, System.currentTimeMillis())
    }

    fun dayFlowRange(from: String, to: String): Flow<List<DayEntity>> = db.dayDao().range(from, to)

    fun addTrip(km: Double, minutes: Int) {
        if (km <= 0) return
        io {
            val now = java.util.Calendar.getInstance()
            val end = Dates.p2(now.get(java.util.Calendar.HOUR_OF_DAY)) + ":" +
                Dates.p2(now.get(java.util.Calendar.MINUTE))
            now.add(java.util.Calendar.MINUTE, -minutes)
            val start = Dates.p2(now.get(java.util.Calendar.HOUR_OF_DAY)) + ":" +
                Dates.p2(now.get(java.util.Calendar.MINUTE))
            db.tripDao().upsert(
                TripEntity(id = uid("r"), dayKey = dayKey, km = km, minutes = minutes, startAt = start, endAt = end)
            )
        }
    }

    fun delTrip(id: String) = io { db.tripDao().delete(id) }

    fun saveHabit(h: HabitEntity) = io {
        db.habitDao().upsert(h)
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun delHabit(id: String) = io {
        db.habitDao().delete(id)
        ReminderScheduler.scheduleAll(getApplication())
    }

    /** Puts every reminder back in the phone's alarm clock. */
    fun reschedule() {
        val app = getApplication<Application>()
        viewModelScope.launch(Dispatchers.IO) {
            try {
                ReminderScheduler.scheduleAll(app)
            } catch (e: Exception) {
            }
        }
    }

    fun setWirdTime(item: String, time: String) = io {
        val cur = db.settingsDao().get() ?: SettingsEntity()
        val o = try { JSONObject(cur.wirdTimesJson) } catch (e: Exception) { JSONObject() }
        if (time.isBlank()) o.remove(item) else o.put(item, time)
        db.settingsDao().upsert(cur.copy(wirdTimesJson = o.toString()))
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun setPrayGoal(n: Int) = io {
        val cur = db.settingsDao().get() ?: SettingsEntity()
        db.settingsDao().upsert(cur.copy(prayGoal = n.coerceIn(1, 5)))
        ReminderScheduler.scheduleAll(getApplication())
    }

    fun signIn(email: String, pass: String) {
        if (email.isBlank() || pass.isBlank()) {
            authError = "اكتب الإيميل والباسورد"
            return
        }
        authBusy = true
        authError = null
        viewModelScope.launch {
            val r = Auth.signIn(email, pass)
            authBusy = false
            r.fold(
                onSuccess = { account = it.email; authError = null; Sync.start(getApplication()) },
                onFailure = { authError = authMessage(it) }
            )
        }
    }

    fun signUp(email: String, pass: String) {
        if (email.isBlank() || pass.isBlank()) {
            authError = "اكتب الإيميل والباسورد"
            return
        }
        authBusy = true
        authError = null
        viewModelScope.launch {
            val r = Auth.signUp(email, pass)
            authBusy = false
            r.fold(
                onSuccess = { account = it.email; authError = null; Sync.start(getApplication()) },
                onFailure = { authError = authMessage(it) }
            )
        }
    }

    fun signOutNow() {
        Auth.signOut()
        account = null
    }

    private fun authMessage(e: Throwable): String {
        val code = (e as? com.google.firebase.auth.FirebaseAuthException)?.errorCode ?: ""
        return when (code) {
            "ERROR_INVALID_EMAIL" -> "الإيميل مش صح"
            "ERROR_WRONG_PASSWORD", "ERROR_INVALID_CREDENTIAL" -> "الإيميل أو الباسورد غلط"
            "ERROR_USER_NOT_FOUND" -> "مفيش حساب بالإيميل ده"
            "ERROR_EMAIL_ALREADY_IN_USE" -> "الإيميل ده متسجل قبل كده"
            "ERROR_WEAK_PASSWORD" -> "الباسورد قصير، ٦ حروف على الأقل"
            "ERROR_NETWORK_REQUEST_FAILED" -> "مفيش نت"
            else -> e.message ?: "حصلت مشكلة"
        }
    }

    fun setTheme(mode: Int) {
        themeMode = mode
        prefs.themeMode = mode
    }

    private fun uid(p: String): String =
        p + System.currentTimeMillis().toString(36) + UUID.randomUUID().toString().take(4)
}
