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
import com.ahmed.yawmi.domain.Camp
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
        val prog = Camp.progress(c, logs, today)
        val logged = logs.map { it.dayKey }.toSet().count { it >= c.start }

        YCard {
            Head(c.name, "يوم ${dayNo.coerceIn(1, c.days)} من ${c.days}", p.camp)
            Track(prog / 100f, p.camp, 8.dp)
            Text(
                "$prog% · $logged يوم متسجل",
                color = p.ink2, fontSize = 13.sp, modifier = Modifier.padding(top = 6.dp)
            )
            if (c.remindAt != null) Text("⏰ ${c.remindAt}", color = p.muted, fontSize = 12.sp)
        }

        YCard {
            Head("أهداف المعسكر", "${goals.size}", p.camp)
            if (goals.isEmpty()) Empty("ضيف أهداف المعسكر من تحت.")
            goals.forEach { g ->
                val on = logs.any { it.dayKey == vm.dayKey && it.goalId == g.id }
                Line {
                    Tick(on, { vm.toggleCampGoal(g.id) }, p.camp)
                    Text(
                        g.t,
                        color = if (on) p.muted else p.ink,
                        fontSize = 15.sp,
                        modifier = Modifier.weight(1f)
                    )
                    Box(Modifier.size(28.dp).clickable { vm.delCampGoal(g.id) }, contentAlignment = Alignment.Center) {
                        Text("×", color = p.muted, fontSize = 18.sp)
                    }
                }
            }
            Line {
                YField(goal, { goal = it }, "هدف جديد", Modifier.weight(1f))
                YBtn("+", {
                    vm.addCampGoal(goal)
                    goal = ""
                }, color = p.camp)
            }
        }

        YCard {
            YBtn("إنهاء المعسكر", { vm.delCamp() }, modifier = Modifier.fillMaxWidth())
        }
    }
}
