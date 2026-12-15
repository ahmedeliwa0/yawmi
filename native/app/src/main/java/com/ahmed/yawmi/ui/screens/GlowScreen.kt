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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.GoalEntity
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Chip
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Track
import com.ahmed.yawmi.ui.Label
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.Tick
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal
import java.time.temporal.ChronoUnit

@Composable
fun GlowScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val goals by remember { vm.goals() }.collectAsState(initial = emptyList())

    var text by remember { mutableStateOf("") }
    var deadline by remember { mutableStateOf<String?>(null) }
    var remind by remember { mutableStateOf("") }

    var stepText by remember { mutableStateOf(mapOf<String, String>()) }

    val open = goals.filter { it.doneAt == null }
    val done = goals.filter { it.doneAt != null }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("Glow up", color = p.log, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        // The horizon the web's Glow up card reads: this month, this year, or everything.
        var horizon by remember { mutableStateOf("month") }
        val today = Dates.todayKey()
        val start = when (horizon) {
            "month" -> today.take(8) + "01"
            "year" -> today.take(5) + "01-01"
            else -> "0000-01-01"
        }
        val doneIn = goals.count { it.doneAt != null && it.doneAt!! >= start }
        val addedIn = goals.count { it.start >= start }
        val openNow = goals.count { it.start <= today && (it.doneAt == null || it.doneAt!! > today) }
        YCard {
            Head(
                "الأفق",
                when (horizon) {
                    "month" -> "الشهر ده"
                    "year" -> "السنة دي"
                    else -> "كل حاجة"
                },
                p.log
            )
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                listOf("month" to "الشهر", "year" to "السنة", "all" to "الكل").forEach { h ->
                    Chip(h.second, horizon == h.first, p.log) { horizon = h.first }
                }
            }
            Spacer(Modifier.height(12.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                GlowStat("$doneIn", "اتحقق", p.log, Modifier.weight(1f))
                GlowStat("$addedIn", "اتضاف", p.ink2, Modifier.weight(1f))
                GlowStat("$openNow", "لسه مفتوح", p.muted, Modifier.weight(1f))
            }
            Spacer(Modifier.height(12.dp))
            Track(
                if (doneIn + openNow == 0) 0f else doneIn.toFloat() / (doneIn + openNow).toFloat(),
                p.log,
                8.dp
            )
            Text(
                if (doneIn + openNow == 0) "مفيش أهداف في الفترة دي."
                else "$doneIn من ${doneIn + openNow} هدف اتحقق في الفترة",
                color = p.muted,
                fontSize = 12.sp,
                modifier = Modifier.padding(top = 6.dp)
            )
        }

        YCard {
            Head("هدف جديد", if (open.isEmpty()) "" else "${open.size} شغال", p.log)
            Label("الهدف")
            YField(text, { text = it }, "مثلًا: أخس ٥ كيلو")
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Box(
                    Modifier.clip(RoundedCornerShape(9.dp))
                        .background(if (deadline == null) Color.Transparent else p.accentSoft)
                        .border(1.dp, if (deadline == null) p.line else p.accent, RoundedCornerShape(9.dp))
                        .clickable {
                            val cal = java.util.Calendar.getInstance()
                            DatePickerDialog(ctx, { _, y, m, d ->
                                deadline = String.format(java.util.Locale.US, "%04d-%02d-%02d", y, m + 1, d)
                            }, cal.get(java.util.Calendar.YEAR), cal.get(java.util.Calendar.MONTH), cal.get(java.util.Calendar.DAY_OF_MONTH)).show()
                        }
                        .padding(horizontal = 12.dp, vertical = 9.dp)
                ) {
                    Text(
                        deadline?.let { "⏳ " + Dates.shortDate(it) } ?: "ميعاد (اختياري)",
                        color = if (deadline == null) p.muted else p.accent, fontSize = 12.sp
                    )
                }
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
                        if (remind.isEmpty()) "⏰ تذكير" else remind,
                        color = if (remind.isEmpty()) p.muted else p.accent, fontSize = 12.sp
                    )
                }
            }
            Spacer(Modifier.height(12.dp))
            YBtn("أضف الهدف", {
                vm.addGoal(text, deadline, remind)
                text = ""
                deadline = null
                remind = ""
            }, primary = true, color = p.log)
        }

        if (open.isEmpty() && done.isEmpty()) {
            YCard { Empty("مفيش أهداف لسه. ابدأ بأول هدف من فوق.") }
        }

        open.forEach { g ->
            val steps = parseSteps(g.stepsJson)
            YCard {
                Line {
                    Tick(false, { vm.toggleGoal(g.id, true) }, p.log)
                    Column(Modifier.weight(1f)) {
                        Text(g.text, color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
                        Text(subLine(g), color = p.muted, fontSize = 12.sp)
                        if (g.remindAt != null) Text("⏰ ${g.remindAt}", color = p.muted, fontSize = 12.sp)
                    }
                    Box(Modifier.size(28.dp).clickable { vm.delGoal(g.id) }, contentAlignment = Alignment.Center) {
                        Text("×", color = p.muted, fontSize = 18.sp)
                    }
                }
                if (steps.isNotEmpty()) {
                    Spacer(Modifier.height(4.dp))
                    steps.forEachIndexed { i, st ->
                        Line {
                            Tick(st.d, { vm.toggleStep(g.id, i) }, p.log)
                            Text(
                                st.t,
                                color = if (st.d) p.muted else p.ink,
                                fontSize = 14.sp,
                                modifier = Modifier.weight(1f)
                            )
                            Box(Modifier.size(26.dp).clickable { vm.delStep(g.id, i) }, contentAlignment = Alignment.Center) {
                                Text("×", color = p.muted, fontSize = 16.sp)
                            }
                        }
                    }
                    Text(
                        "${steps.count { it.d }} من ${steps.size} خطوة",
                        color = p.log, fontSize = 12.sp, modifier = Modifier.padding(top = 2.dp)
                    )
                }
                Line {
                    YField(
                        stepText[g.id] ?: "",
                        { v -> stepText = stepText + (g.id to v) },
                        "خطوة جديدة", Modifier.weight(1f)
                    )
                    YBtn("+", {
                        vm.addStep(g.id, stepText[g.id] ?: "")
                        stepText = stepText + (g.id to "")
                    }, color = p.log)
                }
            }
        }

        if (done.isNotEmpty()) {
            YCard {
                Head("اتحقق", "${done.size}", p.good)
                done.forEach { g ->
                    Line {
                        Tick(true, { vm.toggleGoal(g.id, false) }, p.good)
                        Text(g.text, color = p.muted, fontSize = 15.sp, modifier = Modifier.weight(1f))
                        Text(g.doneAt?.let { Dates.shortDate(it) } ?: "", color = p.muted, fontSize = 12.sp)
                        Box(Modifier.size(28.dp).clickable { vm.delGoal(g.id) }, contentAlignment = Alignment.Center) {
                            Text("×", color = p.muted, fontSize = 18.sp)
                        }
                    }
                }
            }
        }
    }
}

