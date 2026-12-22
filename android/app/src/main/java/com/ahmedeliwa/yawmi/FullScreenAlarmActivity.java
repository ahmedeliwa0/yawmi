package com.ahmedeliwa.yawmi;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Build;
import android.os.Bundle;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * The appointment, taking the whole screen: its time, its name, its note, and the two things a
 * person wants at that moment, إيقاف and تأجيل.
 *
 * Shown over the lock screen and it turns the screen on, which is what makes it behave like an
 * alarm clock rather than a banner. Snooze puts the same appointment back on the alarm list ten
 * minutes out, so it comes back through the same path.
 */
public class FullScreenAlarmActivity extends Activity {

    private String id = "", title = "يومي", body = "";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        read(getIntent());
        setContentView(build());
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        read(i);
        setContentView(build());
    }

    private void read(Intent i) {
        if (i == null) return;
        id = i.getStringExtra("id") == null ? "" : i.getStringExtra("id");
        String t = i.getStringExtra("title");
        String bd = i.getStringExtra("body");
        title = TextUtils.isEmpty(t) ? "يومي" : t;
        body = bd == null ? "" : bd;
    }

    private int dp(int v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    private View build() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(Color.parseColor("#15120F"));
        root.setPadding(dp(24), dp(64), dp(24), dp(40));
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        TextView clock = new TextView(this);
        clock.setText(new SimpleDateFormat("h:mm", Locale.US).format(new Date()));
        clock.setTextColor(Color.parseColor("#F4EFE6"));
        clock.setTextSize(TypedValue.COMPLEX_UNIT_SP, 64);
        clock.setTypeface(Typeface.DEFAULT_BOLD);
        clock.setGravity(Gravity.CENTER);
        root.addView(clock);

        TextView kind = new TextView(this);
        kind.setText("موعدك دلوقتي");
        kind.setTextColor(Color.parseColor("#C9A227"));
        kind.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        kind.setGravity(Gravity.CENTER);
        kind.setPadding(0, dp(6), 0, dp(26));
        root.addView(kind);

        TextView name = new TextView(this);
        name.setText(title);
        name.setTextColor(Color.parseColor("#F4EFE6"));
        name.setTextSize(TypedValue.COMPLEX_UNIT_SP, 30);
        name.setTypeface(Typeface.DEFAULT_BOLD);
        name.setGravity(Gravity.CENTER);
        root.addView(name);

        if (!body.isEmpty()) {
            TextView note = new TextView(this);
            note.setText(body);
            note.setTextColor(Color.parseColor("#B9AF9E"));
            note.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
            note.setGravity(Gravity.CENTER);
            note.setPadding(0, dp(10), 0, 0);
            root.addView(note);
        }

        View spacer = new View(this);
        spacer.setLayoutParams(new LinearLayout.LayoutParams(1, 0, 1f));
        root.addView(spacer);

        Button stop = new Button(this);
        stop.setText("إيقاف");
        stop.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        stop.setTextColor(Color.parseColor("#15120F"));
        stop.setBackgroundColor(Color.parseColor("#C9A227"));
        stop.setOnClickListener(v -> {
            AlarmReceiver.clear(this, id);
            finish();
        });
        root.addView(stop, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(60)));

        Button snooze = new Button(this);
        snooze.setText("تأجيل ١٠ دقايق");
        snooze.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        snooze.setTextColor(Color.parseColor("#F4EFE6"));
        snooze.setBackgroundColor(Color.parseColor("#2A241D"));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(56));
        lp.topMargin = dp(12);
        snooze.setLayoutParams(lp);
        snooze.setOnClickListener(v -> {
            AlarmReceiver.snooze(this, id, title, body, 10);
            AlarmReceiver.clear(this, id);
            finish();
        });
        root.addView(snooze);
        return root;
    }
}
