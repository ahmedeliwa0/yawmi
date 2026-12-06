package com.ahmedeliwa.yawmi;

import android.Manifest;
import android.content.ContentResolver;
import android.content.ContentUris;
import android.content.ContentValues;
import android.database.Cursor;
import android.net.Uri;
import android.provider.CalendarContract;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * The phone's own calendar, for the web layer: read the events of a month, list the
 * calendars that can be written to, and add an event to one of them.
 *
 * Everything goes through CalendarContract, so it shows up in whatever calendar app
 * the phone already uses (Google, Samsung, the local one) and repeats are expanded by
 * the platform itself through the Instances table.
 */
@CapacitorPlugin(
        name = "YawmiCalendar",
        permissions = @Permission(
                strings = {Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR},
                alias = "calendar"
        )
)
public class YawmiCalendarPlugin extends Plugin {

    private static final int ACCESS_CONTRIBUTOR = 500;

    private boolean granted() {
        return getPermissionState("calendar") == PermissionState.GRANTED;
    }

    @PluginMethod
    public void status(PluginCall call) {
        call.resolve(state());
    }

    private JSObject state() {
        JSObject o = new JSObject();
        boolean g = granted();
        o.put("granted", g);
        o.put("read", g);
        o.put("write", g);
        return o;
    }

    @PluginMethod
    public void request(PluginCall call) {
        if (granted()) {
            call.resolve(state());
            return;
        }
        requestPermissionForAlias("calendar", call, "afterRequest");
    }

    @PermissionCallback
    private void afterRequest(PluginCall call) {
        call.resolve(state());
    }

    /** Calendars that exist on the phone; writable ones are flagged. */
    @PluginMethod
    public void calendars(PluginCall call) {
        if (!granted()) {
            call.reject("permission denied");
            return;
        }
        JSArray out = new JSArray();
        String[] proj = {
                CalendarContract.Calendars._ID,
                CalendarContract.Calendars.CALENDAR_DISPLAY_NAME,
                CalendarContract.Calendars.CALENDAR_COLOR,
                CalendarContract.Calendars.IS_PRIMARY,
                CalendarContract.Calendars.VISIBLE,
                CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL,
                CalendarContract.Calendars.ACCOUNT_NAME
        };
        Cursor c = null;
        try {
            c = getContext().getContentResolver().query(
                    CalendarContract.Calendars.CONTENT_URI, proj, null, null,
                    CalendarContract.Calendars.IS_PRIMARY + " DESC, " + CalendarContract.Calendars.CALENDAR_DISPLAY_NAME + " ASC");
            if (c != null) {
                while (c.moveToNext()) {
                    long id = c.getLong(0);
                    String name = c.getString(1);
                    int color = c.isNull(2) ? 0 : c.getInt(2);
                    boolean primary = !c.isNull(3) && c.getInt(3) == 1;
                    boolean visible = c.isNull(4) || c.getInt(4) == 1;
                    int level = c.isNull(5) ? 0 : c.getInt(5);
                    JSObject o = new JSObject();
                    o.put("id", String.valueOf(id));
                    o.put("name", name == null || name.trim().isEmpty() ? "تقويم" : name);
                    o.put("color", color == 0 ? "#4fcdb5" : String.format("#%06X", (0xFFFFFF & color)));
                    o.put("primary", primary);
                    o.put("visible", visible);
                    o.put("writable", level >= ACCESS_CONTRIBUTOR);
                    out.put(o);
                }
            }
        } catch (Exception e) {
            call.reject("could not read calendars: " + e.getMessage());
            return;
        } finally {
            if (c != null) c.close();
        }
        JSObject res = new JSObject();
        res.put("calendars", out);
        res.put("primary", primaryCalendarId());
        call.resolve(res);
    }

