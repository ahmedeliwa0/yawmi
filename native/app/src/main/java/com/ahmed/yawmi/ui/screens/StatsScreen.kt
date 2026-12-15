package com.ahmed.yawmi.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.width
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
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.GoalEntity
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.Track
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.theme.DisplayFont
import com.ahmed.yawmi.ui.theme.LocalPal
import kotlin.math.abs
import kotlin.math.roundToInt

/* The إحصاء tab, built from the web review page (src/parts/05-views.ts reviewView):
   period segments, date nav, score card with the previous-period delta, the achievement
   chart, then the prayer, Glow up, spending, trips, mood and commitment-map cards. */

private val MODES = listOf(
    "day" to "يومي", "week" to "أسبوعي", "month" to "شهري", "year" to "سنوي"
)

private fun periodKeys(mode: String, anchor: String): List<String> = when (mode) {
    "day" -> listOf(anchor)
    "week" -> Dates.weekKeys(anchor)
    "month" -> {
        val d = Dates.parse(anchor)
        val first = d.withDayOfMonth(1)
        (0 until d.lengthOfMonth()).map { Dates.key(first.plusDays(it.toLong())) }
    }
    else -> {
        val y = Dates.parse(anchor).year
        val first = java.time.LocalDate.of(y, 1, 1)
        (0 until (if (first.isLeapYear) 366 else 365)).map { Dates.key(first.plusDays(it.toLong())) }
    }
}

private fun shiftAnchor(mode: String, anchor: String, dir: Int): String = when (mode) {
    "day" -> Dates.addDays(anchor, dir.toLong())
    "week" -> Dates.addDays(anchor, 7L * dir)
    "month" -> Dates.key(Dates.parse(anchor).plusMonths(dir.toLong()))
    else -> Dates.key(Dates.parse(anchor).plusYears(dir.toLong()))
}

private fun periodTitle(mode: String, keys: List<String>, anchor: String): String {
    val d = Dates.parse(anchor)
    return when (mode) {
        "day" -> Dates.longDate(anchor)
        "week" -> "${Dates.shortDate(keys.first())} – ${Dates.shortDate(keys.last())}"
        "month" -> "${Dates.MONTHS[d.monthValue - 1]} ${d.year}"
        else -> d.year.toString()
    }
}

private fun perLabel(mode: String): String = when (mode) {
    "day" -> "اليوم"
    "week" -> "الأسبوع"
    "month" -> "الشهر"
    else -> "السنة"
}

private class StatsAgg(
    val n: Int,
    val tracked: Int,
    val pray: Int,
    val done: Int,
    val total: Int,
    val spend: Double,
    val spendBy: Map<String, Double>,
    val km: Double,
    val min: Int,
    val rides: Int,
    val bikeDays: Int,
    val avg: Double?
)

private fun statsAgg(
    keys: List<String>,
    scores: Map<String, Int>,
    prayers: List<com.ahmed.yawmi.data.PrayerEntity>,
    tasks: List<com.ahmed.yawmi.data.TaskEntity>,
    expenses: List<com.ahmed.yawmi.data.ExpenseEntity>,
    trips: List<com.ahmed.yawmi.data.TripEntity>
): StatsAgg {
    val trackedScores = keys.mapNotNull { scores[it] }
    val pray = prayers.count { it.dayKey in keys && it.done }
    val inKeys = tasks.filter { it.dayKey in keys }
    val sp = expenses.filter { it.dayKey in keys }
    val tr = trips.filter { it.dayKey in keys }
    val by = HashMap<String, Double>()
    sp.forEach { by[it.cat] = (by[it.cat] ?: 0.0) + it.amount }
    return StatsAgg(
        n = keys.size,
        tracked = trackedScores.size,
        pray = pray,
        done = inKeys.count { it.done },
        total = inKeys.size,
        spend = sp.sumOf { it.amount },
        spendBy = by,
        km = tr.sumOf { it.km },
        min = tr.sumOf { it.minutes },
        rides = tr.size,
        bikeDays = tr.map { it.dayKey }.distinct().size,
        avg = if (trackedScores.isEmpty()) null else trackedScores.average()
    )
}

