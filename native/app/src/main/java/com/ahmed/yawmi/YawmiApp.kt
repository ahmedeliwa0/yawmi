package com.ahmed.yawmi

import android.app.Application
import com.ahmed.yawmi.data.AppDatabase
import com.ahmed.yawmi.notify.Notifier

class YawmiApp : Application() {
    val db: AppDatabase by lazy { AppDatabase.get(this) }

    override fun onCreate() {
        super.onCreate()
        Notifier.ensureChannel(this)
    }
}
