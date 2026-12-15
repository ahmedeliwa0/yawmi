#!/usr/bin/env bash
# Boot the app on an emulator and photograph every screen, so the parity work is
# checked by looking at pixels instead of by reading code.
set -u
PKG=com.ahmed.yawmi
OUT=shots
mkdir -p "$OUT"
ADB="adb -s emulator-5554"

# An emulator launcher ANR dialog covers the screen and eats every tap; clear it first.
clear_anr() {
  $ADB shell uiautomator dump /sdcard/anr.xml >/dev/null 2>&1
  if $ADB shell cat /sdcard/anr.xml 2>/dev/null | grep -q "isn't responding"; then
    $ADB shell input keyevent KEYCODE_BACK
    $ADB shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS >/dev/null 2>&1
    sleep 1
  fi
}

shot() { # shot <name>
  clear_anr
  sleep "${2:-2}"
  $ADB exec-out screencap -p > "$OUT/$1.png"
  echo "shot $1"
}

# Center of the first node whose text or content-desc contains $1, from a UI dump.
find_node() {
  $ADB shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
  $ADB pull /sdcard/ui.xml /tmp/ui.xml >/dev/null 2>&1
  python3 - "$1" <<'PY'
import re, sys, xml.etree.ElementTree as ET
needle = sys.argv[1]
try:
    root = ET.parse('/tmp/ui.xml').getroot()
except Exception:
    print('')
    raise SystemExit
for n in root.iter('node'):
    text = (n.get('text') or '') + ' ' + (n.get('content-desc') or '')
    if needle in text:
        b = n.get('bounds') or ''
        m = re.match(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', b)
        if m:
            x1, y1, x2, y2 = map(int, m.groups())
            print(f'{(x1 + x2) // 2} {(y1 + y2) // 2}')
            raise SystemExit
print('')
PY
}

tap() { # tap <text-or-desc>
  clear_anr
  local xy
  xy=$(find_node "$1")
  if [ -z "$xy" ]; then
    echo "MISSING: $1"
    return 1
  fi
  # shellcheck disable=SC2086
  $ADB shell input tap $xy
  sleep 1
}

$ADB install -r app-debug.apk
$ADB shell pm grant $PKG android.permission.ACCESS_FINE_LOCATION 2>/dev/null
$ADB shell pm grant $PKG android.permission.POST_NOTIFICATIONS 2>/dev/null
$ADB shell settings put global window_animation_scale 0
$ADB shell settings put global transition_animation_scale 0
$ADB shell settings put global animator_duration_scale 0
$ADB shell settings put secure anr_show_background 0 2>/dev/null
$ADB shell am start -n $PKG/.MainActivity
sleep 8
shot 01-day-wird

tap "المهام";        shot 02-day-tasks
tap "العادات";       shot 03-day-habits
tap "المصروفات";      shot 04-day-spend
tap "الرحلات";       shot 05-day-trips
tap "الصلاة"

open_menu() { tap "القائمة"; }

open_menu; tap "الشهر";        shot 06-month
open_menu; tap "الإحصاء";      shot 07-stats
open_menu; tap "المراجعة";     shot 08-review
open_menu; tap "المعسكر";      shot 09-camp
tap "ابدأ المعسكر"; shot 09b-camp-open
open_menu; tap "Glow up";      shot 10-glow
open_menu; tap "إدارة العادات"; shot 11-habits-admin
open_menu; tap "الأماكن";       shot 12-where
open_menu; tap "الاتصال";       shot 13-conn
open_menu; tap "المزامنة";      shot 14-sync
open_menu; tap "الاستخدام";     shot 15-usage
open_menu; tap "المصادر";       shot 16-feeds
open_menu; tap "الاستيراد";    shot 17-import
open_menu; tap "لحظات";        shot 18-moments
open_menu; tap "المساعد";      shot 19-assistant
open_menu; tap "بحث";          shot 20-search
open_menu; tap "الإعدادات";    shot 21-settings

ls -la "$OUT"