@Composable
fun StatsScreen(vm: MainVm) {
    val p = LocalPal.current
    val today = Dates.todayKey()
    var mode by remember { mutableStateOf("week") }
    var anchor by remember { mutableStateOf(today) }

    val cur = remember(mode, anchor) { periodKeys(mode, anchor) }
    val prevKeys = remember(mode, anchor) { periodKeys(mode, shiftAnchor(mode, anchor, -1)) }
    val from = remember(cur, prevKeys) { minOf(cur.first(), prevKeys.first()) }
    val to = remember(cur, prevKeys) { maxOf(cur.last(), prevKeys.last()) }

    val prayers by remember(from, to) { vm.prayersRange(from, to) }.collectAsState(initial = emptyList())
    val wird by remember(from, to) { vm.wirdRange(from, to) }.collectAsState(initial = emptyList())
    val tasks by remember(from, to) { vm.taskRange(from, to) }.collectAsState(initial = emptyList())
    val expenses by remember(from, to) { vm.expenseRange(from, to) }.collectAsState(initial = emptyList())
    val trips by remember(from, to) { vm.tripRange(from, to) }.collectAsState(initial = emptyList())
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val logs by remember { vm.allHabitLogs() }.collectAsState(initial = emptyList())
    val goals by remember { vm.goals() }.collectAsState(initial = emptyList())
    val dayRows by remember(from, to) { vm.dayFlowRange(from, to) }.collectAsState(initial = emptyList())

    val scores = remember(prayers, wird, tasks, habits, logs, from, to) {
        dayScores(from, to, prayers, wird, tasks, habits, logs)
    }

    val a = remember(scores, prayers, tasks, expenses, trips, cur) {
        statsAgg(cur, scores, prayers, tasks, expenses, trips)
    }
    val pv = remember(scores, prayers, tasks, expenses, trips, prevKeys) {
        statsAgg(prevKeys, scores, prayers, tasks, expenses, trips)
    }

    val isCurrent = when (mode) {
        "day" -> anchor == today
        "week" -> Dates.weekStart(anchor) == Dates.weekStart(today)
        "month" -> anchor.take(7) == today.take(7)
        else -> anchor.take(4) == today.take(4)
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // ---- period picker + date nav, one card as on the web ----
        YCard(accent = p.camp) {
            Row(
                Modifier.fillMaxWidth().padding(bottom = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    Modifier.clip(RoundedCornerShape(10.dp)).background(p.sunk).padding(3.dp),
                    horizontalArrangement = Arrangement.spacedBy(2.dp)
                ) {
                    MODES.forEach { m ->
                        val on = mode == m.first
                        Box(
                            Modifier.clip(RoundedCornerShape(8.dp))
                                .background(if (on) p.surface else Color.Transparent)
                                .clickable {
                                    mode = m.first
                                    anchor = today
                                }
                                .padding(horizontal = 13.dp, vertical = 6.dp)
                        ) {
                            Text(
                                m.second,
                                color = if (on) p.ink else p.ink2,
                                fontSize = 14.sp,
                                fontWeight = if (on) FontWeight.SemiBold else FontWeight.Medium
                            )
                        }
                    }
                }
                if (!isCurrent) {
                    YBtn("دلوقتي", { anchor = today }, color = p.camp)
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                NavBtn("›") { anchor = shiftAnchor(mode, anchor, -1) }
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        periodTitle(mode, cur, anchor),
                        color = p.ink,
                        fontSize = 17.sp,
                        fontWeight = FontWeight.SemiBold
                    )
                    Text(
                        if (mode == "day") Dates.parse(anchor).year.toString()
                        else "${a.tracked} من ${a.n} يوم مسجل",
                        color = p.muted,
                        fontSize = 13.sp
                    )
                }
                NavBtn("‹") { anchor = shiftAnchor(mode, anchor, 1) }
            }
        }

        // ---- the score card ----
        val delta = if (a.avg != null && pv.avg != null) (a.avg!! - pv.avg!!).roundToInt() else null
        val taskPct = if (a.total == 0) 0f else a.done.toFloat() / a.total.toFloat()
        val prayPct = a.pray.toFloat() / (maxOf(1, cur.count { it <= today })).toFloat() / 5f
        YCard(accent = p.camp) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (a.avg == null) {
                    Text(
                        "—",
                        color = p.ink,
                        fontSize = 34.sp,
                        fontWeight = FontWeight.Bold,
                        lineHeight = 46.sp
                    )
                } else {
                    Text(
                        a.avg!!.roundToInt().toString(),
                        color = p.ink,
                        fontSize = 46.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = DisplayFont,
                        lineHeight = 46.sp
                    )
                }
                Text(
                    "%",
                    color = p.ink2,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.Medium,
                    modifier = Modifier.padding(start = 2.dp, bottom = 10.dp)
                )
                Spacer(Modifier.width(16.dp))
                Column {
                    Box(
                        Modifier.clip(RoundedCornerShape(50)).background(p.accentSoft)
                            .padding(horizontal = 10.dp, vertical = 2.dp)
                    ) {
                        Text(
                            if (a.avg == null) "مفيش بيانات" else Catalog.level(a.avg!!.roundToInt()),
                            color = p.accent,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }
                    Text(
                        "متوسط درجة اليوم (مهام + صلاة)",
                        color = p.muted,
                        fontSize = 13.sp,
                        modifier = Modifier.padding(top = 4.dp)
                    )
                    if (delta != null) {
                        Text(
                            when {
                                delta == 0 -> "زي الفترة اللي فاتت"
                                delta > 0 -> "▲ أحسن بـ $delta نقطة من الفترة اللي فاتت"
                                else -> "▼ أقل بـ ${abs(delta)} نقطة من الفترة اللي فاتت"
                            },
                            color = if (delta >= 0) p.good else p.danger,
                            fontSize = 13.sp
                        )
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
            Meter(
                "المهام",
                if (a.total == 0) "مفيش مهام" else "${a.done} من ${a.total}",
                taskPct,
                p.task
            )
            Meter(
                "الصلاة",
                "${a.pray} من ${maxOf(1, cur.count { it <= today }) * 5}",
                prayPct,
                p.pray
            )
        }

        // ---- achievement chart ----
        val items = chartItems(mode, cur, scores)
        YCard(accent = p.camp) {
            Head(
                "درجة الإنجاز (مهام + صلاة) " + if (mode == "year") "شهر بشهر" else "يوم بيوم",
                null,
                null
            )
            Bars(items, 100f, p.ink, 190.dp)
            Spacer(Modifier.height(8.dp))
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(Modifier.size(10.dp).clip(RoundedCornerShape(3.dp)).background(p.ink))
                Text(
                    if (mode == "year") "متوسط الشهر" else "تحقيق اليوم",
                    color = p.ink2,
                    fontSize = 13.sp
                )
                Text("100% = حققت هدف المهام والصلاة", color = p.muted, fontSize = 13.sp)
            }
        }

        // ---- prayer ----
        run {
            val elapsed = maxOf(1, cur.count { it <= today })
            val full = cur.count { k -> prayers.count { it.dayKey == k && it.done } == 5 }
            YCard(accent = p.pray) {
                Head("الصلاة", "${a.pray} من ${elapsed * 5} صلاة", null)
                Odo(
                    listOf(
                        a.pray.toString() to "صلاة في ${perLabel(mode)}",
                        "${(a.pray.toFloat() / (elapsed * 5) * 100).roundToInt()}%" to "نسبة الالتزام (من 5 يوميًا)",
                        full.toString() to "يوم اتصلّي فيه الخمسة"
                    ),
                    p.pray
                )
                Bars(
                    chartItems(mode, cur) { k -> prayers.count { it.dayKey == k && it.done }.toFloat() },
                    5f, p.pray, 170.dp
                )
                Spacer(Modifier.height(14.dp))
                Catalog.PR.forEach { pr ->
                    val c = prayers.count { it.dayKey in cur && it.name == pr.first && it.done }
                    Meter(pr.second, "$c من $elapsed", c.toFloat() / elapsed, p.pray)
                }
            }
        }

        // ---- Glow up ----
        if (goals.isNotEmpty()) {
            val doneList = goals.filter { it.doneAt != null && it.doneAt in cur }
            val added = goals.count { it.start in cur }
            val open = goals.count { it.start <= cur.last() && (it.doneAt == null || it.doneAt > cur.last()) }
            YCard(accent = p.funColor) {
                Head("Glow up ✨", "${doneList.size} هدف اتحقق في ${perLabel(mode)}", null)
                Odo(
                    listOf(
                        doneList.size.toString() to "اتحقق في ${perLabel(mode)}",
                        added.toString() to "اتضاف في ${perLabel(mode)}",
                        open.toString() to "لسه مفتوح"
                    ),
                    p.funColor
                )
                Bars(
                    chartItems(mode, cur) { k ->
                        goals.count { it.doneAt == k }.toFloat()
                    },
                    maxOf(4f, goals.count { it.doneAt != null }.toFloat()),
                    p.funColor, 170.dp
                )
                Text(
                    "اللي اتحقق في الفترة",
                    color = p.ink2,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.padding(top = 14.dp, bottom = 2.dp)
                )
                if (doneList.isEmpty()) {
                    Empty("مفيش أهداف اتحققت في الفترة دي.")
                } else {
                    doneList.forEach { g -> GlowRow(g, p.funColor) }
                }
            }
        }

        // ---- spending ----
        if (expenses.isNotEmpty()) {
            val days = cur.count { k -> expenses.any { it.dayKey == k && it.amount > 0 } }
            val maxDay = cur.maxOfOrNull { k -> expenses.filter { it.dayKey == k }.sumOf { it.amount } } ?: 0.0
            YCard(accent = p.spend) {
                Head("المصروفات", "$days يوم فيه مصروفات", null)
                Odo(
                    listOf(
                        Dates.num(a.spend) to "جنيه في ${perLabel(mode)}",
                        Dates.num(if (days == 0) 0.0 else a.spend / days) to "متوسط يوم الصرف",
                        Dates.num(maxDay) to "أعلى يوم"
                    ),
                    p.spend
                )
                Bars(
                    chartItems(mode, cur) { k ->
                        expenses.filter { it.dayKey == k }.sumOf { it.amount }.toFloat()
                    },
                    maxOf(10f, maxDay.toFloat()),
                    p.spend, 190.dp
                )
                Spacer(Modifier.height(14.dp))
                Catalog.SPC.sortedByDescending { a.spendBy[it.first] ?: 0.0 }.forEach { c ->
                    val v = a.spendBy[c.first] ?: 0.0
                    if (v > 0) {
                        Meter(
                            c.second,
                            "${Dates.num(v)} جنيه",
                            (v / maxOf(0.01, a.spend)).toFloat(),
                            p.spend
                        )
                    }
                }
            }
        }

        // ---- trips ----
        if (trips.isNotEmpty()) {
            YCard(accent = p.funColor) {
                Head(
                    "الرحلات 🚲",
                    "${a.rides} رحلة في ${a.bikeDays} يوم",
                    null
                )
                Odo(
                    listOf(
                        Dates.num(a.km) to "كيلو في ${perLabel(mode)}",
                        (if (a.min == 0) "0 س" else "${a.min / 60} س ${a.min % 60} د") to "ساعات الركوب",
                        (if (a.min == 0) 0 else (a.km / (a.min / 60.0)).roundToInt()).toString() to "متوسط السرعة (كم/س)"
                    ),
                    p.funColor
                )
                Bars(
                    chartItems(mode, cur) { k ->
                        trips.filter { it.dayKey == k }.sumOf { it.km }.toFloat()
                    },
                    maxOf(10f, trips.maxOfOrNull { it.km.toFloat() } ?: 10f),
                    p.funColor, 190.dp
                )
            }
        }

        // ---- mood + energy ----
        run {
            val withRv = dayRows.filter { it.rvE != null || it.rvM != null || it.rvF != null }
            fun avgOf(pick: (com.ahmed.yawmi.data.DayEntity) -> Int?): String {
                val vals = withRv.mapNotNull(pick)
                return if (vals.isEmpty()) "-" else String.format(java.util.Locale.US, "%.1f", vals.average())
            }
            YCard(accent = p.camp) {
                Head("الطاقة والمزاج والتركيز", "التقييم من ١ لـ ٥", null)
                if (withRv.isEmpty()) {
                    Empty("سجّل مراجعة يومك من شاشة اليوم وهيظهر هنا.")
                } else {
                    Odo(
                        listOf(
                            avgOf { it.rvE } to "الطاقة",
                            avgOf { it.rvM } to "المزاج",
                            avgOf { it.rvF } to "التركيز"
                        ),
                        p.camp
                    )
                    Text(
                        "${withRv.size} يوم فيه مراجعة في الفترة",
                        color = p.muted,
                        fontSize = 12.sp
                    )
                }
            }
        }

        // ---- commitment map ----
        run {
            val start = Dates.addDays(Dates.weekStart(today), -119)
            val cells = (0 until 126).map { i ->
                val k = Dates.addDays(start, i.toLong())
                if (k > today) null else scores[k]
            }
            val active = cells.count { (it ?: 0) > 0 }
            YCard(accent = p.camp) {
                Head("خريطة الالتزام", "$active يوم نشط في ١٨ أسبوع", null)
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(3.dp)
                ) {
                    (0 until 18).forEach { w ->
                        Column(verticalArrangement = Arrangement.spacedBy(3.dp), modifier = Modifier.weight(1f)) {
                            (0 until 7).forEach { d ->
                                val v = cells.getOrNull(w * 7 + d)
                                val lvl = when {
                                    v == null -> -1
                                    v <= 0 -> 0
                                    v < 34 -> 1
                                    v < 67 -> 2
                                    v < 100 -> 3
                                    else -> 4
                                }
                                Box(
                                    Modifier.fillMaxWidth().height(14.dp)
                                        .clip(RoundedCornerShape(3.dp))
                                        .background(
                                            when {
                                                lvl < 0 -> Color.Transparent
                                                lvl == 0 -> p.grid
                                                else -> p.accent.copy(alpha = lvl * 0.25f)
                                            }
                                        )
                                )
                            }
                        }
                    }
                }
                Text(
                    "الصلاة + الورد والأذكار + العادات",
                    color = p.muted,
                    fontSize = 12.sp,
                    modifier = Modifier.padding(top = 8.dp)
                )
            }
        }
    }
}

