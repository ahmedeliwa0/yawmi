package com.ahmed.yawmi.ui.screens

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.Auth
import com.ahmed.yawmi.domain.Camp
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal
import kotlin.math.roundToInt
import java.io.File

/* الاتصال، المزامنة، الاستخدام، المصادر، والأماكن — the five pages that were still missing. */

private fun online(ctx: Context): Boolean {
    val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager ?: return false
    val net = cm.activeNetwork ?: return false
    val caps = cm.getNetworkCapabilities(net) ?: return false
    return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
}

private fun ago(ts: Long): String {
    if (ts <= 0L) return "لسه ما زامنتش"
    val mins = (System.currentTimeMillis() - ts) / 60000
    return when {
        mins < 1 -> "دلوقتي"
        mins < 60 -> "من $mins دقيقة"
        mins < 1440 -> "من ${mins / 60} ساعة"
        else -> "من ${mins / 1440} يوم"
    }
}

@Composable
private fun Page(
    title: String,
    color: androidx.compose.ui.graphics.Color,
    content: @Composable androidx.compose.foundation.layout.ColumnScope.() -> Unit
) {
    val p = LocalPal.current
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(title, color = color, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }
        content()
    }
}

/** الاتصال: الحساب، الشبكة، آخر مزامنة. */
@Composable
fun ConnScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val user = Auth.user()
    val isOn = remember { online(ctx) }
    Page("الاتصال", p.accent) {
        YCard(accent = p.accent) {
            Head("الحساب", null, p.accent)
            Line(top = false) {
                Text("الحساب", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text(user?.email ?: "مش مسجل دخول", color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.Medium)
            }
            Line {
                Text("الشبكة", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text(if (isOn) "متصل" else "مش متصل", color = if (isOn) p.good else p.danger, fontSize = 15.sp)
            }
            Line {
                Text("آخر مزامنة", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text(ago(vm.syncAt), color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("المساحة المحلية", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text(size(ctx), color = p.ink, fontSize = 15.sp)
            }
        }
        YCard {
            YBtn("زامن دلوقتي", { vm.syncNow() }, primary = true, color = p.accent)
        }
    }
}

/** المزامنة: نفس الأرقام اللي بتترفع وتنزل. */
@Composable
fun SyncScreen(vm: MainVm) {
    val p = LocalPal.current
    Page("المزامنة", p.task) {
        YCard(accent = p.task) {
            Head("حالة المزامنة", ago(vm.syncAt), p.task)
            Line(top = false) {
                Text("المهام", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["tasks"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("المواعيد", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["appts"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("الأهداف", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["goals"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("المصروفات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["expenses"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("اللحظات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["moments"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
        }
        YCard {
            YBtn("زامن دلوقتي", { vm.syncNow() }, primary = true, color = p.task)
        }
    }
}

/** الاستخدام: حجم البيانات اللي التطبيق شايلها. */
@Composable
fun UsageScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    Page("الاستخدام", p.log) {
        YCard(accent = p.log) {
            Head("اللي في التطبيق", null, p.log)
            Line(top = false) {
                Text("أيام متسجلة", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["days"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("مهام", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["tasks"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("عادات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["habits"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("رحلات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["trips"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("لحظات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text("${vm.counts["moments"] ?: 0}", color = p.ink, fontSize = 15.sp)
            }
            Line {
                Text("حجم البيانات", color = p.ink2, fontSize = 14.sp, modifier = Modifier.weight(1f))
                Text(size(ctx), color = p.ink, fontSize = 15.sp)
            }
        }
    }
}

/** المصادر: لينكات بتفتح في المتصفح، محفوظة على الجهاز. */
@Composable
fun FeedsScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val feeds by remember { vm.feeds() }.collectAsState(initial = emptyList())
    var url by remember { mutableStateOf("") }
    Page("المصادر", p.funColor) {
        YCard(accent = p.funColor) {
            Head("مصدر جديد", "${feeds.size}", p.funColor)
            Row(verticalAlignment = Alignment.CenterVertically) {
                YField(url, { url = it }, "لينك المصدر", Modifier.weight(1f))
                Spacer(Modifier.size(8.dp))
                YBtn("أضف", {
                    if (url.startsWith("http")) {
                        vm.addFeed(url)
                        url = ""
                    }
                }, color = p.funColor)
            }
        }
        YCard {
            if (feeds.isEmpty()) Empty("مفيش مصادر لسه.")
            feeds.forEach { f ->
                Line {
                    Text(f, color = p.ink, fontSize = 14.sp, modifier = Modifier.weight(1f))
                    YBtn("افتح", {
                        try {
                            ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(f)))
                        } catch (e: Exception) {
                        }
                    }, color = p.funColor)
                    Spacer(Modifier.size(6.dp))
                    YBtn("×", { vm.delFeed(f) }, color = p.muted)
                }
            }
        }
    }
}

/** الأماكن = «أنا فين دلوقتي» زي الويب: متوسط الأسبوع ودلته، وصفوف، وتلات أزرار بتنقلك. */
@Composable
fun WhereScreen(vm: MainVm) {
    val p = LocalPal.current
    val today = Dates.todayKey()
    val from = Dates.addDays(today, -30)

    val prayers by remember(from, today) { vm.prayersRange(from, today) }.collectAsState(initial = emptyList())
    val wird by remember(from, today) { vm.wirdRange(from, today) }.collectAsState(initial = emptyList())
    val tasks by remember(from, today) { vm.taskRange(from, today) }.collectAsState(initial = emptyList())
    val habits by remember { vm.habits() }.collectAsState(initial = emptyList())
    val logs by remember { vm.allHabitLogs() }.collectAsState(initial = emptyList())
    val goals by remember { vm.goals() }.collectAsState(initial = emptyList())
    val camp by remember { vm.camp() }.collectAsState(initial = null)

    val scores = remember(prayers, wird, tasks, habits, logs, from) {
        dayScores(from, today, prayers, wird, tasks, habits, logs)
    }
    fun keys(days: Int, offset: Int) = (0 until days).map { Dates.addDays(today, -(it + offset).toLong()) }
    fun avgOf(ks: List<String>): Int? {
        val v = ks.mapNotNull { scores[it] }
        return if (v.isEmpty()) null else v.average().roundToInt()
    }
    val a7 = avgOf(keys(7, 0))
    val p7 = avgOf(keys(7, 7))
    val a30 = avgOf(keys(30, 0))
    val tracked30 = keys(30, 0).count { scores.containsKey(it) }
    val done7 = tasks.count { it.dayKey in keys(7, 0) && it.done }
    val total7 = tasks.count { it.dayKey in keys(7, 0) }
    val pray7 = prayers.count { it.dayKey in keys(7, 0) && it.done }
    val delta = if (a7 != null && p7 != null) a7 - p7 else null

    val openGoals = goals.filter { it.doneAt == null }
    val stalled = openGoals.map { g ->
        g to (Dates.parse(today).toEpochDay() - Dates.parse(g.start).toEpochDay()).toInt()
    }.filter { it.second >= 7 }.sortedByDescending { it.second }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        YCard(accent = p.task) {
            Head("أنا فين دلوقتي", null, p.task)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    if (a7 == null) "—" else "$a7",
                    color = p.ink, fontSize = 46.sp, fontWeight = FontWeight.Bold,
                    fontFamily = com.ahmed.yawmi.ui.theme.DisplayFont, lineHeight = 46.sp
                )
                Text("%", color = p.ink2, fontSize = 22.sp, modifier = Modifier.padding(start = 2.dp, bottom = 10.dp))
                Spacer(Modifier.size(16.dp))
                Column {
                    Text(
                        "متوسط درجة اليوم (مهام + صلاة) · آخر 7 أيام",
                        color = p.muted, fontSize = 13.sp
                    )
                    if (delta != null) {
                        Text(
                            when {
                                delta == 0 -> "زي الأسبوع اللي قبله"
                                delta > 0 -> "▲ أحسن بـ $delta نقطة من الأسبوع اللي قبله"
                                else -> "▼ أقل بـ ${-delta} نقطة من الأسبوع اللي قبله"
                            },
                            color = if (delta >= 0) p.good else p.danger,
                            fontSize = 13.sp
                        )
                    }
                }
            }
            Spacer(Modifier.height(10.dp))
            StatLine("درجة آخر 30 يوم", (if (a30 == null) "—" else "$a30%") + " · $tracked30 من 30 مسجل")
            StatLine("المهام (آخر 7 أيام)", "$done7 من $total7")
            StatLine("الصلوات (آخر 7 أيام)", "$pray7 من ${keys(7, 0).count { it <= today } * 5}")
            NavLine("مهام متراكمة", "${tasks.count { !it.done && it.dayKey < today }}") { vm.goTab("tasks") }
            if (camp != null) {
                val c = camp!!
                NavLine("المعسكر", "يوم ${Camp.dayNo(c, today).coerceIn(1, c.days)} من ${c.days}") { vm.go("camp") }
            }
            NavLine("أهداف واقفة من 7+ أيام", "${stalled.size}") { vm.go("glow") }
            if (stalled.isNotEmpty()) {
                Text(
                    "أقدمهم: ${stalled.first().first.text} · من ${stalled.first().second} يوم",
                    color = p.muted, fontSize = 13.sp, modifier = Modifier.padding(top = 6.dp)
                )
            }
        }
    }
}

@Composable
private fun NavLine(label: String, value: String, onClick: () -> Unit) {
    val p = LocalPal.current
    Row(
        Modifier.fillMaxWidth()
            .clickable { onClick() }
            .padding(vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(label, color = p.muted, fontSize = 14.sp, modifier = Modifier.weight(1f))
        Text("$value ‹", color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.Medium)
    }
}

private fun size(ctx: Context): String {
    var bytes = 0L
    fun walk(f: File) {
        if (f.isFile) bytes += f.length()
        else f.listFiles()?.forEach { walk(it) }
    }
    try {
        walk(ctx.filesDir)
        walk(File(ctx.applicationInfo.dataDir, "databases"))
    } catch (e: Exception) {
    }
    return if (bytes < 1024 * 1024) "${bytes / 1024} كيلو" else String.format(java.util.Locale.US, "%.1f", bytes / 1048576.0) + " ميجا"
}

@Composable
private fun StatLine(label: String, value: String?) {
    val p = LocalPal.current
    if (value == null) return
    Line {
        Text(label, color = p.muted, fontSize = 14.sp, modifier = Modifier.weight(1f))
        Text(value, color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.Medium)
    }
}
