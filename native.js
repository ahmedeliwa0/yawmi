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
  var SHELL = P.YawmiShell;
  var SEC = P.YawmiSecure;      // Android Keystore backed password store
  var TRK = P.YawmiTrack;       // foreground-service trip tracking
  var CAL = P.YawmiCalendar;    // the phone's own calendar (CalendarContract)
  var NOTIFY = P.YawmiNotify;   // appointment alarms: the permission, and which one was tapped
  var FEED = P.YawmiFeed;       // reads a calendar link for the import page (no CORS in an app)
  var SPEECH = P.YawmiSpeech;   // the phone's own speech recogniser, for the command bar
  var CHANNEL = 'yawmi-reminders';
  var APPT_CHANNEL = 'yawmi-appointments';
  var HORIZON = 30;                 // days of prayer + wird reminders kept scheduled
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
      reset: function () { return TRK.reset().catch(function () {}); },
      status: function () { return TRK.status().then(function (r) { return r || {}; }).catch(function () { return {}; }); },
      askBackground: function () { return TRK.askBackground().then(function (r) { return r || {}; }).catch(function () { return {}; }); },
      openLocationSettings: function () { try { TRK.openLocationSettings(); } catch (e) { } },
      openSettings: function () { try { TRK.openSettings(); } catch (e) { } }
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

  /* ---- the calendar import reads its link here, not in the page ----------------- */

  if (FEED) {
    window.YawmiFeed = {
      fetch: function (u) {
        return FEED.fetch({ url: String(u || '') })
          .then(function (r) { return (r && r.body) || ''; })
          .catch(function (e) { throw new Error((e && (e.message || e)) || 'تعذّر قراءة الرابط'); });
      }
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

    /* كل موعد اتحفظ في يومي: تنبيه واحد في ميعاده بالظبط. موجود هنا مع الصلاة والورد عن قصد،
       لأن run() بيلغي كل المجدول ويجدوله من جديد، فأي تعديل أو حذف أو إعادة تشغيل بيمشي لوحده. */
    var D = A.days() || {}, nowMs = Date.now();
    Object.keys(D).forEach(function (dk) {
      ((D[dk] && D[dk].evs) || []).forEach(function (x) {
        if (!x || x.del || !x.id) return;
        var st = +x.s || 0;
        if (!st || st < nowMs + 5000) return;      // اللي فات مش هينبّه
        var tm = new Date(st), h = tm.getHours(), mi = tm.getMinutes(), h12 = h % 12 || 12;
        add({
          id: 'ev-' + x.id,
          ms: st,
          title: '📅 ' + String(x.t || 'موعد').slice(0, 60),
          body: 'موعدك دلوقتي · ' + h12 + ':' + (mi < 10 ? '0' + mi : mi) + (h < 12 ? ' ص' : ' م'),
          chan: APPT_CHANNEL,
          extra: { ev: String(x.id), k: dk }
        });
      });
    });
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

  function ensureApptChannel() {
    if (!LN) return Promise.resolve();
    return LN.createChannel({
      id: APPT_CHANNEL,
      name: 'مواعيد يومي',
      description: 'تنبيه في ميعاد كل موعد بتعمله في التقويم',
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

  /* ---- home-screen widgets: one snapshot for the four cards ---------------- */

  function w1(x) { var v = +x || 0; return String(Math.round(v * 10) / 10); }
  function wClock(ms) {
    var d = new Date(ms), h = d.getHours(), m = d.getMinutes(), h12 = h % 12;
    if (!h12) h12 = 12;
    return h12 + ':' + (m < 10 ? '0' + m : m) + (h < 12 ? ' ص' : ' م');
  }
  function wDay(ms) {
    var t = new Date(), d = new Date(ms);
    if (d.toDateString() === t.toDateString()) return 'النهاردة';
    t.setDate(t.getDate() + 1);
    if (d.toDateString() === t.toDateString()) return 'بكرة';
    return d.getDate() + '/' + (d.getMonth() + 1);
  }
  /* "18:12" -> "6:12 م", the way the app writes a time */
  function wHM(s) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || ''));
    if (!m) return '';
    var h = +m[1], mi = m[2], h12 = h % 12;
    if (!h12) h12 = 12;
    return h12 + ':' + mi + (h < 12 ? ' ص' : ' م');
  }
  function wRides(n) {
    n = +n || 0;
    if (n === 1) return 'رحلة';
    if (n === 2) return 'رحلتين';
    return n + ' رحلات';
  }

  /* everything the four cards show, as display-ready Arabic strings */
  function snapshot() {
    var A = app();
    if (!A || !A.days || !A.bikeStats || !A.weekStart) return null;
    var D = A.days();
    if (!D) return null;
    var tk = A.todayKey();
    var d = D[tk] || { tasks: [], bike: [] };
    var bs = A.bikeStats(d);
    var i, k;

    var wk = 0, mo = 0, mp = tk.slice(0, 7);
    for (i = 0; i < 7; i++) {
      k = A.addDays(A.weekStart(tk), i);
      wk += A.bikeStats(D[k] || {}).km;
    }
    Object.keys(D).forEach(function (x) {
      if (x.slice(0, 7) === mp) mo += A.bikeStats(D[x] || {}).km;
    });

    /* newest ride with a distance, looking back three weeks */
    var last = null;
    for (i = 0; i < 21 && !last; i++) {
      k = A.addDays(tk, -i);
      var arr = (D[k] && D[k].bike) || [];
      for (var j = arr.length - 1; j >= 0; j--) {
        if (arr[j] && (+arr[j].km || 0) > 0) { last = { r: arr[j], k: k }; break; }
      }
    }
    var ride = {
      today: w1(bs.km) + ' كم',
      sub: bs.n ? (wRides(bs.n) + (bs.m ? ' · ' + Math.round(bs.m) + ' دقيقة' : '')) : 'مفيش ركوب النهاردة',
      week: w1(wk) + ' كم',
      month: w1(mo) + ' كم',
      last: null
    };
    if (last) {
      var r = last.r, mins = +r.m || 0;
      var spd = mins > 0 ? Math.round((+r.km || 0) / (mins / 60) * 10) / 10 : null;
      ride.last = {
        line: w1(r.km) + ' كم' + (mins ? ' · ' + Math.round(mins) + ' دقيقة' : '') +
          (spd != null ? ' · ' + spd + ' كم/س' : ''),
        when: (last.k === tk ? 'النهاردة ' : wDay(new Date(last.k + 'T12:00:00').getTime()) + ' ') + wHM(r.s)
      };
    }

    var all = d.tasks || [];
    var open = all.filter(function (t) { return !t.d && !t.mv; });
    open.sort(function (a, b) {
      var x = a.r || '99:99', y = b.r || '99:99';
      return x < y ? -1 : x > y ? 1 : 0;
    });
    var done = all.filter(function (t) { return t.d; }).length;
    var tasks = {
      big: all.length ? (done + ' من ' + all.length) : 'مفيش مهام',
      sub: 'النهاردة',
      allDone: all.length > 0 && open.length === 0,
      next: open[0] ? { t: open[0].t, w: open[0].r ? 'الساعة ' + wHM(open[0].r) : 'من غير وقت' } : null,
      /* the card already names the next task, so the list starts after it */
      rows: open.slice(1, 3).map(function (t) { return '• ' + t.t + (t.r ? ' · ' + wHM(t.r) : ''); })
    };

    /* the same source the calendar page reads: the phone's calendar (read by the app at
       start-up, two weeks ahead) plus the appointments يومي itself recorded.
       end is carried too, so an appointment that is still running stays on the card. */
    var list = [], nowMs = Date.now(), seen = {};
    var C = A.cal ? A.cal() : null;
    var ph = (C && (C.wEv || C.ev)) || [];
    ph.forEach(function (e) { if (e && e.eventId) seen[String(e.eventId)] = 1; });
    ph.forEach(function (e) {
      if (!e) return;
      var b, en;
      if (e.allDay && e.d0) {
        b = new Date(e.d0 + 'T00:00:00').getTime();
        en = new Date((e.d1 || e.d0) + 'T00:00:00').getTime() + 86400000;
      } else if (+e.begin) {
        b = +e.begin; en = +e.end || b + 1800000;
      } else return;
      if (!(en > nowMs)) return;
      list.push({ t: e.title || 'موعد', at: b, end: en, when: e.allDay ? 'طوال اليوم' : wClock(b), day: wDay(b) });
    });
    for (i = 0; i < 15; i++) {
      var ek = A.addDays(tk, i), recs = (D[ek] && D[ek].evs) || [];
      recs.forEach(function (x) {
        if (!x || x.del) return;
        if (x.pid && seen[String(x.pid)]) return;   /* the phone event is already in the list */
        var b2 = +x.s, e2 = +x.e || b2 + 1800000;
        if (!b2 || !(e2 > nowMs)) return;
        list.push({ t: x.t || 'موعد', at: b2, end: e2, when: wClock(b2), day: wDay(b2) });
      });
    }
    list.sort(function (a, b) { return a.at - b.at; });
    list = list.slice(0, 8);

    var keys = [];
    for (i = 0; i < 7; i++) keys.push(A.addDays(A.weekStart(tk), i));
    var W = A.agg ? A.agg(keys) : null;
    var pct = (W && W.avg != null) ? Math.round(W.avg) : null;
    var elapsed = 0, pray = 0;
    keys.forEach(function (x) {
      if (x <= tk) elapsed++;
      pray += A.prayN ? A.prayN(D[x] || {}) : 0;
    });
    var week = {
      pct: pct || 0,
      big: pct == null ? 'لسه' : pct + '%',
      sub: (W && W.tracked) ? (W.tracked + ' من ' + elapsed + ' أيام') : 'لسه مفيش أيام متسجلة',
      t1: W ? (W.done + ' من ' + W.total + ' مهمة') : '',
      t2: 'ركوب ' + w1(W ? W.bikeKm : 0) + ' كم',
      t3: 'صلاة ' + pray + ' من ' + (elapsed * 5)
    };

    return { v: 1, ride: ride, tasks: tasks, cal: { list: list, state: (C && C.wState) || 'wait' }, week: week };
  }

  var wPushed = 0;
  /* Called from render(), so every change in the app reaches the cards; the throttle keeps it
     to one push every few seconds instead of one per repaint. */
  window.yawmiWidgetPush = function (force) {
    if (!WIDGET || !WIDGET.setSnapshot) return false;
    var now = Date.now();
    if (!force && now - wPushed < 5000) return false;
    var s;
    try { s = snapshot(); } catch (e) { return false; }
    if (!s) return false;
    wPushed = now;
    WIDGET.setSnapshot({ snap: JSON.stringify(s) }).catch(function () {});
    return true;
  };

  /* A card was tapped: "go:<page>" walks to the page that card belongs to, and
     "startride" runs the app's own start, so the ride is the same ride. */
  window.yawmiWidgetDo = function (a) {
    var A = app();
    if (!A) return false;
    if (a === 'startride') {
      var st = A.st ? A.st() : null;
      if (st && st.rideStart) { if (A.wgo) A.wgo('fun'); return true; }
      if (!A.startRide) return false;
      if (A.wgo) A.wgo('fun');
      A.startRide();
      window.yawmiWidgetPush(true);
      return true;
    }
    var m = /^go:(tasks|pray|cal|fun|week)$/.exec(String(a || ''));
    if (m) return !!(A.wgo && A.wgo(m[1]));
    return true;
  };

  function run() {
    var items = collect();
    if (!items) { log('app not ready yet'); return Promise.resolve(); }
    return ensurePermission().then(function (granted) {
      return ensureChannel().then(ensureApptChannel).then(function () {
        return LN.getPending();
      }).then(function (p) {
        var pending = (p && p.notifications) || [];
        if (!pending.length) return;
        return LN.cancel({ notifications: pending.map(function (n) { return { id: n.id }; }) });
      }).then(function () {
        var now = Date.now() + 10000, notifs = [], keep = [];
        items.forEach(function (it) {
          var ms;
          if (it.ms) {
            ms = +it.ms;
          } else {
            var when = at(it.date, it.time);
            if (!when) return;
            ms = when.getTime();
            if (!it.date && ms < now) ms += 86400000;   // goal/habit reminder with no date: next occurrence
          }
          if (ms < now) return;
          keep.push(it.id);
          var n = {
            id: nid(it.id),
            title: it.title || 'يومي',
            body: it.body || '',
            channelId: it.chan || CHANNEL,
            smallIcon: 'ic_stat_yawmi',
            autoCancel: true,
            /* allowWhileIdle is what makes the plugin use setExactAndAllowWhileIdle: the alert
               arrives with the screen off and the app closed, and exactly at its time when
               Android lets the app use exact alarms */
            schedule: { at: new Date(ms), allowWhileIdle: true }
          };
          if (it.extra) n.extra = it.extra;   // the tap needs to know which appointment it is
          notifs.push(n);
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

  /* Honor's battery manager will freeze the app if it is left on the optimized list */
  function batteryState() {
    if (!SHELL || !SHELL.batteryStatus) return Promise.resolve('unknown');
    return SHELL.batteryStatus()
      .then(function (r) { return (r && r.exempt) ? 'exempt' : 'not'; })
      .catch(function () { return 'unknown'; });
  }
  function askBattery() {
    return batteryState().then(function (st) {
      if (st === 'exempt') { alert('تمام، يومي مسموح له يشتغل في الخلفية.'); return st; }
      if (!SHELL || !SHELL.openBatterySettings) {
        alert('افتح الإعدادات › التطبيقات › يومي › البطارية واختار "بدون قيود".');
        return st;
      }
      return SHELL.openBatterySettings()
        .then(function () { return 'asked'; })
        .catch(function () {
          alert('افتح الإعدادات › التطبيقات › يومي › البطارية واختار "بدون قيود".');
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
        alert('لازم تسمح بالإشعارات: الإعدادات › التطبيقات › يومي › الإشعارات');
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

  /* ---- a tap on an appointment's notification opens that appointment ---------- */

  function openEv(ex) {
    var A = app();
    if (!ex || !ex.ev || !A || !A.openEv) return false;
    try { return !!A.openEv(String(ex.ev)); } catch (e) { return false }
  }
  /* the app was alive: the notifications plugin reports the tap and carries the extra along */
  if (LN && LN.addListener) {
    try {
      LN.addListener('localNotificationActionPerformed', function (r) {
        var n = r && r.notification;
        if (n && n.extra && openEv(n.extra) && NOTIFY && NOTIFY.lastTap) {
          try { NOTIFY.lastTap(); } catch (e) {}   // consumed: a later cold start must not reopen it
        }
      });
    } catch (e) {}
  }
  /* the app was closed: the notification started it, and the plugin only reports taps that
     arrive while it is running, so ask the shell which appointment the intent carried. The day
     record may still be loading, which is why it is retried. */
  function coldTap(tries) {
    if (!NOTIFY || !NOTIFY.lastTap) return;
    NOTIFY.lastTap().then(function (r) {
      if (!r || !r.ev) return;
      if (!openEv(r) && tries < 15) setTimeout(function () { coldTap(tries + 1) }, 800);
    }).catch(function () {});
  }

  if (NOTIFY) {
    window.YawmiNotify = {
      ensure: function () { return NOTIFY.ensure().then(function (r) { return r || {}; }).catch(function () { return {}; }); },
      status: function () { return NOTIFY.status().then(function (r) { return r || {}; }).catch(function () { return {}; }); },
      openSettings: function () { try { NOTIFY.openSettings(); } catch (e) {} },
      lastTap: function () { return NOTIFY.lastTap().then(function (r) { return r || {}; }).catch(function () { return {}; }); }
    };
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
    if (!menu) return;
    if (!menu.querySelector('[data-yawmi-battery]')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-yawmi-battery', '1');
      b.textContent = 'خلي يومي يشتغل في الخلفية';
      b.onclick = function () { menu.hidden = true; askBattery(); };
      menu.appendChild(b);
    }
    if (!menu.querySelector('[data-yawmi-appt]')) {
      var a = document.createElement('button');
      a.type = 'button';
      a.setAttribute('data-yawmi-appt', '1');
      a.textContent = 'إشعارات المواعيد';
      a.onclick = function () { menu.hidden = true; apptStatus(); };
      menu.appendChild(a);
    }
  }

  /* what the appointment alerts need, in one line he can read, with the way to fix it */
  function apptStatus() {
    if (!NOTIFY) { alert('إشعارات المواعيد بتشتغل من تطبيق الأندرويد بس.'); return; }
    window.YawmiNotify.ensure().then(function (s) {
      s = s || {};
      if (s.notif !== false && s.exact !== false) {
        alert('تمام: كل موعد في يومي هيجيبلك تنبيه في ميعاده بالظبط، حتى لو التليفون مقفول.');
        return;
      }
      alert('الإشعارات: ' + (s.notif === false ? 'مقفولة' : 'مسموحة') + '\n' +
        'المنبّه الدقيق: ' + (s.exact === false ? 'مقفول' : 'مسموح') + '\n\n' +
        'هفتحلك الإعدادات اللي محتاجة تسماح.');
      window.YawmiNotify.openSettings();
    });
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

  /* voice for the command bar: the phone's recogniser, no key and no cost */
  if (SPEECH) {
    window.YawmiVoice = {
      available: true,
      start: function () {
        return SPEECH.listen().then(function (r) { return (r && r.text) || '' });
      }
    };
  }

  /* keep the schedule fresh: on open, on return to the app, and when data changes */
  document.addEventListener('visibilitychange', function () { if (!document.hidden) schedule(); });
  window.addEventListener('pageshow', function () { schedule(); });
  window.addEventListener('load', function () { setTimeout(schedule, 2500); });
  window.addEventListener('load', function () { setTimeout(function () { coldTap(0) }, 2200); });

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
