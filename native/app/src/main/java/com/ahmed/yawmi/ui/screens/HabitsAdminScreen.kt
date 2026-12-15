package com.ahmed.yawmi.ui.screens

import android.app.TimePickerDialog
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.foundation.layout.width
import com.ahmed.yawmi.data.HabitEntity
import com.ahmed.yawmi.domain.Catalog
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YField
import org.json.JSONArray
import org.json.JSONObject
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.HabitEntity
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.domain.Habits
import com.ahmed.yawmi.ui.Chip
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Label
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal
import java.util.UUID

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun HabitsAdminScreen(vm: MainVm) {
    val p = LocalPal.current
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val logs by remember { vm.allHabitLogs() }.collectAsState(initial = emptyList())
    val ctx = LocalContext.current

    var editId by remember { mutableStateOf<String?>(null) }
    var name by remember { mutableStateOf("") }
    var quit by remember { mutableStateOf(false) }
    var permanent by remember { mutableStateOf(true) }
    var days by remember { mutableStateOf("30") }
    var remind by remember { mutableStateOf("") }

    fun reset() {
        editId = null
        name = ""
        quit = false
        permanent = true
        days = "30"
        remind = ""
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("العادات", color = p.camp, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        YCard {
            Head(if (editId != null) "تعديل العادة" else if (quit) "عادة جديدة للإبطال" else "عادة جديدة", null, p.camp)
            Label("نوع العادة")
            Row(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Chip("🔁 عادة أعملها", !quit, p.camp) { quit = false }
                Chip("🚫 عادة أبطلها", quit, p.camp) { quit = true }
            }
            Label(if (quit) "اسم العادة اللي هتبطلها" else "اسم العادة")
            YField(name, { name = it }, if (quit) "مثلًا: التدخين / السكر / السوشيال ميديا" else "مثلًا: قراءة ورد")
            Spacer(Modifier.height(12.dp))
            Label(if (quit) "مدة الامتناع" else "المدة")
            Row(Modifier.fillMaxWidth().padding(bottom = 10.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Chip("للأبد", permanent, p.camp) { permanent = true }
                Chip("فترة مؤقتة", !permanent, p.camp) { permanent = false }
            }
            if (!permanent) {
                YField(days, { days = it.filter { c -> c.isDigit() } }, "عدد الأيام", Modifier.fillMaxWidth(), KeyboardType.Number)
                Spacer(Modifier.height(8.dp))
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(7, 21, 30, 66, 90).forEach { n ->
                        Chip("$n يوم", days == "$n", p.camp) { days = "$n" }
                    }
                }
            }
            Spacer(Modifier.height(12.dp))
            Label("تذكير يومي (اختياري)")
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
                Text(if (remind.isEmpty()) "اختار وقت" else remind, color = if (remind.isEmpty()) p.muted else p.accent, fontSize = 13.sp)
            }
            Spacer(Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                YBtn(if (editId != null) "حفظ التعديل" else if (quit) "أضف عادة الإبطال" else "أضف العادة", {
                    val t = name.trim()
                    if (t.isNotEmpty()) {
                        val old = habits.firstOrNull { it.id == editId }
                        val n = if (permanent) null else (days.toIntOrNull() ?: 30).coerceIn(1, 4000)
                        vm.saveHabit(
                            HabitEntity(
                                id = old?.id ?: ("h" + System.currentTimeMillis().toString(36) + UUID.randomUUID().toString().take(4)),
                                text = t,
                                quit = quit,
                                permanent = permanent,
                                start = if (permanent) old?.start else (old?.start ?: Dates.todayKey()),
                                days = n,
                                remindAt = remind.ifBlank { null },
                                levelsJson = old?.levelsJson,
                                createdAt = old?.createdAt ?: System.currentTimeMillis()
                            )
                        )
                        reset()
                    }
                }, primary = true, color = p.camp)
                if (editId != null) YBtn("إلغاء", { reset() })
            }
        }

        if (habits.isEmpty()) {
            YCard { Empty("مفيش عادات لسه. ابدأ بأول عادة من فوق.") }
        } else {
            habits.forEach { h ->
                val streak = Habits.streak(h, logs)
                val end = Habits.endKey(h)
                YCard {
                    Row(verticalAlignment = Alignment.Top) {
                        Column(Modifier.weight(1f)) {
                            Text(
                                (if (h.quit) "🚫 " else "") + h.text,
                                color = p.ink, fontSize = 16.sp, fontWeight = FontWeight.Bold
                            )
                            Text(
                                (if (h.quit) "عادة بتبطلها · " else "") +
                                    (if (h.permanent || h.days == null) "للأبد" else "مؤقتة ${h.days} يوم") +
                                    (if (h.remindAt != null) " · ⏰ ${h.remindAt}" else ""),
                                color = p.muted, fontSize = 12.sp
                            )
                            Text(
                                (if (h.quit) "امتنعت " else "عملتها ") + "$streak يوم · أطول فترة ورا بعض " +
                                    "${Habits.best(h, logs)} · آخر 30 يوم ${Habits.last30(h, logs)}",
                                color = p.ink2, fontSize = 12.sp, modifier = Modifier.padding(top = 4.dp)
                            )
                            if (end != null) Text("باقي لحد $end", color = p.muted, fontSize = 11.sp)
                        }
                        Row {
                            Box(Modifier.size(30.dp).clickable {
                                editId = h.id
                                name = h.text
                                quit = h.quit
                                permanent = h.permanent
                                days = (h.days ?: 30).toString()
                                remind = h.remindAt ?: ""
                            }, contentAlignment = Alignment.Center) { Text("✎", color = p.ink2, fontSize = 15.sp) }
                            Box(Modifier.size(30.dp).clickable { vm.delHabit(h.id) }, contentAlignment = Alignment.Center) {
                                Text("×", color = p.muted, fontSize = 18.sp)
                            }
                        }
                    }
                    LevelsEditor(vm, h)
                }
            }
        }
    }
}