    private String primaryCalendarId() {
        String[] proj = {CalendarContract.Calendars._ID};
        Cursor c = null;
        try {
            c = getContext().getContentResolver().query(
                    CalendarContract.Calendars.CONTENT_URI, proj,
                    CalendarContract.Calendars.IS_PRIMARY + "=1 AND " + CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + ">=" + ACCESS_CONTRIBUTOR,
                    null, null);
            if (c != null && c.moveToFirst()) return String.valueOf(c.getLong(0));
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        // no primary marked: first writable, visible calendar
        try {
            c = getContext().getContentResolver().query(
                    CalendarContract.Calendars.CONTENT_URI, proj,
                    CalendarContract.Calendars.CALENDAR_ACCESS_LEVEL + ">=" + ACCESS_CONTRIBUTOR,
                    null, CalendarContract.Calendars.IS_PRIMARY + " DESC");
            if (c != null && c.moveToFirst()) return String.valueOf(c.getLong(0));
        } catch (Exception ignored) {
        } finally {
            if (c != null) c.close();
        }
        return null;
    }

    /** Events (and every repeat of them) whose start falls inside [from, to). */
    @PluginMethod
    public void events(PluginCall call) {
        if (!granted()) {
            call.reject("permission denied");
            return;
        }
        long from = call.getLong("from", 0L);
        long to = call.getLong("to", 0L);
        if (from <= 0 || to <= from) {
            call.reject("bad range");
            return;
        }
        Uri.Builder b = CalendarContract.Instances.CONTENT_URI.buildUpon();
        ContentUris.appendId(b, from);
        ContentUris.appendId(b, to);
        String[] proj = {
                CalendarContract.Instances.EVENT_ID,
                CalendarContract.Instances.TITLE,
                CalendarContract.Instances.BEGIN,
                CalendarContract.Instances.END,
                CalendarContract.Instances.ALL_DAY,
                CalendarContract.Instances.CALENDAR_ID,
                CalendarContract.Instances.CALENDAR_DISPLAY_NAME,
                CalendarContract.Instances.CALENDAR_COLOR,
                CalendarContract.Instances.EVENT_LOCATION,
                CalendarContract.Instances.START_DAY,
                CalendarContract.Instances.END_DAY
        };
        JSArray out = new JSArray();
        Cursor c = null;
        try {
            c = getContext().getContentResolver().query(b.build(), proj,
                    CalendarContract.Instances.VISIBLE + "=1", null,
                    CalendarContract.Instances.BEGIN + " ASC");
            if (c != null) {
                while (c.moveToNext()) {
                    JSObject o = new JSObject();
                    long eventId = c.getLong(0);
                    String title = c.getString(1);
                    long begin = c.getLong(2);
                    long end = c.getLong(3);
                    boolean allDay = !c.isNull(4) && c.getInt(4) == 1;
                    long calId = c.getLong(5);
                    String calName = c.getString(6);
                    int color = c.isNull(7) ? 0 : c.getInt(7);
                    String loc = c.getString(8);
                    o.put("id", String.valueOf(eventId) + "-" + begin);
                    o.put("eventId", String.valueOf(eventId));
                    o.put("title", title == null || title.trim().isEmpty() ? "موعد" : title);
                    o.put("begin", begin);
                    o.put("end", end);
                    o.put("allDay", allDay);
                    o.put("cal", String.valueOf(calId));
                    o.put("calName", calName == null ? "" : calName);
                    o.put("color", color == 0 ? "#4fcdb5" : String.format("#%06X", (0xFFFFFF & color)));
                    if (loc != null && !loc.trim().isEmpty()) o.put("loc", loc);
                    if (allDay) {
                        // all-day instances are anchored at UTC midnight; use the Julian day so the
                        // date never slips a day in a timezone west of UTC
                        long sd = c.isNull(9) ? 0 : c.getLong(9);
                        long ed = c.isNull(10) ? 0 : c.getLong(10);
                        if (sd > 0) {
                            o.put("d0", dayKey(sd));
                            o.put("d1", dayKey(Math.max(sd, ed - 1)));
                        }
                    }
                    out.put(o);
                }
            }
        } catch (Exception e) {
            call.reject("could not read events: " + e.getMessage());
            return;
        } finally {
            if (c != null) c.close();
        }
        JSObject res = new JSObject();
        res.put("events", out);
        call.resolve(res);
    }

    /** Insert one timed event; returns the new event id. */
    @PluginMethod
    public void addEvent(PluginCall call) {
        if (!granted()) {
            call.reject("permission denied");
            return;
        }
        String title = call.getString("title", "");
        if (title == null || title.trim().isEmpty()) {
            call.reject("title required");
            return;
        }
        long begin = call.getLong("begin", 0L);
        long end = call.getLong("end", 0L);
        if (begin <= 0) {
            call.reject("begin required");
            return;
        }
        if (end <= begin) end = begin + 30 * 60 * 1000L;
        String calId = call.getString("calendarId", null);
        if (calId == null || calId.trim().isEmpty()) calId = primaryCalendarId();
        if (calId == null) {
            call.reject("no writable calendar on this phone");
            return;
        }
        ContentValues cv = new ContentValues();
        cv.put(CalendarContract.Events.CALENDAR_ID, Long.parseLong(calId));
        cv.put(CalendarContract.Events.TITLE, title.trim());
        cv.put(CalendarContract.Events.DTSTART, begin);
        cv.put(CalendarContract.Events.DTEND, end);
        cv.put(CalendarContract.Events.EVENT_TIMEZONE, TimeZone.getDefault().getID());
        cv.put(CalendarContract.Events.HAS_ALARM, 0);
        String loc = call.getString("location", null);
        if (loc != null && !loc.trim().isEmpty()) cv.put(CalendarContract.Events.EVENT_LOCATION, loc.trim());
        try {
            ContentResolver cr = getContext().getContentResolver();
            Uri u = cr.insert(CalendarContract.Events.CONTENT_URI, cv);
            if (u == null) {
                call.reject("the calendar refused the event");
                return;
            }
            JSObject o = new JSObject();
            o.put("id", u.getLastPathSegment());
            o.put("calendarId", calId);
            call.resolve(o);
        } catch (Exception e) {
            call.reject("could not add the event: " + e.getMessage());
        }
    }

    private static String dayKey(long julianDay) {
        long ms = (julianDay - 2440588L) * 86400000L;
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date(ms));
    }
}
