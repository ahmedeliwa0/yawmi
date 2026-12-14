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

@Composable
fun YCard(modifier: Modifier = Modifier, content: @Composable ColumnScope.() -> Unit) {
    val p = LocalPal.current
    Column(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .background(p.surface)
            .border(1.dp, p.line, RoundedCornerShape(16.dp))
            .padding(16.dp),
        content = content
    )
}

@Composable
fun Head(title: String, small: String? = null, color: Color? = null) {
    val p = LocalPal.current
    Row(
        Modifier.fillMaxWidth().padding(bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(title, color = color ?: p.ink, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        if (small != null) {
            Text("  $small", color = p.muted, fontSize = 13.sp)
        }
    }
}

@Composable
fun Track(frac: Float, color: Color, height: Dp = 6.dp, modifier: Modifier = Modifier) {
    val p = LocalPal.current
    Box(
        modifier
            .fillMaxWidth()
            .height(height)
            .clip(RoundedCornerShape(height / 2))
            .background(p.sunk)
    ) {
        Box(
            Modifier
                .fillMaxWidth(frac.coerceIn(0f, 1f))
                .height(height)
                .clip(RoundedCornerShape(height / 2))
                .background(color)
        )
    }
}

@Composable
fun Tick(on: Boolean, onToggle: () -> Unit, color: Color) {
    val p = LocalPal.current
    Box(
        Modifier
            .size(26.dp)
            .clip(RoundedCornerShape(8.dp))
            .background(if (on) color else Color.Transparent)
            .border(1.5.dp, if (on) color else p.line, RoundedCornerShape(8.dp))
            .clickable { onToggle() },
        contentAlignment = Alignment.Center
    ) {
        if (on) Text("✓", color = Color.White, fontSize = 15.sp, fontWeight = FontWeight.Bold)
    }
}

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
            .clip(RoundedCornerShape(11.dp))
            .background(if (primary) c else Color.Transparent)
            .border(1.dp, if (primary) c else p.line, RoundedCornerShape(11.dp))
            .clickable { onClick() }
            .padding(horizontal = 16.dp, vertical = 11.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text,
            color = if (primary) Color.White else p.ink,
            fontSize = 15.sp,
            fontWeight = if (primary) FontWeight.SemiBold else FontWeight.Normal
        )
    }
}

@Composable
fun Chip(text: String, on: Boolean, color: Color, onClick: () -> Unit) {
    val p = LocalPal.current
    Box(
        Modifier
            .clip(RoundedCornerShape(9.dp))
            .background(if (on) color else Color.Transparent)
            .border(1.dp, if (on) color else p.line, RoundedCornerShape(9.dp))
            .clickable { onClick() }
            .padding(horizontal = 12.dp, vertical = 8.dp)
    ) {
        Text(text, color = if (on) Color.White else p.ink2, fontSize = 13.sp)
    }
}

@Composable
fun Label(text: String) {
    val p = LocalPal.current
    Text(text, color = p.muted, fontSize = 12.sp, modifier = Modifier.padding(bottom = 6.dp))
}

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
                    .clip(RoundedCornerShape(11.dp))
                    .background(p.sunk)
                    .border(1.dp, p.line, RoundedCornerShape(11.dp))
                    .padding(horizontal = 12.dp, vertical = 12.dp)
            ) {
                if (value.isEmpty()) Text(placeholder, color = p.muted, fontSize = 15.sp)
                inner()
            }
        }
    )
}

@Composable
fun Empty(text: String) {
    val p = LocalPal.current
    Box(Modifier.fillMaxWidth().padding(vertical = 18.dp), contentAlignment = Alignment.Center) {
        Text(text, color = p.ink2, fontSize = 14.sp)
    }
}

@Composable
fun Line(content: @Composable RowScope.() -> Unit) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
        content = content
    )
}
