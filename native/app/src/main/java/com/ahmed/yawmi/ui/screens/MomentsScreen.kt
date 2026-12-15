package com.ahmed.yawmi.ui.screens

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.data.MomentEntity
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal
import java.io.File

/* لحظات: photos he keeps with a line under each one, the same thing the web's moments page shows. */

private fun thumbnail(path: String, target: Int): Bitmap? {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(path, bounds)
    if (bounds.outWidth <= 0) return null
    var sample = 1
    while (bounds.outWidth / sample > target) sample *= 2
    return BitmapFactory.decodeFile(path, BitmapFactory.Options().apply { inSampleSize = sample })
}

@Composable
fun MomentsScreen(vm: MainVm) {
    val p = LocalPal.current
    val ctx = LocalContext.current
    val moments by remember { vm.moments() }.collectAsState(initial = emptyList())
    var note by remember { mutableStateOf("") }

    val pick = rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        try {
            val dir = File(ctx.filesDir, "moments").apply { mkdirs() }
            val out = File(dir, "m" + System.currentTimeMillis() + ".jpg")
            ctx.contentResolver.openInputStream(uri)?.use { input ->
                out.outputStream().use { output -> input.copyTo(output) }
            }
            vm.addMoment(vm.dayKey, out.absolutePath, note)
            note = ""
        } catch (e: Exception) {
            // the picker can hand back a stream we cannot read; nothing is written in that case
        }
    }

    Column(Modifier.fillMaxSize().padding(horizontal = 14.dp)) {
        YCard {
            Head("لحظة جديدة", if (moments.isEmpty()) "" else "${moments.size} لحظة", p.funColor)
            YField(note, { note = it }, "اكتب حاجة عن اللحظة (اختياري)")
            Spacer(Modifier.height(10.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                YBtn("اختار صورة", { pick.launch("image/*") }, primary = true, color = p.funColor)
            }
        }
        Spacer(Modifier.height(12.dp))
        if (moments.isEmpty()) {
            YCard { Empty("مفيش لحظات لسه. ابدأ بصورة.") }
        } else {
            LazyVerticalGrid(
                columns = GridCells.Fixed(2),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize()
            ) {
                items(moments) { m -> MomentCard(m, onDelete = { vm.delMoment(m.id, m.file) }) }
                item { Spacer(Modifier.height(20.dp)) }
            }
        }
    }
}

@Composable
private fun MomentCard(m: MomentEntity, onDelete: () -> Unit) {
    val p = LocalPal.current
    val bmp = remember(m.file) { thumbnail(m.file, 600) }
    Column(
        Modifier.clip(RoundedCornerShape(14.dp)).background(p.surface)
            .padding(0.dp)
    ) {
        Box(
            Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(14.dp))
                .background(p.sunk)
        ) {
            if (bmp != null) {
                Image(
                    bitmap = bmp.asImageBitmap(),
                    contentDescription = m.note ?: "لحظة",
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
            }
            Box(
                Modifier.align(Alignment.TopStart).padding(6.dp).size(26.dp)
                    .clip(RoundedCornerShape(50)).background(p.surface.copy(alpha = 0.85f))
                    .clickable { onDelete() },
                contentAlignment = Alignment.Center
            ) { Text("×", color = p.danger, fontSize = 16.sp, fontWeight = FontWeight.Bold) }
        }
        Column(Modifier.padding(horizontal = 10.dp, vertical = 8.dp)) {
            if (!m.note.isNullOrBlank()) {
                Text(m.note!!, color = p.ink, fontSize = 14.sp, maxLines = 2)
            }
            Text(
                "${Dates.shortDate(m.dayKey)} · ${m.at}",
                color = p.muted,
                fontSize = 12.sp,
                modifier = Modifier.padding(top = 2.dp)
            )
        }
    }
}
