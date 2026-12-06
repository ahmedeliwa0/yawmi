/* يومي — native bridge for the Android app (Capacitor).
   This file is also shipped to the live PWA, where it does nothing at all:
   every entry point below exits immediately unless it runs inside the app. */
(function () {
  'use strict';
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;

  var P = C.Plugins || {};
  var LN = P.LocalNotifications;
  var WIDGET = P.YawmiWidget;
  var CHANNEL = 'yawmi-reminders';
  var HORIZON = 30;                 // days of prayer + wird reminders kept scheduled
  var K_IDS = 'yawmi.nid';
  var K_ASKED = 'yawmi.nasked';

  function app() { return window.YawmiApp || null; }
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
     for the app-closed case we extend prayers and wird using the app's own
     ptimes()/hhmm()/remPad() so the prayer math is never reimplemented here. */
  function collect() {
    var A = app();
    if (!A) return null;
    var out = [], seen = {}, today = A.todayKey(), d, k, PT, pd;
    function add(it) {
      if (!it || !it.id || seen[it.id]) return;
      seen[it.id] = 1;
      out.push(it);
    }
    (A.remItems() || []).forEach(add);

    for (d = 0; d < HORIZON; d++) {
      k = A.addDays(today, d);
      PT = A.ptimes(k);
      pd = A.getDay(k);
      A.PR.forEach(function (p) {
        add({
          id: 'p-' + k + '-' + p[0],
          date: k,
          time: A.hhmm(PT[p[0]]),
          title: '🕌 ' + p[1],
          body: 'وقت صلاة ' + p[1] + ' · مطاي'
        });
      });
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
      name: 'تذكيرات يومي',
      description: 'الصلاة والورد والأذكار والمهام',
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
        var now = Date.now() + 10000, notifs = [], keep = [];
        items.forEach(function (it) {
          var when = at(it.date, it.time);
          if (!when) return;
          var ms = when.getTime();
          if (!it.date && ms < now) ms += 86400000;   // goal/habit reminder with no date: next occurrence
          if (ms < now) return;
          keep.push(it.id);
          notifs.push({
            id: nid(it.id),
            title: it.title || 'يومي',
            body: it.body || '',
            channelId: CHANNEL,
            smallIcon: 'ic_stat_yawmi',
            autoCancel: true,
            schedule: { at: new Date(ms), allowWhileIdle: true }
          });
        });
        saveIds(keep);
        log('scheduled ' + notifs.length + '/' + items.length + ' reminders, permission=' + granted);
        if (!notifs.length) return;
        return LN.schedule({ notifications: notifs });
      }).then(function () {
        pushWidget(app());
      });
    });
  }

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

  /* the menu button "تفعيل الإشعارات" calls window.yawmiPush() */
  function enable() {
    return ensurePermission().then(function (granted) {
      if (!granted) {
        alert('لازم تسمح بالإشعارات: الإعدادات › التطبيقات › يومي › الإشعارات');
        return false;
      }
      return ensureChannel()
        .then(function () { return askExactAlarm(); })
        .then(function () { return schedule(); })
        .then(function () { alert('تم تفعيل الإشعارات'); return true; });
    }).catch(function (e) {
      alert('تعذّر تفعيل الإشعارات: ' + ((e && (e.message || e.name)) || e));
      return false;
    });
  }

  window.YawmiNative = {
    setTasks: function () { return schedule(); },
    reschedule: schedule,
    enable: enable,
    exactAlarm: exactAlarm,
    upcoming: function () { return collect(); }
  };
  window.yawmiPush = enable;

  /* keep the schedule fresh: on open, on return to the app, and when data changes */
  document.addEventListener('visibilitychange', function () { if (!document.hidden) schedule(); });
  window.addEventListener('pageshow', function () { schedule(); });
  window.addEventListener('load', function () { setTimeout(schedule, 2500); });

  /* the app is served from the bundle; a service worker would only cache stale copies */
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
      navigator.serviceWorker.getRegistrations()
        .then(function (rs) { rs.forEach(function (r) { r.unregister(); }); })
        .catch(function () {});
    }
  } catch (e) {}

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
