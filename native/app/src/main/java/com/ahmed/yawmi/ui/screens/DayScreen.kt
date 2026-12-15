package com.ahmed.yawmi.ui.screens

import android.Manifest
import android.app.TimePickerDialog
import android.content.Context
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.ApptEntity
import com.ahmed.yawmi.data.ExpenseEntity
import com.ahmed.yawmi.data.HabitEntity
import com.ahmed.yawmi.data.NoteEntity
import com.ahmed.yawmi.data.HabitLogEntity
import com.ahmed.yawmi.data.PrayerEntity
import com.ahmed.yawmi.data.SettingsEntity
import com.ahmed.yawmi.data.TaskEntity
import com.ahmed.yawmi.data.TripEntity
import com.ahmed.yawmi.data.WirdEntity
import com.ahmed.yawmi.domain.Camp
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.domain.Habits
import com.ahmed.yawmi.domain.Prayer
import com.ahmed.yawmi.ui.Chip
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Label
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.Tick
import com.ahmed.yawmi.ui.Track
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.trip.TripService
import com.ahmed.yawmi.trip.TripTracker
import com.ahmed.yawmi.ui.theme.DisplayFont
import com.ahmed.yawmi.ui.theme.LocalPal
import kotlinx.coroutines.delay
import org.json.JSONObject
import kotlin.math.roundToInt

private val TABS = listOf(
    "pray" to "الصلاة",
    "tasks" to "المهام",
    "habits" to "العادات",
    "spend" to "المصروفات",
    "trips" to "الرحلات"
)

@Composable
fun DayScreen(vm: MainVm) {
    val p = LocalPal.current
    val k = vm.dayKey
    val day by remember(k) { vm.dayFlow(k) }.collectAsState(initial = null)
    val tasks by remember(k) { vm.tasks(k) }.collectAsState(initial = emptyList())
    val prayers by remember(k) { vm.prayers(k) }.collectAsState(initial = emptyList())
    val wird by remember(k) { vm.wird(k) }.collectAsState(initial = emptyList())
    val expenses by remember(k) { vm.expenses(k) }.collectAsState(initial = emptyList())
    val trips by remember(k) { vm.trips(k) }.collectAsState(initial = emptyList())
    val notes by remember(k) { vm.notes(k) }.collectAsState(initial = emptyList())
    val appts by remember(k) { vm.appts(k) }.collectAsState(initial = emptyList())
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val logs by remember(k) { vm.habitLogs(k) }.collectAsState(initial = emptyList())
    val settings by remember { vm.settings() }.collectAsState(initial = null)
    val wk = remember(k) { Dates.weekKeys(k) }
    val weekPrayers by remember(k) { vm.prayersRange(wk.first(), wk.last()) }.collectAsState(initial = emptyList())

    val prayN = prayers.count { it.done }
    val wdN = wird.count { it.done }
    val active = habits.filter { Habits.active(it, k) }
    val doneH = active.count { h -> logs.any { it.habitId == h.id } }
    val tracked = tasks.isNotEmpty() || prayN > 0 || wdN > 0 || doneH > 0
    val parts = mutableListOf(prayN / 5f, wdN / Catalog.WRD.size.toFloat())
    if (active.isNotEmpty()) parts.add(doneH / active.size.toFloat())
    val score = if (tracked) ((parts.sum() / parts.size) * 100).roundToInt() else 0

    LazyColumn(
        Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item { DateCard(vm, k) }
        item { ScoreCard(score, tracked, prayN, wdN, doneH, active.size) }
        item { ReviewCard(vm, k) }
        item { SubTabs(vm) }
        item {
            when (vm.tab) {
                "tasks" -> TasksTab(vm, tasks, notes, appts)
                "habits" -> HabitsTab(vm, active, habits, logs, k)
                "spend" -> SpendTab(vm, expenses, day?.cash)
                "trips" -> TripsTab(vm, trips)
                else -> PrayTab(vm, k, prayers, wird, weekPrayers, settings ?: SettingsEntity())
            }
        }
    }
}

