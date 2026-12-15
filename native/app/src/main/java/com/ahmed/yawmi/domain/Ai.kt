package com.ahmed.yawmi.domain

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject

/** The assistant talks to the same Worker the web command bar uses: POST /ai with a
 *  Firebase ID token, and the reply is {intent, actions[], answer, clarify}. */
object Ai {
    private const val REAL_URL = "https://yawmi-push.ahmedeliwa2007.workers.dev/ai"

    data class Action(
        val op: String,
        val kind: String,
        val title: String,
        val day: String,
        val time: String,
        val newDay: String,
        val newTime: String,
        val scope: String
    )

    data class Reply(
        val intent: String,
        val answer: String,
        val clarify: String,
        val actions: List<Action>,
        val error: String = ""
    )

    suspend fun ask(token: String?, q: String, ctx: List<Pair<String, String>>): Reply =
        withContext(Dispatchers.IO) {
            try {
                val conn = java.net.URL(REAL_URL).openConnection() as java.net.HttpURLConnection
                conn.requestMethod = "POST"
                conn.doOutput = true
                conn.connectTimeout = 20000
                conn.readTimeout = 45000
                conn.setRequestProperty("Content-Type", "application/json")
                if (token != null) conn.setRequestProperty("Authorization", "Bearer $token")
                val ctxJson = JSONArray()
                ctx.forEach { ctxJson.put(JSONObject().put("u", it.first).put("a", it.second)) }
                val body = JSONObject()
                    .put("q", q)
                    .put("ctx", ctxJson)
                    .put("v", 5)
                    .toString()
                conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
                val code = conn.responseCode
                val text = (if (code in 200..299) conn.inputStream else conn.errorStream)
                    ?.bufferedReader()?.use { it.readText() } ?: ""
                if (code !in 200..299) {
                    val why = when (code) {
                        401 -> "محتاج تسجّل دخول الأول عشان المساعد يشتغل."
                        429 -> "المساعد وصل حده النهارده، جرّب بكره."
                        503 -> "المساعد مش متظبط على السيرفر دلوقتي."
                        else -> "المساعد مش راضي يرد ($code)."
                    }
                    return@withContext Reply("error", "", "", emptyList(), why)
                }
                val o = JSONObject(text)
                val acts = ArrayList<Action>()
                val arr = o.optJSONArray("actions")
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val x = arr.optJSONObject(i) ?: continue
                        acts.add(
                            Action(
                                op = x.optString("op"),
                                kind = x.optString("kind"),
                                title = x.optString("title"),
                                day = x.optString("day"),
                                time = x.optString("time"),
                                newDay = x.optString("newDay"),
                                newTime = x.optString("newTime"),
                                scope = x.optString("scope", "one")
                            )
                        )
                    }
                }
                Reply(
                    intent = o.optString("intent"),
                    answer = o.optString("answer"),
                    clarify = o.optString("clarify"),
                    actions = acts
                )
            } catch (e: Exception) {
                Reply("error", "", "", emptyList(), "الشبكة مش متاحة: ${e.message ?: ""}")
            }
        }

    /** Day words the model sends back: اليوم/بكره/بعد بكره/اسم اليوم/تاريخ صريح. */
    fun resolveDay(word: String, today: String): String? {
        val w = word.trim()
        if (w.isEmpty()) return null
        if (Regex("^\\d{4}-\\d{2}-\\d{2}$").matches(w)) return w
        if (w.contains("بعد") && (w.contains("بكر") || w.contains("غد"))) return Dates.addDays(today, 2)
        if (w.contains("بكر") || w.contains("غد")) return Dates.addDays(today, 1)
        if (w.contains("النهار") || w.contains("اليوم")) return today
        val wd = Dates.wdIndex(Dates.parse(today))
        Dates.WEEKDAYS.forEachIndexed { i, name ->
            if (w.contains(name) || (name.length > 3 && w.contains(name.substring(1)))) {
                val delta = ((i - wd) + 7) % 7
                return Dates.addDays(today, if (delta == 0L) 0 else delta.toLong())
            }
        }
        return null
    }

    /** "10:30" stays, "10" becomes 10:00, and a night word pushes it past noon. */
    fun resolveTime(word: String, night: Boolean): String? {
        val w = word.trim()
        if (w.isEmpty()) return null
        val colon = Regex("^(\\d{1,2})[:.](\\d{2})$").find(w)
        if (colon != null) {
            val h = colon.groupValues[1].toIntOrNull() ?: return null
            val m = colon.groupValues[2].toIntOrNull() ?: return null
            return Dates.p2(h.coerceIn(0, 23)) + ":" + Dates.p2(m.coerceIn(0, 59))
        }
        val hour = Regex("^(\\d{1,2})$").find(w)?.groupValues?.get(1)?.toIntOrNull() ?: return null
        var h = hour.coerceIn(0, 23)
        if (night && h in 1..11) h += 12
        return Dates.p2(h) + ":00"
    }
}
