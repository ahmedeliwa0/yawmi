package com.ahmed.yawmi.ui.screens

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import androidx.compose.foundation.clickable
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.rememberCoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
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

/** الاستخدام = «استخدام التطبيقات» زي الويب: قعدت قد إيه على كل تطبيق في آخر ٢٤ ساعة،
 *  من سجل أندرويد نفسه، ومحتاج صلاحية «الوصول للاستخدام» اللي بتتفعّل من الإعدادات. */
@Composable
fun UsageScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    var granted by remember { mutableStateOf(hasUsageAccess(ctx)) }
    var rows by remember(granted) { mutableStateOf(if (granted) appUsage(ctx) else emptyList()) }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        YCard(accent = p.log) {
            Head("استخدام التطبيقات", if (granted) "آخر ٢٤ ساعة" else null, p.log)
            if (!granted) {
                Text(
                    "عشان تشوف قعدت قد إيه على كل تطبيق، أندرويد لازم يسمح لـ يومي بـ«الوصول للاستخدام». " +
                        "الإذن ده مش بيتاخد من جوه التطبيق ومفيش رسالة بتوافق عليها — بتفتح إعدادات أندرويد وتفعّله بنفسك.",
                    color = p.ink, fontSize = 14.sp, lineHeight = 22.sp
                )
                Text(
                    "الإعدادات › التطبيقات › الوصول الخاص › الوصول للاستخدام › يومي › فعّلها.",
                    color = p.muted, fontSize = 12.5.sp, lineHeight = 20.sp,
                    modifier = Modifier.padding(top = 10.dp)
                )
                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    YBtn("افتح إعدادات الصلاحية", {
                        try {
                            ctx.startActivity(Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS))
                        } catch (e: Exception) {
                        }
                    }, primary = true, color = p.log)
                    YBtn("فعّلتها، حدّث", {
                        granted = hasUsageAccess(ctx)
                        if (granted) rows = appUsage(ctx)
                    }, color = p.log)
                }
            } else {
                if (rows.isEmpty()) {
                    Empty("مفيش استخدام متسجل في آخر ٢٤ ساعة.")
                }
                rows.forEach { r ->
                    Line {
                        Text(r.second, color = p.ink, fontSize = 14.sp, modifier = Modifier.weight(1f))
                        Text(dur(r.third), color = p.ink2, fontSize = 14.sp, fontWeight = FontWeight.Medium)
                    }
                }
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    YBtn("حدّث", { rows = appUsage(ctx) }, color = p.log)
                    YBtn("افتح إعدادات الصلاحية", {
                        try {
                            ctx.startActivity(Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS))
                        } catch (e: Exception) {
                        }
                    }, color = p.log)
                }
            }
        }
    }
}

private fun hasUsageAccess(ctx: Context): Boolean {
    val appOps = ctx.getSystemService(Context.APP_OPS_SERVICE) as? android.app.AppOpsManager ?: return false
    val mode = try {
        if (android.os.Build.VERSION.SDK_INT >= 29) {
            appOps.unsafeCheckOpNoThrow(
                android.app.AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(), ctx.packageName
            )
        } else {
            @Suppress("DEPRECATION")
            appOps.checkOpNoThrow(
                android.app.AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(), ctx.packageName
            )
        }
    } catch (e: Exception) {
        return false
    }
    return mode == android.app.AppOpsManager.MODE_ALLOWED
}

/** package, label, foreground time in ms — newest day, biggest first. */
private fun appUsage(ctx: Context): List<Triple<String, String, Long>> {
    val usm = ctx.getSystemService(Context.USAGE_STATS_SERVICE) as? android.app.usage.UsageStatsManager
        ?: return emptyList()
    val now = System.currentTimeMillis()
    val stats = try {
        usm.queryUsageStats(android.app.usage.UsageStatsManager.INTERVAL_DAILY, now - 24 * 3600_000L, now)
    } catch (e: Exception) {
        emptyList()
    } ?: emptyList()
    val totals = HashMap<String, Long>()
    stats.forEach { s ->
        totals[s.packageName] = (totals[s.packageName] ?: 0L) + s.totalTimeInForeground
    }
    val pm = ctx.packageManager
    return totals.entries
        .filter { it.value > 60_000L }
        .sortedByDescending { it.value }
        .take(15)
        .map { e ->
            val label = try {
                pm.getApplicationLabel(pm.getApplicationInfo(e.key, 0)).toString()
            } catch (ex: Exception) {
                e.key
            }
            Triple(e.key, label, e.value)
        }
}

private fun dur(ms: Long): String {
    val m = (ms / 60000).toInt()
    if (m < 1) return "أقل من دقيقة"
    val h = m / 60
    val r = m % 60
    return if (h == 0) "$r د" else "$h س" + if (r > 0) " $r د" else ""
}

