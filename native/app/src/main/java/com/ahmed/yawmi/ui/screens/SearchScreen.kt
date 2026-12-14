package com.ahmed.yawmi.ui.screens

import androidx.compose.foundation.clickable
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
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.domain.Dates
import com.ahmed.yawmi.ui.Empty
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Line
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal

@Composable
fun SearchScreen(vm: MainVm) {
    val p = LocalPal.current
    var q by remember { mutableStateOf("") }
    LaunchedEffect(q) { vm.search(q) }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("day") })
            Spacer(Modifier.size(10.dp))
            Text("بحث", color = p.ink, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        YCard {
            YField(q, { q = it }, "دوّر في المهام والملاحظات والمصاريف والأهداف")
        }

        if (q.trim().length >= 2) {
            YCard {
                Head("النتايج", if (vm.searching) "بيدوّر…" else "${vm.hits.size}", p.accent)
                if (!vm.searching && vm.hits.isEmpty()) {
                    Empty("مفيش حاجة بالاسم ده.")
                }
                vm.hits.forEach { h ->
                    Line {
                        Column(
                            Modifier.weight(1f).clickable {
                                vm.setDay(h.dayKey)
                                vm.goTab("tasks")
                                vm.go("day")
                            }
                        ) {
                            Text(h.text.ifBlank { "—" }, color = p.ink, fontSize = 15.sp)
                            Text(
                                h.kind + " · " + Dates.shortDate(h.dayKey) + " · " + h.meta,
                                color = p.muted, fontSize = 12.sp
                            )
                        }
                    }
                }
            }
        }
    }
}
