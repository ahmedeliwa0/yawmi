package com.ahmed.yawmi.ui.screens

import android.app.DatePickerDialog
import android.app.TimePickerDialog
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.CampEntity
import com.ahmed.yawmi.data.CampLogEntity
import com.ahmed.yawmi.domain.Camp
import kotlin.math.roundToInt
import com.ahmed.yawmi.domain.Dates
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
import com.ahmed.yawmi.ui.theme.LocalPal

@Composable
fun CampScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val camp by remember { vm.camp() }.collectAsState(initial = null)
    val today = Dates.todayKey()
    val logs by remember { vm.allCampLogs() }.collectAsState(initial = emptyList())

    var name by remember { mutableStateOf("") }
    var days by remember { mutableStateOf("21") }
    var start by remember { mutableStateOf(today) }
    var remind by remember { mutableStateOf("") }
    var goal by remember { mutableStateOf("") }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("المعسكر", color = p.camp, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        val c = camp
        if (c == null) {
            YCard {
                Head("معسكر جديد", null, p.camp)
                Label("اسم المعسكر")
                YField(name, { name = it }, "مثلًا: معسكر المذاكرة")
                Spacer(Modifier.height(10.dp))
                Label("عدد الأيام")
                YField(days, { days = it.filter { ch -> ch.isDigit() } }, "21", keyboard = KeyboardType.Number)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(7, 14, 21, 30, 40).forEach { n ->
                        Chip("$n", days == "$n", p.camp) { days = "$n" }
                    }
                }
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Box(
                        Modifier.clip(RoundedCornerShape(9.dp))
                            .background(p.accentSoft)
                            .border(1.dp, p.accent, RoundedCornerShape(9.dp))
                            .clickable {
                                val cal = java.util.Calendar.getInstance()
                                DatePickerDialog(ctx, { _, y, m, d ->
                                    start = String.format(java.util.Locale.US, "%04d-%02d-%02d", y, m + 1, d)
                                }, cal.get(java.util.Calendar.YEAR), cal.get(java.util.Calendar.MONTH), cal.get(java.util.Calendar.DAY_OF_MONTH)).show()
                            }
                            .padding(horizontal = 12.dp, vertical = 9.dp)
                    ) { Text("يبدأ ${Dates.shortDate(start)}", color = p.accent, fontSize = 12.sp) }
                    Box(
                        Modifier.clip(RoundedCornerShape(9.dp))
                            .background(if (remind.isEmpty()) Color.Transparent else p.accentSoft)
                            .border(1.dp, if (remind.isEmpty()) p.line else p.accent, RoundedCornerShape(9.dp))
                            .clickable {
                                val cal = java.util.Calendar.getInstance()
                                TimePickerDialog(ctx, { _, hh, mm ->
                                    remind = Dates.p2(hh) + ":" + Dates.p2(mm)
                                }, cal.get(java.util.Calendar.HOUR_OF_DAY), cal.get(java.util.Calendar.MINUTE), true).show()
                            }
                            .padding(horizontal = 12.dp, vertical = 9.dp)
                    ) {
                        Text(
                            if (remind.isEmpty()) "⏰ تذكير يومي" else remind,
                            color = if (remind.isEmpty()) p.muted else p.accent, fontSize = 12.sp
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                YBtn("ابدأ المعسكر", {
                    vm.saveCamp(name, days.toIntOrNull() ?: 21, start, remind)
                }, primary = true, color = p.camp)
            }
            return@Column
        }

        val goals = Camp.goals(c.goalsJson)
        val dayNo = Camp.dayNo(c, today)
        val end = Camp.endKey(c)
        val len = dayNo.coerceIn(1, c.days)
        val left = (Dates.parse(end).toEpochDay() - Dates.parse(today).toEpochDay()).toInt()
        val pct = (len.toFloat() / c.days * 100f).roundToInt().coerceIn(0, 100)
        val prog = Camp.progress(c, logs, today)
        val logged = logs.map { it.dayKey }.toSet().count { it >= c.start && it <= end }
        var bigText by remember(c.big) { mutableStateOf(c.big ?: "") }
        var goalText by remember { mutableStateOf("") }

        YCard(accent = p.camp) {
            Head(c.name, "يوم $len من ${c.days}", p.camp)
            if (!c.big.isNullOrBlank()) {
                Text(c.big!!, color = p.ink, fontSize = 16.sp, modifier = Modifier.padding(bottom = 12.dp))
            }
            Text("الوقت $pct% · فاضل $left يوم", color = p.muted, fontSize = 13.sp)
            Spacer(Modifier.height(6.dp))
            Track(pct / 100f, p.camp, 8.dp)
            Spacer(Modifier.height(14.dp))
            Text("تقدم الهدف $prog%", color = p.muted, fontSize = 13.sp)
            Spacer(Modifier.height(6.dp))
            Track(prog / 100f, p.pray, 8.dp)
            Spacer(Modifier.height(12.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text("⏰ تذكير يومي", color = p.muted, fontSize = 12.sp)
                Spacer(Modifier.size(8.dp))
                YBtn(if (c.remindAt == null) "اختار وقت" else c.remindAt!!, {
                    val cal = java.util.Calendar.getInstance()
                    TimePickerDialog(ctx, { _, hh, mm ->
                        vm.saveCamp(c.name, c.days, c.start, Dates.p2(hh) + ":" + Dates.p2(mm))
                    }, cal.get(java.util.Calendar.HOUR_OF_DAY), cal.get(java.util.Calendar.MINUTE), true).show()
                }, color = p.camp)
            }
            if (c.big.isNullOrBlank()) {
                Spacer(Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    YField(bigText, { bigText = it }, "الهدف الكبير", Modifier.weight(1f))
                    Spacer(Modifier.size(8.dp))
                    YBtn("احفظ", { vm.setCampBig(bigText) }, color = p.camp)
                }
            }
        }

        YCard(accent = p.camp) {
            Head("أهداف المعسكر (لكل يوم)", if (goals.isEmpty()) "" else "$prog%", p.camp)
            if (goals.isEmpty()) Empty("ضيف أهداف، وكل يوم من أيام المعسكر هتعلّمها.")
            goals.forEach { g ->
                val on = logs.any { it.dayKey == vm.dayKey && it.goalId == g.id }
                val hit = logs.count { it.goalId == g.id && it.dayKey >= c.start && it.dayKey <= end }
                Line {
                    Tick(on, { vm.toggleCampGoal(g.id) }, p.camp)
                    Column(Modifier.weight(1f)) {
                        Text(g.t, color = if (on) p.muted else p.ink, fontSize = 15.sp)
                        Text("$hit من $len يوم", color = p.muted, fontSize = 12.sp)
                    }
                    Box(Modifier.size(28.dp).clickable { vm.delCampGoal(g.id) }, contentAlignment = Alignment.Center) {
                        Text("×", color = p.muted, fontSize = 18.sp)
                    }
                }
            }
            Line {
                YField(goalText, { goalText = it }, "هدف جديد في المعسكر", Modifier.weight(1f))
                Spacer(Modifier.size(8.dp))
                YBtn("أضف", {
                    vm.addCampGoal(goalText)
                    goalText = ""
                }, color = p.camp)
            }
        }

        if (dayNo > c.days) {
            YCard {
                Text(
                    "مدة المعسكر خلّصت. اضغط انهاء المعسكر عشان نتيجته تتحفظ في السجل.",
                    color = p.ink2, fontSize = 14.sp
                )
            }
        }

        CampStats(vm, c, len, prog, goals, logs)

        YCard {
            YBtn("إنهاء المعسكر", {
                vm.endCamp(prog, "$logged من $len يوم مسجل · تقدّم الهدف $prog%")
            }, modifier = Modifier.fillMaxWidth(), color = p.camp)
        }

        val runs by remember { vm.campRuns() }.collectAsState(initial = emptyList())
        YCard(accent = p.camp) {
            Head("معسكرات فاتت", "${runs.size}", p.camp)
            if (runs.isEmpty()) Empty("لما تنهي معسكر هتتحفظ نتيجته هنا.")
            runs.reversed().forEach { r ->
                Line {
                    Column(Modifier.weight(1f)) {
                        Text(r.name, color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Text(
                            "${Dates.shortDate(r.start)} ← ${Dates.shortDate(r.end)} · ${r.len} من ${r.days} يوم · تقدّم الهدف ${r.progress}%",
                            color = p.muted, fontSize = 13.sp
                        )
                        if (!r.big.isNullOrBlank()) Text(r.big!!, color = p.ink2, fontSize = 13.sp)
                        if (!r.summary.isNullOrBlank()) Text(r.summary!!, color = p.muted, fontSize = 12.sp)
                    }
                    Box(Modifier.size(28.dp).clickable { vm.delCampRun(r.id) }, contentAlignment = Alignment.Center) {
                        Text("×", color = p.muted, fontSize = 18.sp)
                    }
                }
            }
        }
    }
}

/* إحصائيات المعسكر: كل اللي حصل في أيام المعسكر، زي كارت الويب. */
@Composable
private fun CampStats(
    vm: MainVm,
    c: CampEntity,
    len: Int,
    prog: Int,
    goals: List<Camp.Goal>,
    logs: List<CampLogEntity>
) {
    val p = LocalPal.current
    val today = Dates.todayKey()
    val end = Camp.endKey(c)
    val last = if (end > today) today else end
    val from = c.start

    val prayers by remember(from, last) { vm.prayersRange(from, last) }.collectAsState(initial = emptyList())
    val wird by remember(from, last) { vm.wirdRange(from, last) }.collectAsState(initial = emptyList())
    val tasks by remember(from, last) { vm.taskRange(from, last) }.collectAsState(initial = emptyList())
    val expenses by remember(from, last) { vm.expenseRange(from, last) }.collectAsState(initial = emptyList())
    val trips by remember(from, last) { vm.tripRange(from, last) }.collectAsState(initial = emptyList())
    val days by remember(from, last) { vm.dayFlowRange(from, last) }.collectAsState(initial = emptyList())
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val habitLogs by remember { vm.allHabitLogs() }.collectAsState(initial = emptyList())

    val scores = remember(prayers, wird, tasks, habits, habitLogs, from, last) {
        dayScores(from, last, prayers, wird, tasks, habits, habitLogs)
    }
    val tracked = scores.size
    val avg = if (scores.isEmpty()) null else scores.values.average().roundToInt()
    val doneTasks = tasks.count { it.done }
    val prayN = prayers.count { it.done }
    val rv = days.filter { it.rvE != null || it.rvM != null || it.rvF != null }
    fun rvAvg(pick: (com.ahmed.yawmi.data.DayEntity) -> Int?): String {
        val v = rv.mapNotNull(pick)
        return if (v.isEmpty()) "-" else String.format(java.util.Locale.US, "%.1f", v.average())
    }
    val habitDone = habitLogs.count { it.dayKey >= from && it.dayKey <= last }
    val spend = expenses.sumOf { it.amount }
    val km = trips.sumOf { it.km }
    val best = scores.maxByOrNull { it.value }?.key
    val worst = scores.minByOrNull { it.value }?.key

    YCard(accent = p.camp) {
        Head("إحصائيات المعسكر", null, p.camp)
        Text(
            "كل اللي حصل في أيام المعسكر: المهام والصلاة والعادات والمراجعة والصرف وغيرهم.",
            color = p.muted, fontSize = 13.sp, modifier = Modifier.padding(bottom = 6.dp)
        )
        StatLine("الأيام المسجلة", "$tracked من $len")
        StatLine("متوسط درجة اليوم", if (avg == null) null else "$avg%")
        StatLine("المهام", if (tasks.isEmpty()) null else "$doneTasks من ${tasks.size}")
        StatLine(
            "الصلوات",
            "$prayN (" + String.format(java.util.Locale.US, "%.1f", prayN.toDouble() / len.coerceAtLeast(1)) + " في اليوم)"
        )
        if (goals.isNotEmpty()) {
            StatLine("أهداف المعسكر (نسبة التنفيذ)", "$prog%")
            goals.forEach { g ->
                val hit = logs.count { it.goalId == g.id && it.dayKey >= c.start && it.dayKey <= end }
                StatLine("· ${g.t}", "$hit من $len يوم")
            }
        }
        StatLine("متوسط الطاقة", rvAvg { it.rvE })
        StatLine("متوسط المزاج", rvAvg { it.rvM })
        StatLine("متوسط التركيز", rvAvg { it.rvF })
        StatLine("التزام العادات", if (habits.isEmpty()) null else "$habitDone يوم")
        StatLine("المصروفات", if (spend > 0) Dates.num(spend) + " ج" else null)
        StatLine("الرحلات", if (km > 0) Dates.num(km) + " كم" else null)
        StatLine("أحسن يوم", best?.let { Dates.longDate(it) })
        StatLine("أضعف يوم", if (worst != null && worst != best) Dates.longDate(worst) else null)
    }
}

@Composable
private fun StatLine(label: String, value: String?) {
    val p = LocalPal.current
    if (value == null) return
    Line {
        Text(label, color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
        Text(value, color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.Medium)
    }
}