@Composable
private fun DateCard(vm: MainVm, k: String) {
    val p = LocalPal.current
    val today = Dates.todayKey()
    YCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(34.dp).clip(RoundedCornerShape(10.dp)).background(p.sunk)
                    .clickable { vm.shiftDay(1) },
                contentAlignment = Alignment.Center
            ) { Text("‹", color = p.ink, fontSize = 18.sp) }
            Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                Text(Dates.longDate(k), color = p.ink, fontSize = 17.sp, fontWeight = FontWeight.SemiBold)
                Text(if (k == today) "النهارده" else " ", color = p.muted, fontSize = 13.sp)
            }
            Box(
                Modifier.size(34.dp).clip(RoundedCornerShape(10.dp)).background(p.sunk)
                    .clickable { vm.shiftDay(-1) },
                contentAlignment = Alignment.Center
            ) { Text("›", color = p.ink, fontSize = 18.sp) }
        }
        if (k != today) {
            Spacer(Modifier.height(8.dp))
            Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                YBtn("ارجع للنهارده", { vm.setDay(today) })
            }
        }
    }
}

@Composable
private fun ScoreCard(score: Int, tracked: Boolean, prayN: Int, wdN: Int, doneH: Int, habs: Int) {
    val p = LocalPal.current
    YCard {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                "$score",
                color = p.ink,
                fontSize = 46.sp,
                fontWeight = FontWeight.Bold,
                fontFamily = DisplayFont,
                lineHeight = 46.sp
            )
            Text(
                "%",
                color = p.ink2,
                fontSize = 22.sp,
                fontWeight = FontWeight.Medium,
                modifier = Modifier.padding(start = 2.dp, bottom = 10.dp)
            )
            Spacer(Modifier.width(16.dp))
            Column {
                Text(
                    if (tracked) Catalog.level(score) else "لسه ما بدأتش",
                    color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold
                )
                Text("درجة اليوم (مهام + صلاة)", color = p.muted, fontSize = 13.sp)
            }
        }
        Spacer(Modifier.height(16.dp))
        MeterRow("الصلاة", prayN, 5, p.pray)
        MeterRow("الورد", wdN, Catalog.WRD.size, p.pray)
        if (habs > 0) MeterRow("العادات", doneH, habs, p.camp)
    }
}

