package com.ahmed.yawmi.data

import org.json.JSONArray
import org.json.JSONObject

/** The imported calendars, kept as a small JSON list in prefs: id, name, url, last refresh, count. */
object IcsFeeds {
    data class Row(val id: String, val name: String, val url: String, val at: Long, val n: Int)

    fun read(p: Prefs): List<Row> {
        val raw = p.feedsJson
        if (raw.isBlank()) return emptyList()
        return try {
            val arr = JSONArray(raw)
            (0 until arr.length()).map { i ->
                val o = arr.getJSONObject(i)
                Row(
                    id = o.optString("id"),
                    name = o.optString("name"),
                    url = o.optString("url"),
                    at = o.optLong("at"),
                    n = o.optInt("n")
                )
            }
        } catch (e: Exception) {
            emptyList()
        }
    }

    fun write(p: Prefs, rows: List<Row>) {
        val arr = JSONArray()
        rows.forEach { r ->
            arr.put(
                JSONObject()
                    .put("id", r.id).put("name", r.name).put("url", r.url)
                    .put("at", r.at).put("n", r.n)
            )
        }
        p.feedsJson = arr.toString()
    }
}
