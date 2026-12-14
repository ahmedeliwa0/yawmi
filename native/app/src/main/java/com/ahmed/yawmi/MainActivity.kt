package com.ahmed.yawmi

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.unit.LayoutDirection
import androidx.lifecycle.viewmodel.compose.viewModel
import com.ahmed.yawmi.notify.Notifier
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.Root
import com.ahmed.yawmi.ui.theme.YawmiTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val vm: MainVm = viewModel()
            val sys = isSystemInDarkTheme()
            val dark = when (vm.themeMode) {
                1 -> false
                2 -> true
                else -> sys
            }
            YawmiTheme(dark) {
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                    val ctx = LocalContext.current
                    val ask = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
                        vm.reschedule()
                    }
                    LaunchedEffect(Unit) {
                        com.ahmed.yawmi.widget.PrayerWidget.refresh(ctx)
                        vm.reschedule()
                        if (Build.VERSION.SDK_INT >= 33 && !Notifier.allowed(ctx)) {
                            ask.launch(Manifest.permission.POST_NOTIFICATIONS)
                        }
                    }
                    Root(vm, onExit = { finish() })
                }
            }
        }
    }
}
