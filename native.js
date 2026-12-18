/* الإدارة — native bridge for the Android app (Capacitor).
   This file is also shipped to the live PWA, where it does nothing at all:
   every entry point below exits immediately unless it runs inside the app. */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;

  var P = C.Plugins || {};
  var LN = P.LocalNotifications;
  var ALARM = P.YawmiAlarm;
  var WIDGET = P.YawmiWidget;
  var SHELL = P.YawmiShell;
  var SEC = P.YawmiSecure;      // Android Keystore backed password store
  var TRK = P.YawmiTrack;       // foreground-service trip tracking
  var CAL = P.YawmiCalendar;    // the phone's own calendar (CalendarContract)
  var USAGE = P.YawmiUsage;     // Android's app-usage log, behind the Usage access permission
  var CHANNEL = 'yawmi-reminders';
  var HORIZON = 30;                 // days of wird reminders kept scheduled
  var K_IDS = 'yawmi.nid';
  var K_ASKED = 'yawmi.nasked';

  function app() { return window.YawmiApp || null; }

  /* ---- login helpers the web layer uses ---------------------------------- */

  /* The password never lands in localStorage: the Keystore key is non-exportable and the
     ciphertext is useless on another phone or after a factory reset. */
  if (SEC) {
    window.YawmiSecure = {
      set: function (v) {
        return SEC.set({ value: String(v == null ? '' : v) }).then(function () { return true; })
          .catch(function () { return false; });
      },
      get: function () {
        return SEC.get().then(function (r) { return (r && r.value) || ''; })
          .catch(function () { return ''; });
      },
      clear: function () {
        return SEC.clear().then(function () { return true; }).catch(function () { return false; });
      }
    };
  }

  /* ---- trip measurement: keeps running with the screen locked ------------- */

  if (TRK) {
    window.YawmiTrip = {
      start: function (fresh) { return TRK.start({ reset: fresh !== false }).then(function (r) { return r || {}; }); },
      stats: function () { return TRK.stats().then(function (r) { return r || {}; }); },
      stop: function () { return TRK.stop().then(function (r) { return r || {}; }); },
      reset: function () { return TRK.reset().catch(function () {}); }
    };
  }
  /* ---- the phone's calendar, for the التقويم tab --------------------------- */

  if (CAL) {
    window.YawmiCal = {
      status: function () { return CAL.status().then(function (r) { return r || {}; }).catch(function () { return { granted: false }; }); },
      request: function () { return CAL.request().then(function (r) { return r || {}; }).catch(function () { return { granted: false }; }); },
      calendars: function () { return CAL.calendars().then(function (r) { return r || {}; }).catch(function () { return { calendars: [] }; }); },
      events: function (from, to) {
        return CAL.events({ from: from, to: to }).then(function (r) { return r || {}; })
          .catch(function (e) { return { events: [], err: (e && (e.message || e)) || 'تعذّر قراءة التقويم' }; });
      },
      add: function (o) { return CAL.addEvent(o).then(function (r) { return r || {}; }); },
      update: function (o) { return CAL.updateEvent(o).then(function (r) { return r || {}; }); },
      del: function (o) { return CAL.deleteEvent(o).then(function (r) { return r || {}; }); }
    };
  }

  /* ---- how long each app was on screen, for the tab inside الإعدادات --------- */

  /* Android keeps the usage log behind "Usage access", a special permission the app
     cannot grant itself. These three calls are all the page needs: is the switch on,
     open the screen that turns it on, and read the numbers once it is. */
  if (USAGE) {
    window.YawmiUsage = {
      status: function () {
        return USAGE.status().then(function (r) { return r || {}; })
          .catch(function () { return { granted: false }; });
      },
      openSettings: function () { return USAGE.openSettings().catch(function () {}); },
      stats: function (days) {
        return USAGE.stats({ days: days || 1 }).then(function (r) { return r || {}; })
          .catch(function (e) { return { granted: false, apps: [], err: (e && (e.message || e)) || '' }; });
      }
    };
  }

  /* ---- منع الاسكرين شوت على تاب العادات ------------------------------------ */

  /* أندرويد بيمنع اللقط على مستوى النافذة (FLAG_SECURE). الصفحة بتقول وقت ما تاب
     العادات بيبان، وبنشيله أول ما يخرج منه — فباقي التطبيق بيتصوّر عادي. */
  if (SHELL && SHELL.setSecure) {
    var shotOn = false;
    window.YawmiShot = function (on) {
      on = !!on;
      if (on === shotOn) return;
      shotOn = on;
      SHELL.setSecure({ on: on }).catch(function () { shotOn = !on; });
    };
  }

  function log() { try { console.log.apply(console, ['[yawmi-native]'].concat([].slice.call(arguments))); } catch (e) {} }

  /* 'YYYY-MM-DD' + 'HH:MM' in device-local time */
  function at(dateKey, hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
    if (!m) return null;
    var d;
    if (dateKey) {
      var p = String(dateKey).split('-');
      d = new Date(+p[0], +p[1] - 1, +p[2], +m[1], +m[2], 0, 0);
    } else {
      var n = new Date();
      d = new Date(n.getFullYear(), n.getMonth(), n.getDate(), +m[1], +m[2], 0, 0);
    }
    return isNaN(d.getTime()) ? null : d;
  }

  /* one stable notification id per reminder key */
  var ids = {};
  try { ids = JSON.parse(localStorage.getItem(K_IDS) || '{}') || {}; } catch (e) { ids = {}; }
  function nid(k) {
    if (typeof ids[k] === 'number') return ids[k];
    var h = 5381, i;
    for (i = 0; i < k.length; i++) h = ((h * 33) ^ k.charCodeAt(i)) >>> 0;
    var used = {}, v;
    Object.keys(ids).forEach(function (x) { used[ids[x]] = 1; });
    v = (h % 2000000000) + 1;
    while (used[v]) v = (v % 2000000000) + 1;
    ids[k] = v;
    return v;
  }
  function saveIds(keep) {
    var out = {};
    keep.forEach(function (k) { if (typeof ids[k] === 'number') out[k] = ids[k]; });
    ids = out;
    try { localStorage.setItem(K_IDS, JSON.stringify(ids)); } catch (e) {}
  }

  /* The reminder list comes from the app itself. remItems() covers today + 2 days;
     for the app-closed case we extend the wird using the app's own remPad(), so the
     reminder times are never reimplemented here. Prayer reminders are not scheduled. */
  function collect() {
    var A = app();
    if (!A) return null;
    var out = [], seen = {}, today = A.todayKey(), d, k, pd;
    function add(it) {
      if (!it || !it.id || seen[it.id]) return;
      seen[it.id] = 1;
      out.push(it);
    }
    (A.remItems() || []).forEach(add);

    for (d = 0; d < HORIZON; d++) {
      k = A.addDays(today, d);
      pd = A.getDay(k);
      var wr = (A.goals() && A.goals().wr) || {};
      A.WRD.forEach(function (w) {
        var raw = wr[w[0]];
        if (!raw || !/^\d{1,2}:\d{2}$/.test(raw)) return;
        if (pd.wd && pd.wd[w[0]]) return;
        add({
          id: 'w-' + w[0] + '-' + k,
          date: k,
          time: A.remPad(raw),
          title: '📖 ' + w[1],
          body: 'تذكير الورد والأذكار'
        });
      });
    }
    return out;
  }

  function ensurePermission() {
    if (!LN) return Promise.resolve(false);
    return LN.checkPermissions().then(function (p) {
      if (p && p.display === 'granted') return true;
      return LN.requestPermissions().then(function (r) {
        return !!(r && r.display === 'granted');
      });
    }).catch(function () { return false; });
  }

  function ensureChannel() {
    if (!LN) return Promise.resolve();
    return LN.createChannel({
      id: CHANNEL,
      name: 'تذكيرات الإدارة',
      description: 'الأذكار والورد والمهام والمواعيد',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#4fcdb5'
    }).catch(function () {});
  }

  function exactAlarm() {
    if (!LN || !LN.checkExactNotificationSetting) return Promise.resolve('unknown');
    return LN.checkExactNotificationSetting()
      .then(function (s) { return (s && s.exact_alarm) || 'unknown'; })
      .catch(function () { return 'unknown'; });
  }
  function askExactAlarm() {
    return exactAlarm().then(function (st) {
      if (st === 'granted' || st === 'unknown') return st;
      if (!LN.changeExactNotificationSetting) return st;
      return LN.changeExactNotificationSetting()
        .then(function (s) { return (s && s.exact_alarm) || st; })
        .catch(function () { return st; });
    });
  }

  function pushWidget(A) {
    if (!WIDGET || !WIDGET.setUpcoming || !A) return;
    var today = A.todayKey(), out = [], d, k, PT;
    for (d = 0; d < HORIZON; d++) {
      k = A.addDays(today, d);
      PT = A.ptimes(k);
      A.PR.forEach(function (p) { out.push({ d: k, n: p[1], t: A.hhmm(PT[p[0]]) }); });
    }
    WIDGET.setUpcoming({ entries: out }).catch(function () {});
  }

  function run() {
    var items = collect();
    if (!items) { log('app not ready yet'); return Promise.resolve(); }
    return ensurePermission().then(function (granted) {
      return ensureChannel().then(function () {
        return LN.getPending();
      }).then(function (p) {
        var pending = (p && p.notifications) || [];
        if (!pending.length) return;
        return LN.cancel({ notifications: pending.map(function (n) { return { id: n.id }; }) });
      }).then(function () {
        var now = Date.now() + 10000, notifs = [], keep = [], alarms = [];
        items.forEach(function (it) {
          var when = at(it.date, it.time);
          if (!when) return;
          var ms = when.getTime();
          if (!it.date && ms < now) ms += 86400000;   // goal/habit reminder with no date: next occurrence
          if (ms < now) return;
          /* every reminder goes to the native scheduler: the plugin builds its notifications as
             VISIBILITY_PRIVATE and cannot attach a full-screen intent, so a prayer or a wird would
             stay hidden on a locked screen. The plugin stays only as the fallback for a build that
             has no native alarm plugin. */
          if (ALARM && ALARM.sync) {
            /* an ordinary reminder: the alarm is a high-importance notification, not a
               full-screen one. Appointments have their own path (YawmiNotify), so nothing
               that reaches here ever takes the screen. */
            alarms.push({ id: it.id, title: it.title || 'الإدارة', body: it.body || '', ms: ms, full: false });
            return;
          }
          keep.push(it.id);
          notifs.push({
            id: nid(it.id),
            title: it.title || 'الإدارة',
            body: it.body || '',
            channelId: CHANNEL,
            smallIcon: 'ic_stat_yawmi',
            autoCancel: true,
            schedule: { at: new Date(ms), allowWhileIdle: true }
          });
        });
        saveIds(keep);
        pushAlarms(alarms);
        log('scheduled ' + notifs.length + '/' + items.length + ' reminders, permission=' + granted);
        if (!notifs.length) return;
        return LN.schedule({ notifications: notifs });
      }).then(function () {
        pushWidget(app());
      });
    });
  }

  /* The notifications plugin cannot attach a full-screen intent and always builds its
     notifications private, so every reminder is scheduled natively instead: same AlarmManager,
     but our own notification with explicit public visibility, and a full-screen intent for an
     appointment. The list is replaced whole every time, so an edit, a delete or a restart lands
     here the same way it lands in the plugin's own list. */
  function pushAlarms(alarms) {
    if (!ALARM || !ALARM.sync) return;
    var now = Date.now(), out = [];
    (alarms || []).forEach(function (a) {
      if (!a || !a.id || !a.ms) return;
      if (+a.ms < now + 5000) return;
      out.push(a);
    });
    ALARM.sync({ alarms: JSON.stringify(out) }).catch(function (e) {
      log('alarm sync failed: ' + ((e && e.message) || e));
    });
  }

  /* the settings screen asks whether the phone will let an appointment take the screen */
  window.yawmiAlarmState = function () {
    if (!ALARM || !ALARM.state) return Promise.resolve(null);
    return ALARM.state().catch(function () { return null; });
  };
  window.yawmiAlarmTest = function () {
    if (!ALARM || !ALARM.test) return Promise.resolve(null);
    return ALARM.test().catch(function () { return null; });
  };
  window.yawmiAlarmSettings = function () {
    if (!ALARM || !ALARM.openSettings) return Promise.resolve(null);
    return ALARM.openSettings().catch(function () { return null; });
  };

  var running = false, dirty = false;
  function schedule() {
    if (!LN) return Promise.resolve();
    if (running) { dirty = true; return Promise.resolve(); }
    running = true;
    return run()
      .catch(function (e) { log('schedule failed: ' + ((e && e.message) || e)); })
      .then(function () {
        running = false;
        if (dirty) { dirty = false; return schedule(); }
      });
  }

  /* Honor's battery manager will freeze the app if it is left on the optimized list */
  function batteryState() {
    if (!SHELL || !SHELL.batteryStatus) return Promise.resolve('unknown');
    return SHELL.batteryStatus()
      .then(function (r) { return (r && r.exempt) ? 'exempt' : 'not'; })
      .catch(function () { return 'unknown'; });
  }
  function askBattery() {
    return batteryState().then(function (st) {
      if (st === 'exempt') { alert('تمام، الإدارة مسموح له يشتغل في الخلفية.'); return st; }
      if (!SHELL || !SHELL.openBatterySettings) {
        alert('افتح الإعدادات › التطبيقات › الإدارة › البطارية واختار "بدون قيود".');
        return st;
      }
      return SHELL.openBatterySettings()
        .then(function () { return 'asked'; })
        .catch(function () {
          alert('افتح الإعدادات › التطبيقات › الإدارة › البطارية واختار "بدون قيود".');
          return 'asked';
        });
    });
  }

  function ensureStatusPermission() {
    if (!LN) return Promise.resolve('unknown');
    return LN.checkPermissions().then(function (p) { return (p && p.display) || 'unknown'; }).catch(function () { return 'unknown'; });
  }
  function pendingCount() {
    if (!LN) return Promise.resolve({ count: 0, next: '' });
    return LN.getPending().then(function (p) {
      var list = (p && p.notifications) || [];
      var times = list.map(function (n) { return n.schedule && n.schedule.at ? new Date(n.schedule.at).getTime() : 0; })
        .filter(function (t) { return t > Date.now(); }).sort(function (a, b) { return a - b; });
      var next = times.length ? 'القادم: ' + new Date(times[0]).toLocaleString('ar-EG', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric' }) : 'مفيش تذكيرات مجدولة';
      return { count: list.length, next: next };
    }).catch(function () { return { count: 0, next: '' }; });
  }
  /* a status line he can read out loud, so a failing reminder can be diagnosed without a PC */
  function status() {
    return Promise.all([ensureStatusPermission(), exactAlarm(), pendingCount(), batteryState()]).then(function (r) {
      var perm = r[0] === 'granted' ? 'مسموحة' : 'مقفولة';
      var ex = r[1] === 'granted' ? 'مسموح' : (r[1] === 'denied' ? 'مقفول' : 'مش معروف');
      var bt = r[3] === 'exempt' ? 'مفتوح' : (r[3] === 'not' ? 'مقيّد' : 'مش معروف');
      return 'الإشعارات: ' + perm + '\nالمنبّه الدقيق: ' + ex + '\nالبطارية: ' + bt + '\nمجدولة: ' + r[2].count + '\n' + r[2].next;
    });
  }

  /* the menu button "تفعيل الإشعارات" calls window.yawmiPush() */
  function enable() {
    return ensurePermission().then(function (granted) {
      if (!granted) {
        alert('لازم تسمح بالإشعارات: الإعدادات › التطبيقات › الإدارة › الإشعارات');
        return false;
      }
      return ensureChannel()
        .then(function () { return askExactAlarm(); })
        .then(function () { return schedule(); })
        .then(status)
        .then(function (st) { alert('تم تفعيل الإشعارات\n\n' + st); return true; });
    }).catch(function (e) {
      alert('تعذّر تفعيل الإشعارات: ' + ((e && (e.message || e.name)) || e));
      return false;
    });
  }

  window.YawmiNative = {
    setTasks: function () { return schedule(); },
    reschedule: schedule,
    enable: enable,
    status: status,
    battery: askBattery,
    exactAlarm: exactAlarm,
    upcoming: function () { return collect(); }
  };
  window.yawmiPush = enable;

  function addMenuEntry() {
    var menu = document.getElementById('menuP');
    if (!menu || menu.querySelector('[data-yawmi-battery]')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('data-yawmi-battery', '1');
    b.textContent = 'خلي الإدارة يشتغل في الخلفية';
    b.onclick = function () { menu.hidden = true; askBattery(); };
    menu.appendChild(b);
  }

  /* which build is on the phone: asked from the shell, so it always matches the APK */
  /* which build this is: the web build shows its own constant, the app shows the installed package */
  function addVersionLine() {
    var menu = document.getElementById('menuP');
    if (!menu) return;
    var d = menu.querySelector('[data-yawmi-version]');
    if (!d) {
      d = document.createElement('div');
      d.className = 'verline';
      d.setAttribute('data-yawmi-version', '1');
      menu.appendChild(d);
    }
    if (!SHELL || !SHELL.appInfo) return;
    SHELL.appInfo().then(function (r) {
      if (!r || !r.versionName) return;
      d.setAttribute('data-native', '1');
      d.textContent = 'الإصدار ' + r.versionName;
    }).catch(function () {});
  }

  function initMenu() { addMenuEntry(); addVersionLine(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMenu);
  else initMenu();

  /* keep the schedule fresh: on open, on return to the app, and when data changes */
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
  window.addEventListener('pageshow', function () { tick(); });

  /* The first schedule after an install is the one that matters. On a fresh install the app has
     no data yet when the page finishes loading, so a single attempt used to find nothing and the
     appointments stayed unarmed until the app happened to be opened again. This keeps trying
     until the app and its data are there, then watches the appointment list for changes. */
  var firstOk = false, tries = 0, lastSig = '';
  function sig() {
    var A = app(); if (!A) return '';
    var out = [], D = A.days() || {};
    Object.keys(D).forEach(function (k) {
      ((D[k] && D[k].evs) || []).forEach(function (x) {
        if (x && !x.del && x.id && +x.s) out.push(x.id + ':' + x.s);
      });
    });
    return out.sort().join(',');
  }
  function tick() {
    if (!app()) { retry(); return; }
    var s = sig();
    if (!firstOk) { firstOk = true; lastSig = s; schedule(); return; }
    if (s !== lastSig) { lastSig = s; schedule(); }
  }
  function retry() {
    if (tries++ > 15) return;
    setTimeout(tick, Math.min(15000, 1500 * tries));
  }
  window.addEventListener('load', function () { setTimeout(tick, 2500); });
  setInterval(function () { if (!document.hidden) tick(); }, 60000);

  /* لو التطبيق بيخدم نسخة متخزنة جواه (localhost) الـservice worker مالوش لازمة وبيخلي
     نسخ قديمة تفضل. أما لو الصفحة بتيجي من النت، الـservice worker هو اللي بيخلي التطبيق
     يفتح من غير نت بعد أول فتحة — فمانمسحوش. */
  try {
    var servedLocally = (location.hostname === 'localhost' || location.hostname === '127.0.0.1');
    if (servedLocally && navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations()
        .then(function (rs) { rs.forEach(function (r) { r.unregister(); }); })
        .catch(function () {});
    }
  } catch (e) {}

  /* ---- مذاكرة: opens Study as its own Android task ---------------------- */

  /* الصفحة بتدوّر على window.YawmiShell.openStudy (Capacitor بيحط البلجنز في
     Capacitor.Plugins.YawmiShell، فالمتغير ده مش موجود لوحده). الأبك بيفتح مذاكرة في تاسك
     أندرويد لوحده فتبان كارت في الريكوتس؛ لو النداء فشل بنرجع للطريقة القديمة. */
  if (SHELL && SHELL.openStudy) {
    var STUDY_URL = 'https://appassets.androidplatform.net/assets/study/index.html';
    window.YawmiShell = window.YawmiShell || {};
    window.YawmiShell.openStudy = function (o) {
      var u = (o && o.url) || STUDY_URL;
      return SHELL.openStudy({ url: u })
        .then(function () { return true; })
        .catch(function (e) { try { console.log('[yawmi-native] openStudy failed', e); } catch (x) {} return false; });
    };
  }

  /* first launch: ask once so reminders work without hunting the menu */
  setTimeout(function () {
    var asked = '0';
    try { asked = localStorage.getItem(K_ASKED) || '0'; } catch (e) {}
    if (asked === '1') { schedule(); return; }
    ensurePermission().then(function (granted) {
      if (!granted) return;
      try { localStorage.setItem(K_ASKED, '1'); } catch (e) {}
      return askExactAlarm().then(schedule);
    });
  }, 1800);
})();
