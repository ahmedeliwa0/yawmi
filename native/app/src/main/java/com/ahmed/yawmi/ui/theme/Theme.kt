package com.ahmed.yawmi.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color

/** The colours يومي already uses on the web, kept as they are. */
data class Pal(
    val bg: Color, val surface: Color, val sunk: Color,
    val ink: Color, val ink2: Color, val muted: Color, val line: Color,
    val accent: Color, val accentInk: Color, val accentSoft: Color,
    val task: Color, val good: Color, val danger: Color,
    val pray: Color, val spend: Color, val camp: Color, val funColor: Color, val log: Color
)

val LightPal = Pal(
    bg = Color(0xFFF1F4F3), surface = Color(0xFFFCFCFB), sunk = Color(0xFFEAEEED),
    ink = Color(0xFF0F1C1A), ink2 = Color(0xFF4C5F5B), muted = Color(0xFF7F918D), line = Color(0xFFDCE3E1),
    accent = Color(0xFF0F6B5C), accentInk = Color(0xFFFFFFFF), accentSoft = Color(0xFFDCEFEA),
    task = Color(0xFFEB6834), good = Color(0xFF1BAF7A), danger = Color(0xFFC23B3B),
    pray = Color(0xFF2E8B6E), spend = Color(0xFF1F86A3), camp = Color(0xFF6B5BD1),
    funColor = Color(0xFF7A4FC4), log = Color(0xFFA5650A)
)

val DarkPal = Pal(
    bg = Color(0xFF0D1312), surface = Color(0xFF151D1C), sunk = Color(0xFF1C2625),
    ink = Color(0xFFE9F1EF), ink2 = Color(0xFFB3C4C0), muted = Color(0xFF7F918D), line = Color(0xFF26332F),
    accent = Color(0xFF4FCDB5), accentInk = Color(0xFF06201B), accentSoft = Color(0xFF17352F),
    task = Color(0xFFD95926), good = Color(0xFF199E70), danger = Color(0xFFEF7A7A),
    pray = Color(0xFF6FD3B4), spend = Color(0xFF6FC3D8), camp = Color(0xFF9C90F0),
    funColor = Color(0xFFC9A2F2), log = Color(0xFFF2B95A)
)

val LocalPal = staticCompositionLocalOf { LightPal }

@Composable
fun YawmiTheme(dark: Boolean, content: @Composable () -> Unit) {
    val pal = if (dark) DarkPal else LightPal
    val scheme = if (dark) {
        darkColorScheme(
            primary = pal.accent, background = pal.bg, surface = pal.surface,
            onSurface = pal.ink, onPrimary = pal.accentInk, onBackground = pal.ink
        )
    } else {
        lightColorScheme(
            primary = pal.accent, background = pal.bg, surface = pal.surface,
            onSurface = pal.ink, onPrimary = pal.accentInk, onBackground = pal.ink
        )
    }
    CompositionLocalProvider(LocalPal provides pal) {
        MaterialTheme(colorScheme = scheme, content = content)
    }
}
