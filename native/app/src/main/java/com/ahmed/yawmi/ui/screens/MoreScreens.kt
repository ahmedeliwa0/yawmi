package com.ahmed.yawmi.ui.screens

import android.content.Context
import android.content.Intent
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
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
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal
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

/** الأماكن: كل رحلة بمسافتها ووقتها، والخرائط بتفتح في تطبيق الخرايط. */
@Composable
fun WhereScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val today = Dates.todayKey()
    val from = Dates.addDays(today, -120)
    val trips by remember(from, today) { vm.tripRange(from, today) }.collectAsState(initial = emptyList())
    Page("الأماكن", p.spend) {
        YCard(accent = p.spend) {
            Head("الرحلات", "${trips.size}", p.spend)
            val km = trips.sumOf { it.km }
            val mins = trips.sumOf { it.minutes }
            Text(
                "${Dates.num(km)} كم في ${trips.map { it.dayKey }.distinct().size} يوم · ${mins / 60} س ${mins % 60} د",
                color = p.ink2, fontSize = 13.sp, modifier = Modifier.padding(bottom = 6.dp)
            )
            if (trips.isEmpty()) Empty("مفيش رحلات متسجلة.")
            trips.sortedByDescending { it.dayKey }.forEach { t ->
                Line {
                    Column(Modifier.weight(1f)) {
                        Text(Dates.longDate(t.dayKey), color = p.ink, fontSize = 14.sp)
                        Text(
                            "${Dates.num(t.km)} كم · ${t.minutes} دقيقة · ${t.startAt}–${t.endAt}",
                            color = p.muted, fontSize = 12.sp
                        )
                    }
                    YBtn("الخريطة", {
                        try {
                            ctx.startActivity(
                                Intent(Intent.ACTION_VIEW, Uri.parse("geo:0,0?q=${t.km}+km+ride"))
                            )
                        } catch (e: Exception) {
                        }
                    }, color = p.spend)
                }
            }
        }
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