/* The web lets him shape a habit's levels (a name and how many days each takes).
   This edits the same levelsJson the habit rows already read. */
@Composable
private fun LevelsEditor(vm: MainVm, h: HabitEntity) {
    val p = LocalPal.current
    val levels = Catalog.levels(h)
    var name by remember(h.id) { mutableStateOf("") }
    var days by remember(h.id) { mutableStateOf("14") }
    var open by remember(h.id) { mutableStateOf(false) }

    fun save(list: List<Catalog.Level>) {
        val arr = JSONArray()
        list.forEach { arr.put(JSONObject().put("n", it.n).put("d", it.d)) }
        vm.saveHabit(h.copy(levelsJson = if (list.isEmpty()) null else arr.toString()))
    }

    Column(Modifier.fillMaxWidth().padding(top = 10.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                if (levels.isEmpty()) "مفيش مستويات" else "المستويات: " +
                    levels.joinToString(" ← ") { "${it.n} (${it.d} يوم)" },
                color = p.ink2, fontSize = 12.sp, modifier = Modifier.weight(1f)
            )
            Box(Modifier.size(30.dp).clickable { open = !open }, contentAlignment = Alignment.Center) {
                Text(if (open) "−" else "+", color = p.accent, fontSize = 18.sp, fontWeight = FontWeight.Bold)
            }
        }
        if (open) {
            levels.forEachIndexed { i, l ->
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(top = 6.dp)) {
                    Text("${l.n} · ${l.d} يوم", color = p.ink, fontSize = 13.sp, modifier = Modifier.weight(1f))
                    Box(
                        Modifier.size(26.dp).clickable { save(levels.filterIndexed { j, _ -> j != i }) },
                        contentAlignment = Alignment.Center
                    ) { Text("×", color = p.muted, fontSize = 16.sp) }
                }
            }
            Row(
                Modifier.fillMaxWidth().padding(top = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Box(Modifier.weight(1f)) { YField(name, { name = it }, "اسم المستوى") }
                Box(Modifier.width(64.dp)) {
                    YField(days, { v -> days = v.filter { c -> c.isDigit() } }, "أيام", keyboard = KeyboardType.Number)
                }
                YBtn("أضف", {
                    val d = days.toIntOrNull() ?: 14
                    if (name.isNotBlank()) {
                        save(levels + Catalog.Level(name.trim(), d.coerceAtLeast(1)))
                        name = ""
                    }
                }, color = p.camp)
            }
        }
    }
}
