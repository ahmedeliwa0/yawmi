package com.ahmed.yawmi.data

import android.content.Context

/** The handful of choices that are not part of the day's data. */
class Prefs(ctx: Context) {
    private val sp = ctx.applicationContext.getSharedPreferences("yawmi", Context.MODE_PRIVATE)

    var themeMode: Int
        get() = sp.getInt("theme", 0)
        set(v) = sp.edit().putInt("theme", v).apply()
}
