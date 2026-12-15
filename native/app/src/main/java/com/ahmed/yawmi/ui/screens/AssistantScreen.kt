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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.Auth
import com.ahmed.yawmi.domain.Ai
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

/* The command bar as a page: the same Worker the web talks to, and the same
   add/edit/delete/complete/cancel/list actions applied to the same rows. */

private data class Bubble(val text: String, val mine: Boolean)

@Composable
fun AssistantScreen(vm: MainVm) {
    val p = LocalPal.current
    val scope = rememberCoroutineScope()
    val today = Dates.todayKey()
    var text by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val msgs = remember {
        mutableStateListOf(
            Bubble("قولّي عايز تعمل إيه: «فكرني أذاكر فيزيا بكره الساعة ٦» أو «بكره عندي إيه؟»", false)
        )
    }
    val listState = rememberLazyListState()

    fun push(b: Bubble) {
        msgs.add(b)
        scope.launch { listState.animateScrollToItem(msgs.size - 1) }
    }

    fun send() {
        val q = text.trim()
        if (q.isEmpty() || busy) return
        text = ""
        push(Bubble(q, true))
        busy = true
        scope.launch {
            val token = try {
                Auth.user()?.getIdToken(false)?.await()?.token
            } catch (e: Exception) {
                null
            }
            val ctx = msgs.takeLast(6).map { it.text to "" }
            val reply = Ai.ask(token, q, ctx)
            if (reply.error.isNotBlank()) {
                push(Bubble(reply.error, false))
                busy = false
                return@launch
            }
            if (reply.answer.isNotBlank()) push(Bubble(reply.answer, false))
            if (reply.clarify.isNotBlank()) push(Bubble(reply.clarify, false))
            if (reply.actions.isNotEmpty()) {
                val lines = applyActions(vm, reply.actions, today)
                lines.forEach { push(Bubble(it, false)) }
            }
            busy = false
        }
    }

    Column(Modifier.fillMaxSize().padding(horizontal = 14.dp)) {
        LazyColumn(
            Modifier.weight(1f),
            state = listState,
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            item { Spacer(Modifier.height(6.dp)) }
            items(msgs.size) { i ->
                val m = msgs[i]
                Row(
                    Modifier.fillMaxWidth(),
                    horizontalArrangement = if (m.mine) Arrangement.Start else Arrangement.End
                ) {
                    Box(
                        Modifier
                            .fillMaxWidth(0.86f)
                            .clip(RoundedCornerShape(14.dp))
                            .background(if (m.mine) p.accentSoft else p.surface)
                            .border(1.dp, if (m.mine) p.accent.copy(alpha = 0.3f) else p.line, RoundedCornerShape(14.dp))
                            .padding(horizontal = 14.dp, vertical = 10.dp)
                    ) {
                        Text(m.text, color = p.ink, fontSize = 15.sp, lineHeight = 23.sp)
                    }
                }
            }
            item { Spacer(Modifier.height(8.dp)) }
        }
        Row(
            Modifier.fillMaxWidth().padding(bottom = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Box(Modifier.weight(1f)) {
                YField(text, { text = it }, if (busy) "لحظة…" else "اكتب الأمر")
            }
            Box(
                Modifier.size(44.dp).clip(RoundedCornerShape(10.dp))
                    .background(if (busy) p.muted else p.accent)
                    .clickable { send() },
                contentAlignment = Alignment.Center
            ) {
                Text("إرسال", color = p.accentInk, fontSize = 13.sp, fontWeight = FontWeight.SemiBold)
            }
        }
    }
}

private suspend fun applyActions(vm: MainVm, actions: List<Ai.Action>, today: String): List<String> {
    val out = ArrayList<String>()
    actions.forEach { a ->
        val day = Ai.resolveDay(a.day, today) ?: today
        val night = a.time.contains("ليل") || a.time.contains("مسا") || a.time.contains("بليل")
        val time = Ai.resolveTime(a.time, night)
        val dayLabel = Dates.longDate(day)
        when (a.op) {
            "add" -> {
                if (a.kind == "event") {
                    if (time == null) {
                        out.add("محتاج وقت للموعد «${a.title}».")
                    } else {
                        vm.assistantAddAppt(day, a.title, time)
                        out.add("عملت موعد «${a.title}» يوم $dayLabel الساعة $time.")
                    }
                } else {
                    vm.assistantAddTask(day, a.title, time)
                    out.add(
                        "حطيت مهمة «${a.title}» يوم $dayLabel" +
                            if (time != null) " الساعة $time." else "."
                    )
                }
            }
            "complete" -> {
                val hit = vm.assistantTasks(day).filter { it.text.contains(a.title, true) || a.title.isBlank() }
                if (hit.isEmpty()) out.add("مفيش مهمة اسمها «${a.title}» يوم $dayLabel.")
                else {
                    hit.forEach { vm.assistantSetTaskDone(it.id, true) }
                    out.add("خلصت «${hit.first().text}» يوم $dayLabel.")
                }
            }
            "delete" -> {
                val tasks = vm.assistantTasks(day).filter { a.title.isBlank() || it.text.contains(a.title, true) }
                val appts = vm.assistantAppts(day).filter { a.title.isBlank() || it.title.contains(a.title, true) }
                if (tasks.isEmpty() && appts.isEmpty()) out.add("مفيش حاجة بالاسم ده يوم $dayLabel.")
                else {
                    tasks.forEach { vm.assistantDelTask(it.id) }
                    appts.forEach { vm.assistantDelAppt(it.id) }
                    out.add("مسحت ${tasks.size + appts.size} حاجة يوم $dayLabel.")
                }
            }
            "cancel" -> {
                val tasks = if (a.kind == "event") emptyList() else vm.assistantTasks(day)
                val appts = if (a.kind == "task") emptyList() else vm.assistantAppts(day)
                tasks.forEach { vm.assistantDelTask(it.id) }
                appts.forEach { vm.assistantDelAppt(it.id) }
                out.add("لغيت ${tasks.size + appts.size} حاجة يوم $dayLabel.")
            }
            "edit" -> {
                val newDay = Ai.resolveDay(a.newDay, today) ?: day
                val newTime = Ai.resolveTime(a.newTime, false)
                val hit = vm.assistantTasks(day).filter { it.text.contains(a.title, true) }
                if (hit.isEmpty()) out.add("مفيش حاجة اسمها «${a.title}» أعدّلها.")
                else {
                    hit.forEach { t ->
                        vm.assistantDelTask(t.id)
                        vm.assistantAddTask(newDay, t.text, newTime ?: t.remindAt)
                    }
                    out.add("نقلت «${hit.first().text}» لـ ${Dates.longDate(newDay)}" + (newTime?.let { " الساعة $it" } ?: "") + ".")
                }
            }
            "list", "query" -> {
                val tasks = vm.assistantTasks(day)
                val appts = vm.assistantAppts(day)
                if (tasks.isEmpty() && appts.isEmpty()) {
                    out.add("مفيش حاجة يوم $dayLabel.")
                } else {
                    val sb = StringBuilder("$dayLabel:\n")
                    appts.sortedBy { it.startTime }.forEach { sb.append("• ${it.startTime} ${it.title}\n") }
                    tasks.forEach { sb.append(if (it.done) "✓ " else "• ").append(it.text).append('\n') }
                    out.add(sb.toString().trimEnd())
                }
            }
            else -> out.add("مش فاهم الأمر ده.")
        }
    }
    return out
}
