package com.ahmed.yawmi.data

import android.content.Context

/** The handful of choices that are not part of the day's data. */
class Prefs(ctx: Context) {
    private val sp = ctx.applicationContext.getSharedPreferences("yawmi", Context.MODE_PRIVATE)

    var themeMode: Int
        get() = sp.getInt("theme", 0)
        set(v) = sp.edit().putInt("theme", v).apply()

    var lastSync: Long
        get() = sp.getLong("lastSync", 0L)
        set(v) = sp.edit().putLong("lastSync", v).apply()

    /** The sources page: plain links, one per line. */
    var feeds: List<String>
        get() = (sp.getString("feeds", "") ?: "").split("\n").filter { it.isNotBlank() }
        set(v) = sp.edit().putString("feeds", v.joinToString("\n")).apply()
}
