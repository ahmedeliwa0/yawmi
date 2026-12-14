package com.ahmed.yawmi.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.HabitEntity
import com.ahmed.yawmi.data.HabitLogEntity
import com.ahmed.yawmi.data.PrayerEntity
import com.ahmed.yawmi.data.TaskEntity
import com.ahmed.yawmi.data.WirdEntity
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.domain.Habits
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.theme.LocalPal
import java.time.LocalDate
import kotlin.math.roundToInt

@Composable
fun MonthScreen(vm: MainVm) {
    val p = LocalPal.current
    val today = Dates.todayKey()
    var anchor by remember { mutableStateOf(Dates.parse(today).withDayOfMonth(1)) }

    val first = anchor
    val last = first.withDayOfMonth(first.lengthOfMonth())
    val gridStart = Dates.parse(Dates.weekStart(Dates.key(first)))
    val gridEnd = Dates.parse(Dates.addDays(Dates.key(last), (6 - Dates.wdIndex(last)).toLong()))
    val from = Dates.key(gridStart)
    val to = Dates.key(gridEnd)

    val prayers by remember(from, to) { vm.prayersRange(from, to) }.collectAsState(initial = emptyList())
    val wird by remember(from, to) { vm.wirdRange(from, to) }.collectAsState(initial = emptyList())
    val tasks by remember(from, to) { vm.taskRange(from, to) }.collectAsState(initial = emptyList())
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val logs by remember { vm.allHabitLogs() }.collectAsState(initial = emptyList())

    val scores = remember(prayers, wird, tasks, habits, logs) {
        dayScores(from, to, prayers, wird, tasks, habits, logs)
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("الشهر", color = p.camp, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        YCard {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(34.dp).clip(RoundedCornerShape(9.dp)).background(p.sunk)
                        .clickable { anchor = anchor.minusMonths(1) },
                    contentAlignment = Alignment.Center
                ) { Text("‹", color = p.ink, fontSize = 17.sp) }
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        "${Dates.MONTHS[anchor.monthValue - 1]} ${anchor.year}",
                        color = p.ink, fontSize = 16.sp, fontWeight = FontWeight.Bold
                    )
                    Text("درجة كل يوم", color = p.muted, fontSize = 11.sp)
                }
                Box(
                    Modifier.size(34.dp).clip(RoundedCornerShape(9.dp)).background(p.sunk)
                        .clickable { anchor = anchor.plusMonths(1) },
                    contentAlignment = Alignment.Center
                ) { Text("›", color = p.ink, fontSize = 17.sp) }
            }
            Spacer(Modifier.height(10.dp))
            Row(Modifier.fillMaxWidth()) {
                Dates.WEEKDAYS.forEach { w ->
                    Text(
                        w.take(3), color = p.muted, fontSize = 10.sp,
                        textAlign = TextAlign.Center, modifier = Modifier.weight(1f)
                    )
                }
            }
            Spacer(Modifier.height(6.dp))
            var cursor: LocalDate = gridStart
            while (!cursor.isAfter(gridEnd)) {
                Row(Modifier.fillMaxWidth().padding(vertical = 2.dp)) {
                    repeat(7) {
                        val k = Dates.key(cursor)
                        val inMonth = cursor.monthValue == anchor.monthValue
                        val sc = scores[k]
                        val isToday = k == today
                        Column(
                            Modifier.weight(1f).padding(1.dp)
                                .clip(RoundedCornerShape(8.dp))
                                .background(if (isToday) p.accentSoft else Color.Transparent)
                                .border(
                                    1.dp,
                                    if (isToday) p.accent else Color.Transparent,
                                    RoundedCornerShape(8.dp)
                                )
                                .clickable { vm.setDay(k); vm.goTab("pray"); vm.go("day") }
                                .padding(vertical = 5.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(
                                "${cursor.dayOfMonth}",
                                color = if (inMonth) p.ink else p.muted, fontSize = 13.sp
                            )
                            Spacer(Modifier.height(3.dp))
                            Box(
                                Modifier.size(5.dp).clip(RoundedCornerShape(3.dp))
                                    .background(
                                        when {
                                            sc == null -> Color.Transparent
                                            sc >= 70 -> p.good
                                            sc >= 40 -> p.camp
                                            else -> p.danger
                                        }
                                    )
                            )
                        }
                        cursor = cursor.plusDays(1)
                    }
                }
            }
        }

        YCard {
            Head("الخلاصة", null, p.camp)
            val prefix = String.format(java.util.Locale.US, "%04d-%02d", anchor.year, anchor.monthValue)
            val days = scores.filterKeys { it.startsWith(prefix) }
            val tracked = days.size
            val avg = if (tracked > 0) days.values.average().roundToInt() else 0
            Text(
                if (tracked == 0) "لسه مفيش أيام متسجلة في الشهر ده."
                else "متوسط الشهر $avg% · $tracked يوم متسجل",
                color = p.ink2, fontSize = 14.sp
            )
        }
    }
}

/** The day score for every day that has anything in it, in the range. */
internal fun dayScores(
    from: String,
    to: String,
    prayers: List<PrayerEntity>,
    wird: List<WirdEntity>,
    tasks: List<TaskEntity>,
    habits: List<HabitEntity>,
    logs: List<HabitLogEntity>
): Map<String, Int> {
    val out = HashMap<String, Int>()
    var k = from
    while (k <= to) {
        val pr = prayers.count { it.dayKey == k && it.done }
        val w = wird.count { it.dayKey == k && it.done }
        val active = habits.filter { Habits.active(it, k) }
        val hd = active.count { h -> logs.any { it.habitId == h.id && it.dayKey == k } }
        val hasTasks = tasks.any { it.dayKey == k }
        if (hasTasks || pr > 0 || w > 0 || hd > 0) {
            val parts = ArrayList<Float>()
            parts.add(pr / 5f)
            parts.add(w / Catalog.WRD.size.toFloat())
            if (active.isNotEmpty()) parts.add(hd / active.size.toFloat())
            out[k] = (parts.sum() / parts.size * 100f).roundToInt()
        }
        k = Dates.addDays(k, 1)
    }
    return out
}
