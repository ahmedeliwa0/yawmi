package com.ahmed.yawmi.ui.screens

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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ahmed.yawmi.ui.Head
import com.ahmed.yawmi.ui.Label
import com.ahmed.yawmi.ui.MainVm
import com.ahmed.yawmi.ui.YBtn
import com.ahmed.yawmi.ui.YCard
import com.ahmed.yawmi.ui.YField
import com.ahmed.yawmi.ui.theme.LocalPal

@Composable
fun AuthScreen(vm: MainVm) {
    val p = LocalPal.current
    var email by remember { mutableStateOf("") }
    var pass by remember { mutableStateOf("") }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(start = 14.dp, end = 14.dp, top = 6.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            YBtn("› رجوع", { vm.go("settings") })
            Spacer(Modifier.size(10.dp))
            Text("الحساب", color = p.ink, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        }

        YCard {
            Head("دخول بحساب يومي", null, p.accent)
            Label("الإيميل")
            YField(email, { email = it }, "الإيميل", keyboard = KeyboardType.Email)
            Spacer(Modifier.height(10.dp))
            Label("الباسورد")
            YField(pass, { pass = it }, "الباسورد")
            Spacer(Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                YBtn(if (vm.authBusy) "…" else "دخول", {
                    if (!vm.authBusy) vm.signIn(email.trim(), pass)
                }, primary = true)
                YBtn("حساب جديد", {
                    if (!vm.authBusy) vm.signUp(email.trim(), pass)
                })
            }
            vm.authError?.let {
                Spacer(Modifier.height(10.dp))
                Text(it, color = p.danger, fontSize = 13.sp)
            }
        }

        YCard {
            Text(
                "بياناتك على الموبايل بتفضل زي ما هي. الدخول بيخلي نفس الحساب يشوف نفس البيانات على أي جهاز.",
                color = p.ink2, fontSize = 13.sp
            )
        }
    }
}
