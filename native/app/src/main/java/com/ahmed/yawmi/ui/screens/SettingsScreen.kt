package com.ahmed.yawmi.ui.screens

import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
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
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.ahmed.yawmi.BuildConfig
import com.ahmed.yawmi.data.SettingsEntity
import com.ahmed.yawmi.notify.Notifier
import com.ahmed.yawmi.ui.Chip
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.theme.LocalPal

@Composable
fun SettingsScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val owner = LocalLifecycleOwner.current
    val settings by remember { vm.settings() }.collectAsState(initial = null)
    val s = settings ?: SettingsEntity()

    var allowed by remember { mutableStateOf(Notifier.allowed(ctx)) }
    var exact by remember { mutableStateOf(canExact(ctx)) }
    DisposableEffect(owner) {
        val obs = LifecycleEventObserver { _, e ->
            if (e == Lifecycle.Event.ON_RESUME) {
                allowed = Notifier.allowed(ctx)
                exact = canExact(ctx)
            }
        }
        owner.lifecycle.addObserver(obs)
        onDispose { owner.lifecycle.removeObserver(obs) }
    }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("الإعدادات", color = p.ink, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        YCard {
            Head("الحساب", null, p.accent)
            if (vm.account == null) {
                Text("مش داخل بحساب", color = p.ink2, fontSize = 14.sp)
                Spacer(Modifier.height(10.dp))
                YBtn("دخول", { vm.go("auth") }, primary = true)
            } else {
                Text(vm.account ?: "", color = p.ink, fontSize = 14.sp)
                Spacer(Modifier.height(10.dp))
                YBtn("خروج", { vm.signOutNow() })
            }
        }

        YCard {
            Head("التنبيهات", null, p.accent)
            Text(
                if (allowed) "التنبيهات مفعّلة" else "التنبيهات مقفولة",
                color = if (allowed) p.good else p.danger, fontSize = 14.sp
            )
            if (!exact) {
                Text("المنبه مش دقيق", color = p.danger, fontSize = 13.sp)
            }
            if (!allowed) {
                Spacer(Modifier.height(10.dp))
                YBtn("افتح إعدادات التنبيهات", {
                    try {
                        ctx.startActivity(
                            Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                                .putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName)
                        )
                    } catch (e: Exception) {
                    }
                }, primary = true)
            }
            if (!exact) {
                Spacer(Modifier.height(10.dp))
                YBtn("اسمح بالمنبهات الدقيقة", {
                    try {
                        ctx.startActivity(
                            Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                                .setData(Uri.parse("package:" + ctx.packageName))
                        )
                    } catch (e: Exception) {
                    }
                })
            }
        }

        YCard {
            Head("المظهر", null, p.accent)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Chip("النظام", vm.themeMode == 0, p.accent) { vm.setTheme(0) }
                Chip("فاتح", vm.themeMode == 1, p.accent) { vm.setTheme(1) }
                Chip("غامق", vm.themeMode == 2, p.accent) { vm.setTheme(2) }
            }
        }

        YCard {
            Head("هدف الصلاة في اليوم", null, p.pray)
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                (1..5).forEach { n ->
                    Chip("$n", s.prayGoal == n, p.pray) { vm.setPrayGoal(n) }
                }
            }
        }

        YCard {
            Head("عن التطبيق", null, p.ink)
            Text("يومي ${BuildConfig.VERSION_NAME}", color = p.ink2, fontSize = 14.sp)
        }
    }
}

private fun canExact(ctx: Context): Boolean {
    if (Build.VERSION.SDK_INT < 31) return true
    val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    return am.canScheduleExactAlarms()
}
