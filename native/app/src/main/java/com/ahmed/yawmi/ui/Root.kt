package com.ahmed.yawmi.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.draw.clip
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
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
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.screens.AssistantScreen
import com.ahmed.yawmi.ui.screens.AuthScreen
import com.ahmed.yawmi.ui.screens.CampScreen
import com.ahmed.yawmi.ui.screens.DayScreen
import com.ahmed.yawmi.ui.screens.GlowScreen
import com.ahmed.yawmi.ui.screens.ConnScreen
import com.ahmed.yawmi.ui.screens.FeedsScreen
import com.ahmed.yawmi.ui.screens.ImportScreen
import com.ahmed.yawmi.ui.screens.SyncScreen
import com.ahmed.yawmi.ui.screens.UsageScreen
import com.ahmed.yawmi.ui.screens.WhereScreen
import com.ahmed.yawmi.ui.screens.MomentsScreen
import com.ahmed.yawmi.ui.screens.MonthScreen
import com.ahmed.yawmi.ui.screens.ReviewScreen
import com.ahmed.yawmi.ui.screens.SearchScreen
import com.ahmed.yawmi.ui.screens.StatsScreen
import com.ahmed.yawmi.ui.screens.HabitsAdminScreen
import com.ahmed.yawmi.ui.screens.SettingsScreen
import com.ahmed.yawmi.ui.theme.DisplayFont
import com.ahmed.yawmi.ui.YHomeIcon
import com.ahmed.yawmi.ui.YCalIcon
import com.ahmed.yawmi.ui.YMenuIcon
import com.ahmed.yawmi.ui.theme.LocalPal

private const val STUDY_PACKAGE = "com.ahmedeliwa.mzakra"

private val MENU = listOf(
    "pray" to "الصلاة والورد",
    "tasks" to "المهام",
    "habits" to "العادات",
    "spend" to "المصروفات",
    "trips" to "الرحلات"
)

