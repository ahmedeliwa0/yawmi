package com.ahmed.yawmi.domain

import com.ahmed.yawmi.data.CampEntity
import com.ahmed.yawmi.data.CampLogEntity
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/** The camp: how many days in, which of its goals are done each day, and how far it got. */
object Camp {
    data class Goal(val id: String, val t: String)

    fun goals(json: String?): List<Goal> {
        if (json.isNullOrBlank()) return emptyList()
        return try {
            val arr = JSONArray(json)
            (0 until arr.length()).map { i ->
                val o = arr.getJSONObject(i)
                Goal(o.optString("id"), o.optString("t"))
            }
        } catch (e: Exception) {
            emptyList()
        }
    }

    fun withGoal(json: String?, t: String): String {
        val arr = try { JSONArray(json ?: "[]") } catch (e: Exception) { JSONArray() }
        arr.put(JSONObject().put("id", "cg" + UUID.randomUUID().toString().take(6)).put("t", t))
        return arr.toString()
    }

    fun withoutGoal(json: String?, id: String): String {
        val arr = try { JSONArray(json ?: "[]") } catch (e: Exception) { JSONArray() }
        val out = JSONArray()
        for (i in 0 until arr.length()) {
            val o = arr.getJSONObject(i)
            if (o.optString("id") != id) out.put(o)
        }
        return out.toString()
    }

    fun endKey(c: CampEntity): String = Dates.addDays(c.start, (c.days - 1).toLong())

    fun dayNo(c: CampEntity, k: String): Int =
        (Dates.parse(k).toEpochDay() - Dates.parse(c.start).toEpochDay()).toInt() + 1

    fun active(c: CampEntity, k: String): Boolean = k >= c.start && k <= endKey(c)

    /** Average of the camp goals done over the days that have passed, as a percentage. */
    fun progress(c: CampEntity, logs: List<CampLogEntity>, today: String): Int {
        val g = goals(c.goalsJson)
        if (g.isEmpty()) return 0
        var days = 0
        var done = 0
        var k = c.start
        val end = if (endKey(c) > today) today else endKey(c)
        while (k <= end) {
            days++
            done += g.count { goal -> logs.any { it.dayKey == k && it.goalId == goal.id } }
            k = Dates.addDays(k, 1)
        }
        if (days == 0) return 0
        return Math.round(done.toDouble() / (days * g.size) * 100).toInt()
    }
}
