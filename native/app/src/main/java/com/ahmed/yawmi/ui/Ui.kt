package com.ahmed.yawmi.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.ui.theme.LocalPal

/** A card: 14dp corners, 18dp inside, one hairline border. Same numbers as `.card` on the web. */
@Composable
fun YCard(
    modifier: Modifier = Modifier,
    accent: Color? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val p = LocalPal.current
    val border = if (accent == null) p.line else mix(accent, p.line, 0.4f)
    Column(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
            .background(p.surface)
            .border(1.dp, border, RoundedCornerShape(14.dp))
            .padding(18.dp),
        content = content
    )
}

/** `.card h2`: 16px semibold, the small count on the far side, 12dp under it. */
@Composable
fun Head(title: String, small: String? = null, color: Color? = null) {
    val p = LocalPal.current
    Row(
        Modifier.fillMaxWidth().padding(bottom = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Text(title, color = color ?: p.ink, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
        if (small != null) {
            Text(small, color = p.muted, fontSize = 13.sp, fontWeight = FontWeight.Normal)
        }
    }
}

/** `.track`: 8px tall, 4px corners. */
@Composable
fun Track(frac: Float, color: Color, height: Dp = 8.dp, modifier: Modifier = Modifier) {
    val p = LocalPal.current
    Box(
        modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(4.dp))
            .background(p.sunk)
    ) {
        Box(
            Modifier
                .fillMaxWidth(frac.coerceIn(0f, 1f))
                .height(height)
                .clip(RoundedCornerShape(4.dp))
                .background(color)
        )
    }
}

/** `.check`: 24x24, 7dp corners, 2px border. */
@Composable
fun Tick(on: Boolean, onToggle: () -> Unit, color: Color) {
    val p = LocalPal.current
    Box(
        Modifier
            .size(24.dp)
            .clip(RoundedCornerShape(7.dp))
            .background(if (on) color else Color.Transparent)
            .border(2.dp, if (on) color else p.muted, RoundedCornerShape(7.dp))
            .clickable { onToggle() },
        contentAlignment = Alignment.Center
    ) {
        if (on) Text("✓", color = p.accentInk, fontSize = 14.sp, fontWeight = FontWeight.Bold)
    }
}

/** `.btn`: 10dp corners, 9x14 padding, medium weight. */
@Composable
fun YBtn(
    text: String,
    onClick: () -> Unit,
    primary: Boolean = false,
    color: Color? = null,
    modifier: Modifier = Modifier
) {
    val p = LocalPal.current
    val c = color ?: p.accent
    Box(
        modifier
            .clip(RoundedCornerShape(10.dp))
            .background(if (primary) c else p.surface)
            .border(1.dp, if (primary) c else p.line, RoundedCornerShape(10.dp))
            .clickable { onClick() }
            .padding(horizontal = 14.dp, vertical = 9.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text,
            color = if (primary) p.accentInk else p.ink,
            fontSize = 15.sp,
            fontWeight = FontWeight.Medium
        )
    }
}

/** `.chip`: a pill, 5x12, 13px, muted text; pressed takes the section colour. */
@Composable
fun Chip(text: String, on: Boolean, color: Color, onClick: () -> Unit) {
    val p = LocalPal.current
    Box(
        Modifier
            .clip(RoundedCornerShape(50))
            .background(if (on) color else p.surface)
            .border(1.dp, if (on) color else p.line, RoundedCornerShape(50))
            .clickable { onClick() }
            .padding(horizontal = 12.dp, vertical = 5.dp)
    ) {
        Text(
            text,
            color = if (on) p.accentInk else p.ink2,
            fontSize = 13.sp,
            fontWeight = if (on) FontWeight.SemiBold else FontWeight.Normal
        )
    }
}

/** `.field-label`: 12px muted, 4dp under it. */
@Composable
fun Label(text: String) {
    val p = LocalPal.current
    Text(text, color = p.muted, fontSize = 12.sp, modifier = Modifier.padding(bottom = 4.dp))
}

/** `input`: 10dp corners, 10x12 padding, page background, one hairline border. */
@Composable
fun YField(
    value: String,
    onValue: (String) -> Unit,
    placeholder: String,
    modifier: Modifier = Modifier,
    keyboard: KeyboardType = KeyboardType.Text,
    singleLine: Boolean = true
) {
    val p = LocalPal.current
    BasicTextField(
        value = value,
        onValueChange = onValue,
        textStyle = TextStyle(color = p.ink, fontSize = 15.sp),
        cursorBrush = SolidColor(p.accent),
        singleLine = singleLine,
        keyboardOptions = KeyboardOptions(keyboardType = keyboard),
        modifier = modifier,
        decorationBox = { inner ->
            Box(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(p.bg)
                    .border(1.dp, p.line, RoundedCornerShape(10.dp))
                    .padding(horizontal = 12.dp, vertical = 10.dp)
            ) {
                if (value.isEmpty()) Text(placeholder, color = p.muted, fontSize = 15.sp)
                inner()
            }
        }
    )
}

/** `.empty`: 14px muted. */
@Composable
fun Empty(text: String) {
    val p = LocalPal.current
    Box(Modifier.fillMaxWidth().padding(vertical = 6.dp), contentAlignment = Alignment.Center) {
        Text(text, color = p.muted, fontSize = 14.sp)
    }
}

/** `.list li`: a hairline on top of every row but the first, 10dp above and below, 10dp gap. */
@Composable
fun Line(top: Boolean = true, content: @Composable RowScope.() -> Unit) {
    val p = LocalPal.current
    Column(Modifier.fillMaxWidth()) {
        if (top) Box(Modifier.fillMaxWidth().height(1.dp).background(p.grid))
        Row(
            Modifier.fillMaxWidth().padding(vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            content = content
        )
    }
}

/** `color-mix(in srgb, a w, b)`, the way the web tints a card border with the section colour. */
fun mix(a: Color, b: Color, w: Float): Color = Color(
    red = a.red * w + b.red * (1 - w),
    green = a.green * w + b.green * (1 - w),
    blue = a.blue * w + b.blue * (1 - w),
    alpha = 1f
)
