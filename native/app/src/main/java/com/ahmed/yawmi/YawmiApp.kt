package com.ahmed.yawmi

import android.app.Application
import com.ahmed.yawmi.data.AppDatabase

class YawmiApp : Application() {
    val db: AppDatabase by lazy { AppDatabase.get(this) }
}
