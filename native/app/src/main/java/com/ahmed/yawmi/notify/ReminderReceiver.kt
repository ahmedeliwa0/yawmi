package com.ahmed.yawmi.notify

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/** One alarm went off: show it, then put the next window of alarms in place. */
class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(ctx: Context, intent: Intent) {
        val title = ReminderScheduler.titleOf(intent)
        val body = ReminderScheduler.bodyOf(intent)
        Notifier.show(ctx, title.hashCode() + body.hashCode(), title, body)
        val pending = goAsync()
        val app = ctx.applicationContext
        CoroutineScope(Dispatchers.IO).launch {
            try {
                ReminderScheduler.scheduleAll(app)
            } catch (e: Exception) {
            } finally {
                pending.finish()
            }
        }
    }
}
