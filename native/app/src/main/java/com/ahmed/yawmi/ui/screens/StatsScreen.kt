package com.ahmed.yawmi.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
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
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.Chip
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.theme.LocalPal
import kotlin.math.roundToInt

@Composable
fun StatsScreen(vm: MainVm) {
    val p = LocalPal.current
    val today = Dates.todayKey()
    var mode by remember { mutableStateOf("30") }

    val days = if (mode == "30") 30 else 18 * 7
    val from = Dates.addDays(today, -(days - 1).toLong())

    val prayers by remember(from) { vm.prayersRange(from, today) }.collectAsState(initial = emptyList())
    val wird by remember(from) { vm.wirdRange(from, today) }.collectAsState(initial = emptyList())
    val tasks by remember(from) { vm.taskRange(from, today) }.collectAsState(initial = emptyList())
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val logs by remember { vm.allHabitLogs() }.collectAsState(initial = emptyList())

    val scores = remember(prayers, wird, tasks, habits, logs, from) {
        dayScores(from, today, prayers, wird, tasks, habits, logs)
    }

    val bars: List<Int> = if (mode == "30") {
        (0 until days).map { scores[Dates.addDays(from, it.toLong())] ?: 0 }
    } else {
        (0 until 18).map { w ->
            val ws = Dates.addDays(Dates.weekStart(today), -(17 - w).toLong() * 7)
            val wk = (0L..6L).map { Dates.addDays(ws, it) }.filter { it <= today }
            val vals = wk.mapNotNull { scores[it] }
            if (vals.isEmpty()) 0 else vals.average().roundToInt()
        }
    }

    val trackedVals = bars.filter { it > 0 }
    val avg = if (trackedVals.isEmpty()) 0 else trackedVals.average().roundToInt()
    val best = if (trackedVals.isEmpty()) 0 else trackedVals.max()

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("الإحصاء", color = p.camp, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Chip("آخر ٣٠ يوم", mode == "30", p.camp) { mode = "30" }
            Chip("١٨ أسبوع", mode == "18", p.camp) { mode = "18" }
        }

        YCard {
            Head(if (mode == "30") "آخر ٣٠ يوم" else "١٨ أسبوع", null, p.camp)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("$avg", color = p.ink, fontSize = 30.sp, fontWeight = FontWeight.Bold)
                Text("%", color = p.ink2, fontSize = 14.sp, modifier = Modifier.padding(top = 7.dp))
                Spacer(Modifier.size(10.dp))
                Text(Catalog.level(avg), color = p.ink2, fontSize = 14.sp)
            }
            Spacer(Modifier.height(12.dp))
            Row(
                Modifier.fillMaxWidth().height(120.dp),
                horizontalArrangement = Arrangement.spacedBy(if (mode == "30") 2.dp else 4.dp),
                verticalAlignment = Alignment.Bottom
            ) {
                bars.forEach { v ->
                    val frac = (v.coerceIn(0, 100)) / 100f
                    Box(
                        Modifier.weight(1f).fillMaxHeight().padding(top = 2.dp),
                        contentAlignment = Alignment.BottomCenter
                    ) {
                        Box(
                            Modifier.fillMaxWidth().fillMaxHeight(if (frac <= 0.02f) 0.02f else frac)
                                .clip(RoundedCornerShape(3.dp))
                                .background(
                                    when {
                                        v >= 70 -> p.good
                                        v >= 40 -> p.camp
                                        v > 0 -> p.danger
                                        else -> p.sunk
                                    }
                                )
                        )
                    }
                }
            }
            Spacer(Modifier.height(10.dp))
            Line {
                Text("أحسن يوم", color = p.ink2, fontSize = 13.sp, modifier = Modifier.weight(1f))
                Text("$best%", color = p.ink, fontSize = 13.sp)
            }
            Line {
                Text("أيام متسجلة", color = p.ink2, fontSize = 13.sp, modifier = Modifier.weight(1f))
                Text("${trackedVals.size} من ${bars.size}", color = p.ink, fontSize = 13.sp)
            }
        }
    }
}
