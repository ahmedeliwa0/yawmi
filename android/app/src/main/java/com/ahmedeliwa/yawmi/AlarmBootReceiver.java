package com.ahmedeliwa.yawmi;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** A reboot clears every pending alarm, so the stored appointments go back on the AlarmManager. */
public class AlarmBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent in) {
        if (c == null || in == null) return;
        String a = in.getAction();
        if (Intent.ACTION_BOOT_COMPLETED.equals(a)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
                || "android.intent.action.QUICKBOOT_POWERON".equals(a)) {
            YawmiAlarmPlugin.rescheduleStored(c);
        }
    }
}