private data class Step(val t: String, val d: Boolean)

private fun parseSteps(json: String?): List<Step> {
    if (json.isNullOrBlank()) return emptyList()
    return try {
        val arr = org.json.JSONArray(json)
        (0 until arr.length()).map { i ->
            val o = arr.getJSONObject(i)
            Step(o.optString("t"), o.optBoolean("d", false))
        }
    } catch (e: Exception) {
        emptyList()
    }
}

private fun subLine(g: GoalEntity): String {
    val dl = g.deadline ?: return "بدأ ${Dates.shortDate(g.start)}"
    val left = ChronoUnit.DAYS.between(Dates.parse(Dates.todayKey()), Dates.parse(dl))
    return when {
        left > 0 -> "فاضل $left يوم · لحد ${Dates.shortDate(dl)}"
        left == 0L -> "آخر يوم النهارده"
        else -> "عدّى الميعاد بـ ${-left} يوم"
    }
}

@Composable
private fun GlowStat(value: String, label: String, color: Color, modifier: Modifier = Modifier) {
    val p = LocalPal.current
    Column(
        modifier.clip(RoundedCornerShape(12.dp)).background(p.surface)
            .border(1.dp, color.copy(alpha = 0.3f), RoundedCornerShape(12.dp))
            .padding(vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(value, color = color, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        Text(label, color = p.ink2, fontSize = 12.sp)
    }
}
