package com.ahmed.yawmi.ui.screens

import android.Manifest
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.domain.DeviceCal
import com.ahmed.yawmi.domain.Ics
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/* الاستيراد: the phone calendar in both directions, and a Moodle calendar feed by URL. */

@Composable
fun ImportScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    val today = Dates.todayKey()
    val monthStart = today.take(8) + "01"
    val monthEnd = Dates.key(Dates.parse(monthStart).plusMonths(1).minusDays(1))

    var device by remember { mutableStateOf<List<DeviceCal.Ev>>(emptyList()) }
    var moodleUrl by remember { mutableStateOf("") }
    var ics by remember { mutableStateOf<List<Ics.Item>>(emptyList()) }
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }

    val askRead = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (ok) {
            device = DeviceCal.events(
                ctx,
                Dates.parse(monthStart).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli(),
                Dates.parse(monthEnd).plusDays(1).atStartOfDay(java.time.ZoneId.systemDefault()).toInstant().toEpochMilli()
            )
            status = if (device.isEmpty()) "مفيش مواعيد في تقويم الموبايل الشهر ده." else "لاقيت ${device.size} موعد."
        } else status = "محتاج إذن التقويم عشان أقدر أقراه."
    }
    val askWrite = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (!ok) status = "محتاج إذن التقويم عشان أكتب فيه."
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        YCard(accent = p.spend) {
            Head("تقويم الموبايل", if (device.isEmpty()) "" else "${device.size} موعد", p.spend)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                YBtn("اقرأ مواعيد الشهر", {
                    if (DeviceCal.canRead(ctx)) askRead.launch(Manifest.permission.READ_CALENDAR)
                    else askRead.launch(Manifest.permission.READ_CALENDAR)
                }, primary = true, color = p.spend)
                YBtn("صدّر مواعيدي للتقويم", {
                    if (!DeviceCal.canWrite(ctx)) {
                        askWrite.launch(Manifest.permission.WRITE_CALENDAR)
                    } else {
                        scope.launch {
                            busy = true
                            var n = 0
                            val days = (0 until 31).map { Dates.addDays(monthStart, it.toLong()) }.filter { it <= monthEnd }
                            days.forEach { k ->
                                val list = withContext(Dispatchers.IO) { vm.assistantAppts(k) }
                                list.forEach { a ->
                                    val start = Ics.stamp(k, a.startTime)
                                    if (withContext(Dispatchers.IO) {
                                            DeviceCal.addEvent(ctx, a.title, start, start + 60 * 60 * 1000L)
                                        }
                                    ) n++
                                }
                            }
                            status = "صدّرت $n موعد للتقويم."
                            busy = false
                        }
                    }
                }, color = p.spend)
            }
            if (device.isNotEmpty()) {
                Spacer(Modifier.height(10.dp))
                device.take(20).forEach { ev ->
                    val k = Dates.key(
                        java.time.Instant.ofEpochMilli(ev.start).atZone(java.time.ZoneId.systemDefault()).toLocalDate()
                    )
                    val t = Dates.hm(ev.start)
                    Line {
                        Column(Modifier.weight(1f)) {
                            Text(ev.title, color = p.ink, fontSize = 14.sp)
                            Text("${Dates.shortDate(k)} · $t", color = p.muted, fontSize = 12.sp)
                        }
                        YBtn("ضيف", {
                            scope.launch {
                                vm.assistantAddAppt(k, ev.title.ifBlank { "موعد" }, t)
                                status = "ضفت «${ev.title}» يوم ${Dates.shortDate(k)}."
                            }
                        }, color = p.spend)
                    }
                }
            }
        }

        YCard(accent = p.log) {
            Head("تقويم Moodle", if (ics.isEmpty()) "" else "${ics.size} موعد", p.log)
            YField(moodleUrl, { moodleUrl = it }, "لينك تقويم Moodle (ics)")
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                YBtn(if (busy) "بيجيب…" else "هات المواعيد", {
                    val u = moodleUrl.trim()
                    if (u.startsWith("http")) {
                        scope.launch {
                            busy = true
                            val got = withContext(Dispatchers.IO) { Ics.fetch(u) }
                            ics = got
                            status = if (got.isEmpty()) "مقدرتش أقرأ التقويم من اللينك ده."
                            else "لاقيت ${got.size} موعد في Moodle."
                            busy = false
                        }
                    } else status = "حط لينك يبدأ بـhttp."
                }, primary = true, color = p.log)
                if (ics.isNotEmpty()) {
                    YBtn("استورد الكل", {
                        scope.launch {
                            busy = true
                            ics.forEach { item ->
                                withContext(Dispatchers.IO) {
                                    vm.assistantAddAppt(item.day, item.title, item.time ?: "09:00")
                                }
                            }
                            status = "استوردت ${ics.size} موعد من Moodle."
                            ics = emptyList()
                            busy = false
                        }
                    }, color = p.log)
                }
            }
            if (ics.isNotEmpty()) {
                Spacer(Modifier.height(10.dp))
                ics.take(12).forEach { item ->
                    Line {
                        Text(item.title, color = p.ink, fontSize = 14.sp, modifier = Modifier.weight(1f))
                        Text(
                            Dates.shortDate(item.day) + (item.time?.let { " · $it" } ?: ""),
                            color = p.muted,
                            fontSize = 12.sp
                        )
                    }
                }
            }
        }

        if (status.isNotBlank()) {
            YCard { Empty(status) }
        }
    }
}