/** المصادر = «استيراد تقويم» زي الويب: لينك، أو ملف .ics، أو لزق المحتوى، وقايمة التقاويم المستوردة. */
@Composable
fun FeedsScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var feeds by remember { mutableStateOf(vm.feeds()) }
    var url by remember { mutableStateOf("") }
    var pasted by remember { mutableStateOf("") }
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }

    val pickFile = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri != null) {
            scope.launch {
                busy = true
                val text = withContext(Dispatchers.IO) {
                    try {
                        ctx.contentResolver.openInputStream(uri)?.bufferedReader()?.use { it.readText() } ?: ""
                    } catch (e: Exception) {
                        ""
                    }
                }
                val n = vm.importCalendar("تقويم من ملف", null, text)
                status = if (n == 0) "مقدرتش أقرأ المواعيد من الملف ده." else "استوردت $n موعد من الملف."
                feeds = vm.feeds()
                busy = false
            }
        }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        YCard(accent = p.accent) {
            Text("رابط تقويم", color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.Bold)
            Text(
                "من Moodle: التقويم › تصدير › «كل المواعيد»، وخد الرابط اللي فيه authtoken. الرابط بيفضل يتحدّث لوحده.",
                color = p.muted, fontSize = 13.sp, lineHeight = 20.sp,
                modifier = Modifier.padding(top = 6.dp, bottom = 10.dp)
            )
            YField(url, { url = it }, "https://lms.example.edu/calendar/export_execute.php?...")
            Spacer(Modifier.height(10.dp))
            YBtn(if (busy) "بيجيب…" else "استورد من الرابط", {
                val u = url.trim()
                if (!u.startsWith("http")) {
                    status = "حط لينك يبدأ بـhttp."
                } else {
                    scope.launch {
                        busy = true
                        val n = vm.importCalendar("تقويم Moodle", u, null)
                        status = if (n == 0) "مقدرتش أقرأ التقويم من اللينك ده." else "استوردت $n موعد من الرابط."
                        feeds = vm.feeds()
                        url = ""
                        busy = false
                    }
                }
            }, primary = true, color = p.accent, modifier = Modifier.fillMaxWidth())
        }

        YCard(accent = p.accent) {
            Text("ملف .ics", color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.Bold)
            Spacer(Modifier.height(10.dp))
            YBtn("اختار ملف التقويم", { pickFile.launch("*/*") }, color = p.accent, modifier = Modifier.fillMaxWidth())
            Text(
                "أو الزق محتوى الملف",
                color = p.muted, fontSize = 12.sp,
                modifier = Modifier.padding(top = 12.dp, bottom = 4.dp)
            )
            YField(pasted, { pasted = it }, "BEGIN:VCALENDAR ...", singleLine = false)
            Spacer(Modifier.height(8.dp))
            YBtn("استورد اللي مكتوب", {
                if (pasted.isBlank()) {
                    status = "اللزق فاضي."
                } else {
                    scope.launch {
                        busy = true
                        val n = vm.importCalendar("تقويم ملزوق", null, pasted)
                        status = if (n == 0) "مفيش مواعيد في النص ده." else "استوردت $n موعد."
                        feeds = vm.feeds()
                        pasted = ""
                        busy = false
                    }
                }
            }, color = p.accent, modifier = Modifier.fillMaxWidth())
        }

        if (feeds.isNotEmpty()) {
            YCard(accent = p.accent) {
                Head("التقاويم المستوردة", "${feeds.size}", p.accent)
                feeds.forEach { f ->
                    Column(Modifier.padding(vertical = 10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(f.name, color = p.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                            Text("${f.n} موعد", color = p.muted, fontSize = 13.sp)
                        }
                        Text(
                            if (f.at > 0) "آخر تحديث ${ago(f.at)}" else "لسه ما اتحدّثش",
                            color = p.muted, fontSize = 12.sp, modifier = Modifier.padding(top = 4.dp)
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(top = 10.dp)) {
                            YBtn("حدّث", {
                                scope.launch {
                                    busy = true
                                    val n = vm.refreshFeed(f)
                                    status = if (n == 0) "التقويم رجع فاضي." else "حدّثت ${f.name}: $n موعد."
                                    feeds = vm.feeds()
                                    busy = false
                                }
                            }, color = p.accent)
                            YBtn("احذفه ومعه مواعيده", {
                                scope.launch {
                                    busy = true
                                    vm.deleteFeed(f)
                                    status = "مسحت ${f.name} ومواعيده."
                                    feeds = vm.feeds()
                                    busy = false
                                }
                            }, color = p.danger)
                        }
                    }
                }
            }
        } else {
            YCard { Empty("مفيش تقويم مستورد لسه.") }
        }

        if (status.isNotBlank()) YCard { Empty(status) }

        YCard {
            Text(
                "مواعيد المستورد بتتحدّث من المصدر كل ما تحدّثها، وحذف التقويم بيشيل مواعيده كلها مرة واحدة.",
                color = p.muted, fontSize = 12.sp, lineHeight = 19.sp
            )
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