@Composable
private fun NavBtn(sym: String, onClick: () -> Unit) {
    val p = LocalPal.current
    Box(
        Modifier.size(34.dp).clip(RoundedCornerShape(10.dp)).background(p.sunk)
            .clickable { onClick() },
        contentAlignment = Alignment.Center
    ) { Text(sym, color = p.ink, fontSize = 17.sp) }
}

@Composable
private fun Meter(name: String, value: String, frac: Float, color: Color) {
    val p = LocalPal.current
    Column(Modifier.padding(bottom = 12.dp)) {
        Row(
            Modifier.fillMaxWidth().padding(bottom = 5.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(Modifier.size(10.dp).clip(RoundedCornerShape(3.dp)).background(color))
            Spacer(Modifier.width(7.dp))
            Text(name, color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
            Text(value, color = p.ink2, fontSize = 14.sp, fontWeight = FontWeight.Medium)
        }
        Track(frac, color, 8.dp)
    }
}

@Composable
private fun Odo(rows: List<Pair<String, String>>, color: Color) {
    val p = LocalPal.current
    Row(
        Modifier.fillMaxWidth().padding(bottom = 14.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        rows.forEach { r ->
            Column(
                Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).background(p.surface)
                    .border(1.dp, color.copy(alpha = 0.28f), RoundedCornerShape(12.dp))
                    .padding(horizontal = 4.dp, vertical = 10.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Text(
                    r.first,
                    color = color,
                    fontSize = 26.sp,
                    fontWeight = FontWeight.Bold,
                    fontFamily = DisplayFont,
                    lineHeight = 30.sp,
                    textAlign = TextAlign.Center
                )
                Text(
                    r.second,
                    color = p.ink2,
                    fontSize = 12.sp,
                    textAlign = TextAlign.Center
                )
            }
        }
    }
}

@Composable
private fun GlowRow(g: GoalEntity, color: Color) {
    val p = LocalPal.current
    Row(
        Modifier.fillMaxWidth().padding(bottom = 10.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(color.copy(alpha = 0.12f))
            .border(1.dp, color.copy(alpha = 0.4f), RoundedCornerShape(12.dp))
            .padding(14.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(g.text, color = p.ink, fontSize = 17.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
        Text(
            g.doneAt?.let { Dates.shortDate(it) } ?: "",
            color = color,
            fontSize = 13.sp,
            fontWeight = FontWeight.SemiBold
        )
    }
}

/** One value per bar: a day, or a month average for the yearly view. */
private fun chartItems(
    mode: String,
    keys: List<String>,
    scores: Map<String, Int>
): List<Pair<String, Float>> = chartItems(mode, keys) { k -> (scores[k] ?: 0).toFloat() }

private fun chartItems(
    mode: String,
    keys: List<String>,
    value: (String) -> Float
): List<Pair<String, Float>> {
    if (mode != "year") {
        return keys.map { k -> Dates.parse(k).dayOfMonth.toString() to value(k) }
    }
    val byMonth = LinkedHashMap<Int, MutableList<Float>>()
    keys.forEach { k ->
        val v = value(k)
        if (v > 0) byMonth.getOrPut(Dates.parse(k).monthValue) { ArrayList() }.add(v)
    }
    return (1..12).map { m ->
        val vals = byMonth[m]
        m.toString() to (if (vals == null) 0f else vals.average().toFloat())
    }
}

@Composable
private fun Bars(items: List<Pair<String, Float>>, maxV: Float, color: Color, height: Dp) {
    val p = LocalPal.current
    val n = items.size.coerceAtLeast(1)
    val labelEvery = if (n <= 12) 1 else if (n <= 14) 1 else 5
    Column {
        Row(
            Modifier.fillMaxWidth().height(height),
            horizontalArrangement = Arrangement.spacedBy(2.dp),
            verticalAlignment = Alignment.Bottom
        ) {
            items.forEach { it ->
                val frac = (it.second / maxV).coerceIn(0f, 1f)
                Box(
                    Modifier.weight(1f).fillMaxHeight().padding(top = 2.dp),
                    contentAlignment = Alignment.BottomCenter
                ) {
                    if (frac <= 0f) {
                        Box(Modifier.fillMaxWidth().height(2.dp).clip(RoundedCornerShape(1.dp)).background(color.copy(alpha = 0.25f)))
                    } else {
                        Box(
                            Modifier.fillMaxWidth()
                                .fillMaxHeight(if (frac < 0.04f) 0.04f else frac)
                                .clip(RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp))
                                .background(color)
                        )
                    }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
            items.forEachIndexed { i, it ->
                Text(
                    if (i % labelEvery == 0) it.first else "",
                    color = p.muted,
                    fontSize = 11.sp,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}