@Composable
private fun MeterRow(name: String, n: Int, of: Int, color: Color) {
    val p = LocalPal.current
    Column(Modifier.padding(bottom = 12.dp)) {
        Row(
            Modifier.fillMaxWidth().padding(bottom = 5.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(Modifier.size(10.dp).clip(RoundedCornerShape(3.dp)).background(color))
            Spacer(Modifier.width(7.dp))
            Text(name, color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
            Text("$n من $of", color = p.ink2, fontSize = 14.sp, fontWeight = FontWeight.Medium)
        }
        Track(n.toFloat() / of.toFloat(), color, 8.dp)
    }
}

private fun sectionColor(id: String, p: com.ahmed.yawmi.ui.theme.Pal): Color = when (id) {
    "wird" -> p.pray
    "tasks" -> p.task
    "habits" -> p.camp
    "spend" -> p.spend
    "trips" -> p.funColor
    else -> p.accent
}

@Composable
private fun SubTabs(vm: MainVm) {
    val p = LocalPal.current
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(16.dp)).background(p.surface).padding(5.dp),
        horizontalArrangement = Arrangement.spacedBy(4.dp)
    ) {
        TABS.forEach { t ->
            val on = vm.tab == t.first
            val c = sectionColor(t.first, p)
            Box(
                Modifier.weight(1f).clip(RoundedCornerShape(12.dp))
                    .background(if (on) c else Color.Transparent)
                    .clickable { vm.goTab(t.first) }
                    .padding(vertical = 11.dp, horizontal = 1.dp),
                contentAlignment = Alignment.Center
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Box(Modifier.size(6.dp).clip(RoundedCornerShape(50)).background(if (on) p.accentInk else c))
                    Text(
                        t.second,
                        color = if (on) p.accentInk else p.ink2,
                        fontSize = 12.sp,
                        fontWeight = if (on) FontWeight.SemiBold else FontWeight.Medium,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }
    }
}

// ---------------- prayer + wird ----------------

@Composable
private fun PrayTab(
    vm: MainVm,
    k: String,
    prayers: List<PrayerEntity>,
    wird: List<WirdEntity>,
    weekPrayers: List<PrayerEntity>,
    settings: SettingsEntity
) {
    val p = LocalPal.current
    val times = remember(k) { Prayer.times(k) }
    val next = remember(k) { Prayer.next(k, Catalog.PR) }
    val n = prayers.count { it.done }
    val wdN = wird.count { it.done }

    YCard {
        Head("الصلوات", "$n من 5", p.pray)
        if (next != null) {
            val left = if (next.third >= 60) "${next.third / 60} س ${next.third % 60} د" else "${next.third} د"
            Text(
                "الجاية: ${next.first} ${Prayer.fmt(next.second)} · بعد $left · توقيت مطاي",
                color = p.muted, fontSize = 12.sp, modifier = Modifier.padding(bottom = 8.dp)
            )
        }
        Track(n / 5f, p.pray, 6.dp)
        Spacer(Modifier.height(6.dp))
        Catalog.PR.forEach { pr ->
            val on = prayers.firstOrNull { it.name == pr.first }?.done == true
            Line {
                Tick(on, { vm.togglePrayer(pr.first) }, p.pray)
                Text(pr.second, color = if (on) p.ink else p.ink2, fontSize = 15.sp, modifier = Modifier.weight(1f))
                Text(
                    Prayer.fmt(times[pr.first] ?: 0.0) + if (on) " · تمت" else "",
                    color = p.muted, fontSize = 13.sp
                )
            }
        }
    }

    Spacer(Modifier.height(12.dp))

    val wTimes = remember(settings.wirdTimesJson) {
        val m = HashMap<String, String>()
        try {
            val o = JSONObject(settings.wirdTimesJson)
            o.keys().forEach { key -> m[key] = o.optString(key) }
        } catch (e: Exception) {
        }
        m
    }
    val ctx = LocalContext.current
    YCard {
        Head("الورد والأذكار", "$wdN من ${Catalog.WRD.size}", p.pray)
        Track(wdN.toFloat() / Catalog.WRD.size.toFloat(), p.pray, 6.dp)
        Spacer(Modifier.height(6.dp))
        Catalog.WRD.forEach { w ->
            val on = wird.firstOrNull { it.item == w.first }?.done == true
            Line {
                Tick(on, { vm.toggleWird(w.first) }, p.pray)
                Text(w.second, color = if (on) p.ink else p.ink2, fontSize = 15.sp, modifier = Modifier.weight(1f))
                val t = wTimes[w.first] ?: ""
                Box(
                    Modifier.clip(RoundedCornerShape(8.dp))
                        .background(if (t.isEmpty()) Color.Transparent else p.accentSoft)
                        .border(1.dp, if (t.isEmpty()) p.line else p.accent, RoundedCornerShape(8.dp))
                        .clickable { showTime(ctx, t) { set -> vm.setWirdTime(w.first, set) } }
                        .padding(horizontal = 8.dp, vertical = 5.dp)
                ) {
                    Text(if (t.isEmpty()) "⏰" else t, color = if (t.isEmpty()) p.muted else p.accent, fontSize = 12.sp)
                }
            }
        }
    }

    Spacer(Modifier.height(12.dp))

    val wk = Dates.weekKeys(k)
    val tot = weekPrayers.count { it.done }
    YCard {
        Head("الأسبوع", "$tot من ${wk.size * 5} صلاة", p.pray)
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            wk.forEachIndexed { i, dk ->
                val c = weekPrayers.count { it.dayKey == dk && it.done }
                val sel = dk == k
                val isToday = dk == Dates.todayKey()
                Column(
                    Modifier.weight(1f).clip(RoundedCornerShape(10.dp))
                        .background(if (sel) p.accentSoft else p.sunk)
                        .border(
                            1.dp,
                            if (sel) p.accent else if (isToday) p.ink2 else Color.Transparent,
                            RoundedCornerShape(10.dp)
                        )
                        .clickable { vm.setDay(dk) }
                        .padding(top = 7.dp, bottom = 6.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Text(Dates.WEEKDAYS[i].take(3), color = p.ink2, fontSize = 11.sp)
                    Text(
                        "$c",
                        color = if (sel) p.accent else p.ink,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Spacer(Modifier.height(3.dp))
                    Box(
                        Modifier.fillMaxWidth(0.7f).height(4.dp).clip(RoundedCornerShape(2.dp)).background(p.line)
                    ) {
                        Box(
                            Modifier.fillMaxWidth((c / 5f).coerceIn(0f, 1f)).height(4.dp)
                                .background(p.pray)
                        )
                    }
                }
            }
        }
    }
}

// ---------------- tasks ----------------

@Composable
private fun TasksTab(vm: MainVm, tasks: List<TaskEntity>, notes: List<NoteEntity>, appts: List<ApptEntity>) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    var text by remember { mutableStateOf("") }
    var remind by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var apptTitle by remember { mutableStateOf("") }
    var apptTime by remember { mutableStateOf("") }
    val done = tasks.count { it.done }

    YCard {
        Head("المواعيد", if (appts.isEmpty()) "مفيش مواعيد" else "${appts.size}", p.log)
        Line {
            YField(apptTitle, { apptTitle = it }, "موعد جديد", Modifier.weight(1f))
            Box(
                Modifier.clip(RoundedCornerShape(9.dp))
                    .background(if (apptTime.isEmpty()) Color.Transparent else p.accentSoft)
                    .border(1.dp, if (apptTime.isEmpty()) p.line else p.accent, RoundedCornerShape(9.dp))
                    .clickable { showTime(ctx, apptTime) { apptTime = it } }
                    .padding(horizontal = 10.dp, vertical = 11.dp)
            ) { Text(if (apptTime.isEmpty()) "⏰" else apptTime, color = if (apptTime.isEmpty()) p.muted else p.accent, fontSize = 12.sp) }
            YBtn("أضف", {
                vm.addAppt(apptTitle, apptTime, null, null)
                apptTitle = ""
                apptTime = ""
            }, primary = true, color = p.log)
        }
        appts.forEach { a ->
            Line {
                Text(a.startTime, color = p.muted, fontSize = 12.sp)
                Text(
                    a.title + (a.endTime?.let { " ← $it" } ?: ""),
                    color = p.ink, fontSize = 15.sp, modifier = Modifier.weight(1f)
                )
                Box(Modifier.size(28.dp).clickable { vm.delAppt(a.id) }, contentAlignment = Alignment.Center) {
                    Text("×", color = p.muted, fontSize = 18.sp)
                }
            }
        }
    }

    Spacer(Modifier.height(12.dp))

    YCard {
        Head("المهام", if (tasks.isEmpty()) "مفيش مهام" else "$done من ${tasks.size}", p.task)
        Line {
            YField(text, { text = it }, "اكتب مهمة جديدة", Modifier.weight(1f))
            Box(
                Modifier.clip(RoundedCornerShape(9.dp))
                    .background(if (remind.isEmpty()) Color.Transparent else p.accentSoft)
                    .border(1.dp, if (remind.isEmpty()) p.line else p.accent, RoundedCornerShape(9.dp))
                    .clickable { showTime(ctx, remind) { remind = it } }
                    .padding(horizontal = 10.dp, vertical = 11.dp)
            ) { Text(if (remind.isEmpty()) "⏰" else remind, color = if (remind.isEmpty()) p.muted else p.accent, fontSize = 12.sp) }
            YBtn("أضف", {
                vm.addTask(text, remind)
                text = ""
                remind = ""
            }, primary = true, color = p.task)
        }
        if (tasks.isNotEmpty()) {
            Spacer(Modifier.height(6.dp))
            tasks.forEach { t ->
                Line {
                    Tick(t.done, { vm.setTaskDone(t.id, !t.done) }, p.task)
                    Column(Modifier.weight(1f)) {
                        Text(t.text, color = if (t.done) p.muted else p.ink, fontSize = 15.sp)
                        if (t.remindAt != null) Text("⏰ ${t.remindAt}", color = p.muted, fontSize = 12.sp)
                    }
                    Box(Modifier.size(28.dp).clickable { vm.delTask(t.id) }, contentAlignment = Alignment.Center) {
                        Text("×", color = p.muted, fontSize = 18.sp)
                    }
                }
            }
        } else {
            Empty("مفيش مهام لليوم ده.")
        }
    }

    Spacer(Modifier.height(12.dp))

    YCard {
        Head("ملاحظات اليوم", if (notes.isEmpty()) "مفيش ملاحظات" else "${notes.size} ملاحظة", p.task)
        Line {
            YField(note, { note = it }, "اكتب ملاحظة", Modifier.weight(1f))
            YBtn("سجّل", {
                vm.addNote(note)
                note = ""
            }, primary = true, color = p.task)
        }
        notes.forEach { n ->
            Line {
                Text(n.at, color = p.muted, fontSize = 12.sp)
                Text(n.text, color = p.ink, fontSize = 15.sp, modifier = Modifier.weight(1f))
                Box(Modifier.size(28.dp).clickable { vm.delNote(n.id) }, contentAlignment = Alignment.Center) {
                    Text("×", color = p.muted, fontSize = 18.sp)
                }
            }
        }
    }
}

// ---------------- habits ----------------

@Composable
private fun HabitsTab(vm: MainVm, active: List<HabitEntity>, all: List<HabitEntity>, logs: List<HabitLogEntity>, k: String) {
    val p = LocalPal.current
    val done = active.count { h -> logs.any { it.habitId == h.id } }
    val camp by remember { vm.camp() }.collectAsState(initial = null)
    val campLogs by remember(k) { vm.campLogs(k) }.collectAsState(initial = emptyList())
    val allCamp by remember { vm.allCampLogs() }.collectAsState(initial = emptyList())

    val c = camp
    if (c != null && Camp.active(c, k)) {
        val goals = Camp.goals(c.goalsJson)
        YCard {
            Head(c.name, "يوم ${Camp.dayNo(c, k)} من ${c.days}", p.camp)
            Track(Camp.progress(c, allCamp, Dates.todayKey()) / 100f, p.camp, 6.dp)
            Spacer(Modifier.height(6.dp))
            goals.forEach { g ->
                val on = campLogs.any { it.goalId == g.id }
                Line {
                    Tick(on, { vm.toggleCampGoal(g.id) }, p.camp)
                    Text(
                        g.t,
                        color = if (on) p.muted else p.ink,
                        fontSize = 15.sp,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
            Spacer(Modifier.height(8.dp))
            YBtn("المعسكر ‹", { vm.go("camp") }, modifier = Modifier.fillMaxWidth())
        }
        Spacer(Modifier.height(12.dp))
    }

    YCard {
        Head("العادات", if (active.isEmpty()) "" else "$done من ${active.size}", p.camp)
        YBtn("إدارة العادات وتخصيصها ‹", { vm.go("habits") }, modifier = Modifier.fillMaxWidth())
    }

    if (active.isEmpty()) {
        Spacer(Modifier.height(12.dp))
        YCard { Empty("مفيش عادات شغالة في اليوم ده.") }
        return
    }

    active.forEach { h ->
        Spacer(Modifier.height(12.dp))
        val on = logs.any { it.habitId == h.id }
        val streak = Habits.streak(h, logs)
        val end = Habits.endKey(h)
        val sub = when {
            end != null && h.start != null && h.days != null -> {
                val n = Math.min(h.days, Math.round((Dates.parse(k).toEpochDay() - Dates.parse(h.start).toEpochDay()).toDouble()).toInt() + 1)
                "يوم $n من ${h.days}"
            }
            streak > 0 -> if (h.quit) "امتنعت $streak يوم" else "عملتها $streak يوم"
            else -> "لسه ما بدأتش"
        }
        val stage = Habits.stage(h, logs)
        YCard {
            Line {
                Tick(on, { vm.toggleHabit(h.id) }, p.camp)
                Column(Modifier.weight(1f)) {
                    Text(
                        (if (h.quit) "🚫 " else "") + h.text,
                        color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold
                    )
                    Text(sub, color = p.muted, fontSize = 12.sp)
                    if (stage != null) {
                        val lv = Habits.levels(h)
                        val txt = if (stage.second) "اتقنتها · ${lv[stage.first].n}"
                        else "المستوى ${stage.first + 1} من ${lv.size} · ${lv[stage.first].n}"
                        Text(txt, color = p.camp, fontSize = 12.sp, modifier = Modifier.padding(top = 3.dp))
                    }
                }
                Row(horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                    (6 downTo 0).forEach { i ->
                        val dk = Dates.addDays(Dates.todayKey(), -i.toLong())
                        val had = logs.any { it.habitId == h.id && it.dayKey == dk }
                        Box(
                            Modifier.size(7.dp).clip(RoundedCornerShape(4.dp))
                                .background(if (had) p.camp else p.sunk)
                        )
                    }
                }
            }
        }
    }
}

// ---------------- spend ----------------

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun SpendTab(vm: MainVm, expenses: List<ExpenseEntity>, cash: Double?) {
    val p = LocalPal.current
    var cat by remember { mutableStateOf("transport") }
    var amount by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }
    var cashText by remember(cash) { mutableStateOf(cash?.let { Dates.num(it) } ?: "") }

    val total = expenses.sumOf { it.amount }
    val rem = cash?.minus(total)

    YCard {
        Head("مصروفات اليوم", "${expenses.size} بند", p.spend)
        Row(verticalAlignment = Alignment.Bottom) {
            Text(Dates.num(total), color = p.ink, fontSize = 30.sp, fontWeight = FontWeight.Bold)
            Text(" جنيه", color = p.ink2, fontSize = 14.sp, modifier = Modifier.padding(bottom = 6.dp))
        }
        Text("إجمالي اليوم", color = p.muted, fontSize = 12.sp)
        Spacer(Modifier.height(12.dp))
        Line {
            YField(cashText, { cashText = it.filter { c -> c.isDigit() || c == '.' } }, "المبلغ اللي معايا", Modifier.weight(1f), KeyboardType.Decimal)
            YBtn("حفظ", { vm.setCash(cashText.toDoubleOrNull()) }, primary = true, color = p.spend)
        }
        if (rem != null) {
            Text(
                (if (rem < 0) "−" else "") + Dates.num(Math.abs(rem)) + " جنيه · " + (if (rem < 0) "عجز عن اللي معاك" else "المتبقي"),
                color = if (rem < 0) p.danger else p.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold,
                modifier = Modifier.padding(top = 6.dp)
            )
        }
    }

    Spacer(Modifier.height(12.dp))

    YCard {
        Head("سجّل مصروف", null, p.spend)
        FlowRow(
            Modifier.fillMaxWidth().padding(bottom = 10.dp),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Catalog.SPC.forEach { c ->
                Chip(c.second, cat == c.first, p.spend) { cat = c.first }
            }
        }
        Line {
            YField(amount, { amount = it.filter { ch -> ch.isDigit() || ch == '.' } }, "المبلغ بالجنيه", Modifier.weight(1f), KeyboardType.Decimal)
            YBtn("أضف", {
                vm.addExpense(cat, amount.toDoubleOrNull() ?: 0.0, if (cat == "other") note else null)
                amount = ""
                note = ""
            }, primary = true, color = p.spend)
        }
        if (cat == "other") {
            Line { YField(note, { note = it }, "إيه المصروف؟ (اختياري)", Modifier.weight(1f)) }
        }
    }

    if (expenses.isEmpty()) {
        Spacer(Modifier.height(12.dp))
        YCard { Empty("مفيش مصروفات في اليوم ده.") }
        return
    }

    Catalog.SPC.forEach { c ->
        val group = expenses.filter { it.cat == c.first }
        if (group.isEmpty()) return@forEach
        Spacer(Modifier.height(12.dp))
        YCard {
            Head(c.second, "${Dates.num(group.sumOf { it.amount })} جنيه", p.spend)
            group.forEach { e ->
                Line {
                    Text(
                        if (e.note.isNullOrBlank()) e.at else "${e.at} · ${e.note}",
                        color = p.muted, fontSize = 12.sp, modifier = Modifier.weight(1f)
                    )
                    Text("${Dates.num(e.amount)} جنيه", color = p.ink, fontSize = 14.sp)
                    Box(Modifier.size(28.dp).clickable { vm.delExpense(e.id) }, contentAlignment = Alignment.Center) {
                        Text("×", color = p.muted, fontSize = 18.sp)
                    }
                }
            }
        }
    }
}

// ---------------- trips ----------------

@Composable
private fun TripsTab(vm: MainVm, trips: List<TripEntity>) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    var km by remember { mutableStateOf("") }
    var mins by remember { mutableStateOf("") }

    LaunchedEffect(Unit) { TripTracker.load(ctx) }
    val running = TripTracker.running
    var tick by remember { mutableStateOf(0) }
    LaunchedEffect(running) {
        while (running) {
            delay(1000)
            tick++
        }
    }

    val perm = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { res ->
        if (res[Manifest.permission.ACCESS_FINE_LOCATION] == true) {
            TripService.start(ctx)
        }
    }

    val totalKm = trips.sumOf { it.km }
    val totalMin = trips.sumOf { it.minutes }

    YCard {
        Head("الرحلات", "${trips.size} رحلة", p.funColor)
        Row {
            Column(Modifier.weight(1f)) {
                Text(Dates.num(totalKm), color = p.ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                Text("كم", color = p.muted, fontSize = 12.sp)
            }
            Column(Modifier.weight(1f)) {
                Text("$totalMin", color = p.ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                Text("دقيقة", color = p.muted, fontSize = 12.sp)
            }
            Column(Modifier.weight(1f)) {
                val avg = if (totalMin > 0) totalKm / (totalMin / 60.0) else 0.0
                Text(if (totalMin > 0) Dates.num(avg) else "—", color = p.ink, fontSize = 26.sp, fontWeight = FontWeight.Bold)
                Text("كم/س", color = p.muted, fontSize = 12.sp)
            }
        }
    }

    Spacer(Modifier.height(12.dp))

    YCard {
        Head("الرحلة الحالية", if (running) "شغالة" else "مقفولة", p.funColor)
        if (running) {
            Row {
                Column(Modifier.weight(1f)) {
                    Text(Dates.num(TripTracker.km), color = p.ink, fontSize = 24.sp, fontWeight = FontWeight.Bold)
                    Text("كم", color = p.muted, fontSize = 12.sp)
                }
                Column(Modifier.weight(1f)) {
                    Text(Dates.dur(TripTracker.elapsedMs()), color = p.ink, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    Text("الوقت", color = p.muted, fontSize = 12.sp)
                }
                Column(Modifier.weight(1f)) {
                    val a = TripTracker.avgKmh()
                    Text(if (a > 0) Dates.num(a) else "—", color = p.ink, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    Text("كم/س", color = p.muted, fontSize = 12.sp)
                }
            }
            if (TripTracker.lastFixAt == 0L) {
                Text("بنستنى إشارة GPS…", color = p.muted, fontSize = 12.sp, modifier = Modifier.padding(top = 6.dp))
            } else {
                Text(
                    "📡 ${TripTracker.fixes} إشارة · دقة ${TripTracker.accuracy.toInt()} م",
                    color = p.muted, fontSize = 12.sp, modifier = Modifier.padding(top = 6.dp)
                )
            }
            Spacer(Modifier.height(10.dp))
            YBtn("■ أنهي الرحلة", {
                val measured = TripTracker.km
                val minutes = Math.max(1, Math.round(TripTracker.elapsedMs() / 60000.0).toInt())
                TripService.stop(ctx)
                if (measured > 0.05) vm.addTrip(measured, minutes)
            }, primary = true, color = p.funColor)
        } else {
            YBtn("▶ ابدأ الرحلة", {
                val granted = androidx.core.content.ContextCompat.checkSelfPermission(
                    ctx, Manifest.permission.ACCESS_FINE_LOCATION
                ) == android.content.pm.PackageManager.PERMISSION_GRANTED
                if (granted) {
                    TripService.start(ctx)
                } else {
                    perm.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        )
                    )
                }
            }, primary = true, color = p.funColor)
            Text(
                "المسافة والوقت والسرعة بيتقاسوا من الـGPS، وبيكمّل والشاشة مقفولة",
                color = p.muted, fontSize = 12.sp, modifier = Modifier.padding(top = 8.dp)
            )
        }
    }

    Spacer(Modifier.height(12.dp))

    YCard {
        Head("سجّل رحلة بإيدك", null, p.funColor)
        Line {
            YField(km, { km = it.filter { c -> c.isDigit() || c == '.' } }, "المسافة (كم)", Modifier.weight(1f), KeyboardType.Decimal)
            YField(mins, { mins = it.filter { c -> c.isDigit() } }, "الدقايق", Modifier.weight(1f), KeyboardType.Number)
        }
        Spacer(Modifier.height(8.dp))
        YBtn("احفظ الرحلة", {
            vm.addTrip(km.toDoubleOrNull() ?: 0.0, (mins.toIntOrNull() ?: 0).coerceIn(1, 1440))
            km = ""
            mins = ""
        }, primary = true, color = p.funColor)
    }

    if (trips.isEmpty()) {
        Spacer(Modifier.height(12.dp))
        YCard { Empty("مفيش رحلات في اليوم ده.") }
        return
    }

    Spacer(Modifier.height(12.dp))
    YCard {
        trips.forEach { t ->
            Line {
                Column(Modifier.weight(1f)) {
                    Text("${Dates.num(t.km)} كم · ${t.minutes} د", color = p.ink, fontSize = 15.sp)
                    Text("من ${t.startAt} إلى ${t.endAt}", color = p.muted, fontSize = 12.sp)
                }
                Box(Modifier.size(28.dp).clickable { vm.delTrip(t.id) }, contentAlignment = Alignment.Center) {
                    Text("×", color = p.muted, fontSize = 18.sp)
                }
            }
        }
    }
}

private fun showTime(ctx: Context, current: String, onSet: (String) -> Unit) {
    val cal = java.util.Calendar.getInstance()
    var h = cal.get(java.util.Calendar.HOUR_OF_DAY)
    var m = cal.get(java.util.Calendar.MINUTE)
    val parts = current.split(":")
    if (parts.size == 2) {
        val hh = parts[0].toIntOrNull()
        val mm = parts[1].toIntOrNull()
        if (hh != null && mm != null) {
            h = hh
            m = mm
        }
    }
    TimePickerDialog(ctx, { _, hh, mm ->
        onSet(Dates.p2(hh) + ":" + Dates.p2(mm))
    }, h, m, true).show()
}

/** مراجعة يومك: الطاقة والمزاج والتركيز من ١ لـ ٥ — نفس اللي صفحة المراجعة في الويب بتسجله. */
@Composable
private fun ReviewCard(vm: MainVm, k: String) {
    val p = LocalPal.current
    val day by remember(k) { vm.dayFlow(k) }.collectAsState(initial = null)
    YCard(accent = p.log) {
        Head(
            "مراجعة يومك",
            if (day?.rvE == null && day?.rvM == null && day?.rvF == null) "لسه" else "مسجلة",
            p.log
        )
        RvRow("الطاقة", day?.rvE, p.pray) { vm.setReview(it, day?.rvM, day?.rvF) }
        RvRow("المزاج", day?.rvM, p.accent) { vm.setReview(day?.rvE, it, day?.rvF) }
        RvRow("التركيز", day?.rvF, p.funColor) { vm.setReview(day?.rvE, day?.rvM, it) }
    }
}

@Composable
private fun RvRow(label: String, value: Int?, color: Color, onPick: (Int?) -> Unit) {
    val p = LocalPal.current
    Row(
        Modifier.fillMaxWidth().padding(bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp)
    ) {
        Text(label, color = p.ink2, fontSize = 14.sp, modifier = Modifier.width(58.dp))
        (1..5).forEach { n ->
            val on = value == n
            Box(
                Modifier.size(30.dp).clip(RoundedCornerShape(8.dp))
                    .background(if (on) color else p.sunk)
                    .clickable { onPick(if (on) null else n) },
                contentAlignment = Alignment.Center
            ) {
                Text(
                    "$n",
                    color = if (on) p.accentInk else p.ink2,
                    fontSize = 13.sp,
                    fontWeight = if (on) FontWeight.SemiBold else FontWeight.Normal
                )
            }
        }
    }
}