@Composable
fun Root(vm: MainVm, onExit: () -> Unit) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    var missingStudy by remember { mutableStateOf(false) }

    fun openStudy() {
        vm.closeMenu()
        val intent = try {
            ctx.packageManager.getLaunchIntentForPackage(STUDY_PACKAGE)
        } catch (e: Exception) {
            null
        }
        if (intent == null) missingStudy = true else ctx.startActivity(intent)
    }
    BackHandler { vm.back() }
    Box(Modifier.fillMaxSize().background(p.bg)) {
        Column(Modifier.fillMaxSize().statusBarsPadding()) {
            Row(
                Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                HeaderBtn(YHomeIcon, "الرئيسية") { vm.goTab("wird") }
                Spacer(Modifier.size(6.dp))
                HeaderBtn(YCalIcon, "التقويم") { vm.go("month") }
                Spacer(Modifier.size(10.dp))
                Column(Modifier.weight(1f)) {
                    Text(
                        "يومي",
                        color = p.ink,
                        fontSize = 30.sp,
                        fontWeight = FontWeight.Bold,
                        fontFamily = DisplayFont,
                        lineHeight = 30.sp
                    )
                    Text(Dates.longDate(Dates.todayKey()), color = p.ink2, fontSize = 13.sp)
                }
                Box {
                    HeaderBtn(YMenuIcon, "القائمة") { vm.openMenu() }
                    DropdownMenu(expanded = vm.menuOpen, onDismissRequest = { vm.closeMenu() }) {
                        MENU.forEach { pair ->
                            DropdownMenuItem(
                                text = { Text(pair.second, fontSize = 15.sp) },
                                onClick = { vm.goTab(pair.first) }
                            )
                        }
                        DropdownMenuItem(
                            text = { Text("المذاكرة", fontSize = 15.sp) },
                            onClick = { openStudy() }
                        )
                        DropdownMenuItem(
                            text = { Text("الأماكن", fontSize = 15.sp) },
                            onClick = { vm.go("where") }
                        )
                        DropdownMenuItem(
                            text = { Text("الاتصال", fontSize = 15.sp) },
                            onClick = { vm.go("conn") }
                        )
                        DropdownMenuItem(
                            text = { Text("المزامنة", fontSize = 15.sp) },
                            onClick = { vm.go("sync") }
                        )
                        DropdownMenuItem(
                            text = { Text("الاستخدام", fontSize = 15.sp) },
                            onClick = { vm.go("usage") }
                        )
                        DropdownMenuItem(
                            text = { Text("المصادر", fontSize = 15.sp) },
                            onClick = { vm.go("feeds") }
                        )
                        DropdownMenuItem(
                            text = { Text("الاستيراد", fontSize = 15.sp) },
                            onClick = { vm.go("import") }
                        )
                        DropdownMenuItem(
                            text = { Text("لحظات", fontSize = 15.sp) },
                            onClick = { vm.go("moments") }
                        )
                        DropdownMenuItem(
                            text = { Text("المساعد", fontSize = 15.sp) },
                            onClick = { vm.go("ai") }
                        )
                        DropdownMenuItem(
                            text = { Text("الشهر", fontSize = 15.sp) },
                            onClick = { vm.go("month") }
                        )
                        DropdownMenuItem(
                            text = { Text("الإحصاء", fontSize = 15.sp) },
                            onClick = { vm.go("stats") }
                        )
                        DropdownMenuItem(
                            text = { Text("المراجعة", fontSize = 15.sp) },
                            onClick = { vm.go("review") }
                        )
                        DropdownMenuItem(
                            text = { Text("بحث", fontSize = 15.sp) },
                            onClick = { vm.go("search") }
                        )
                        DropdownMenuItem(
                            text = { Text("المعسكر", fontSize = 15.sp) },
                            onClick = { vm.go("camp") }
                        )
                        DropdownMenuItem(
                            text = { Text("Glow up", fontSize = 15.sp) },
                            onClick = { vm.go("glow") }
                        )
                        DropdownMenuItem(
                            text = { Text("إدارة العادات", fontSize = 15.sp) },
                            onClick = { vm.go("habits") }
                        )
                        DropdownMenuItem(
                            text = { Text("الإعدادات", fontSize = 15.sp) },
                            onClick = { vm.go("settings") }
                        )
                    }
                }
            }
            when (vm.route) {
                "habits" -> HabitsAdminScreen(vm)
                "glow" -> GlowScreen(vm)
                "camp" -> CampScreen(vm)
                "review" -> ReviewScreen(vm)
                "where" -> WhereScreen(vm)
                "conn" -> ConnScreen(vm)
                "sync" -> SyncScreen(vm)
                "usage" -> UsageScreen(vm)
                "feeds" -> FeedsScreen(vm)
                "import" -> ImportScreen(vm)
                "moments" -> MomentsScreen(vm)
                "ai" -> AssistantScreen(vm)
                "month" -> MonthScreen(vm)
                "stats" -> StatsScreen(vm)
                "search" -> SearchScreen(vm)
                "settings" -> SettingsScreen(vm)
                "auth" -> AuthScreen(vm)
                else -> DayScreen(vm)
            }
        }
        if (missingStudy) {
            AlertDialog(
                onDismissRequest = { missingStudy = false },
                title = { Text("مذاكرة مش مركّب") },
                text = { Text("التطبيق مش موجود على الموبايل ده. ركّبه الأول وبعدين ارجع لتاب المذاكرة.") },
                confirmButton = {
                    TextButton(onClick = { missingStudy = false }) { Text("تمام") }
                }
            )
        }
        if (vm.exitAsk) {
            AlertDialog(
                onDismissRequest = { vm.dismissExit() },
                title = { Text("تخرج من يومي؟") },
                text = { Text("بياناتك محفوظة على الموبايل.") },
                confirmButton = {
                    TextButton(onClick = { vm.dismissExit() }) { Text("أفضل أقعد") }
                },
                dismissButton = {
                    TextButton(onClick = { vm.dismissExit(); onExit() }) { Text("اقفل") }
                }
            )
        }
    }
}

@Composable
private fun HeaderBtn(icon: androidx.compose.ui.graphics.vector.ImageVector, label: String, onClick: () -> Unit) {
    val p = LocalPal.current
    Box(
        Modifier.size(34.dp)
            .clip(RoundedCornerShape(10.dp))
            .background(p.surface)
            .border(1.dp, p.line, RoundedCornerShape(10.dp))
            .clickable { onClick() },
        contentAlignment = Alignment.Center
    ) {
        Icon(icon, contentDescription = label, tint = p.ink2, modifier = Modifier.size(18.dp))
    }
}
