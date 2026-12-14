package com.ahmed.yawmi.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.BuildConfig
import com.ahmed.yawmi.data.SettingsEntity
import com.ahmed.yawmi.ui.Chip
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.theme.LocalPal

@Composable
fun SettingsScreen(vm: MainVm) {
    val p = LocalPal.current
    val settings by remember { vm.settings() }.collectAsState(initial = null)
    val s = settings ?: SettingsEntity()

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
