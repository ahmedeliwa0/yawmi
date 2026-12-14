package com.ahmed.yawmi.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.ExpenseEntity
import com.ahmed.yawmi.data.HabitEntity
import com.ahmed.yawmi.data.HabitLogEntity
import com.ahmed.yawmi.data.PrayerEntity
import com.ahmed.yawmi.data.TaskEntity
import com.ahmed.yawmi.data.TripEntity
import com.ahmed.yawmi.data.WirdEntity
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.domain.Habits
import com.ahmed.yawmi.ui.Chip
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.Track
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.theme.LocalPal
import kotlin.math.roundToInt

private data class Agg(
    val score: Int, val tracked: Int, val days: Int,
    val pray: Int, val wird: Int,
    val habDone: Int, val habTotal: Int,
    val tasksDone: Int, val tasksTotal: Int,
    val spent: Double, val km: Double, val minutes: Int
)

private fun agg(
    keys: List<String>,
    prayers: List<PrayerEntity>,
    wird: List<WirdEntity>,
    tasks: List<TaskEntity>,
    habits: List<HabitEntity>,
    logs: List<HabitLogEntity>,
    expenses: List<ExpenseEntity>,
    trips: List<TripEntity>
): Agg {
    var scoreSum = 0.0
    var tracked = 0
    var pray = 0
    var wd = 0
    var habDone = 0
    var habTotal = 0
    var tDone = 0
    var tAll = 0
    for (k in keys) {
        val pr = prayers.count { it.dayKey == k && it.done }
        val w = wird.count { it.dayKey == k && it.done }
        val active = habits.filter { Habits.active(it, k) }
        val hd = active.count { h -> logs.any { it.habitId == h.id && it.dayKey == k } }
        val dayTasks = tasks.filter { it.dayKey == k }
        val dd = dayTasks.count { it.done }
        pray += pr
        wd += w
        habDone += hd
        habTotal += active.size
        tDone += dd
        tAll += dayTasks.size
        val parts = ArrayList<Float>()
        parts.add(pr / 5f)
        parts.add(w / Catalog.WRD.size.toFloat())
        if (active.isNotEmpty()) parts.add(hd / active.size.toFloat())
        val dayScore = parts.sum() / parts.size * 100f
        if (dayTasks.isNotEmpty() || pr > 0 || w > 0 || hd > 0) {
            scoreSum += dayScore
            tracked++
        }
    }
    val mine = keys.toSet()
    return Agg(
        score = if (tracked > 0) (scoreSum / tracked).roundToInt() else 0,
        tracked = tracked,
        days = keys.size,
        pray = pray,
        wird = wd,
        habDone = habDone,
        habTotal = habTotal,
        tasksDone = tDone,
        tasksTotal = tAll,
        spent = expenses.filter { mine.contains(it.dayKey) }.sumOf { it.amount },
        km = trips.filter { mine.contains(it.dayKey) }.sumOf { it.km },
        minutes = trips.filter { mine.contains(it.dayKey) }.sumOf { it.minutes }
    )
}

@Composable
fun ReviewScreen(vm: MainVm) {
    val p = LocalPal.current
    var mode by remember { mutableStateOf("week") }
    val today = Dates.todayKey()

    val keys = remember(mode) {
        if (mode == "day") listOf(today)
        else {
            val ws = Dates.weekStart(today)
            (0L..6L).map { Dates.addDays(ws, it) }.filter { it <= today }
        }
    }
    val prevKeys = remember(mode) {
        (1..keys.size).map { Dates.addDays(keys.first(), -it.toLong()) }
    }
    val from = minOf(keys.first(), prevKeys.last())
    val to = maxOf(keys.last(), prevKeys.first())

    val prayers by remember(from, to) { vm.prayersRange(from, to) }.collectAsState(initial = emptyList())
    val wird by remember(from, to) { vm.wirdRange(from, to) }.collectAsState(initial = emptyList())
    val tasks by remember(from, to) { vm.taskRange(from, to) }.collectAsState(initial = emptyList())
    val expenses by remember(from, to) { vm.expenseRange(from, to) }.collectAsState(initial = emptyList())
    val trips by remember(from, to) { vm.tripRange(from, to) }.collectAsState(initial = emptyList())
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val logs by remember { vm.allHabitLogs() }.collectAsState(initial = emptyList())

    val now = agg(keys, prayers, wird, tasks, habits, logs, expenses, trips)
    val before = agg(prevKeys, prayers, wird, tasks, habits, logs, expenses, trips)
    val delta = if (now.tracked > 0 && before.tracked > 0) now.score - before.score else null

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("المراجعة", color = p.camp, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Chip("مراجعة اليوم", mode == "day", p.camp) { mode = "day" }
            Chip("مراجعة الأسبوع", mode == "week", p.camp) { mode = "week" }
        }

        YCard {
            Head(
                if (mode == "day") "النهارده" else "الأسبوع ده",
                if (now.tracked == 0) "لسه ما بدأتش" else "${now.tracked} من ${now.days} يوم",
                p.camp
            )
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("${now.score}", color = p.ink, fontSize = 32.sp, fontWeight = FontWeight.Bold)
                Text("%", color = p.ink2, fontSize = 15.sp, modifier = Modifier.padding(top = 8.dp))
                Spacer(Modifier.size(12.dp))
                Column {
                    Text(Catalog.level(now.score), color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                    if (delta != null) {
                        Text(
                            if (delta > 0) "▲ أحسن بـ $delta نقطة من الفترة اللي فاتت"
                            else if (delta < 0) "▼ أقل بـ ${-delta} نقطة من الفترة اللي فاتت"
                            else "زي الفترة اللي فاتت",
                            color = if (delta >= 0) p.good else p.danger, fontSize = 12.sp
                        )
                    }
                }
            }
            Spacer(Modifier.size(10.dp))
            Track(now.pray / (keys.size * 5f), p.pray, 6.dp)
            Line {
                Text("الصلاة", color = p.ink2, fontSize = 13.sp, modifier = Modifier.weight(1f))
                Text("${now.pray} من ${keys.size * 5}", color = p.muted, fontSize = 13.sp)
            }
            Track(now.wird / (keys.size * Catalog.WRD.size.toFloat()), p.pray, 6.dp)
            Line {
                Text("الورد", color = p.ink2, fontSize = 13.sp, modifier = Modifier.weight(1f))
                Text("${now.wird} من ${keys.size * Catalog.WRD.size}", color = p.muted, fontSize = 13.sp)
            }
            if (now.habTotal > 0) {
                Track(now.habDone / now.habTotal.toFloat(), p.camp, 6.dp)
                Line {
                    Text("العادات", color = p.ink2, fontSize = 13.sp, modifier = Modifier.weight(1f))
                    Text("${now.habDone} من ${now.habTotal}", color = p.muted, fontSize = 13.sp)
                }
            }
        }

        YCard {
            Head("الحساب", null, p.ink)
            Line {
                Text("المهام", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${now.tasksDone} من ${now.tasksTotal}", color = p.ink, fontSize = 14.sp)
            }
            Line {
                Text("المصروفات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${Dates.num(now.spent)} جنيه", color = p.ink, fontSize = 14.sp)
            }
            Line {
                Text("الرحلات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${Dates.num(now.km)} كم · ${now.minutes} د", color = p.ink, fontSize = 14.sp)
            }
        }
    }
}
