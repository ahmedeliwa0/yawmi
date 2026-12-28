// src/data/store.ts
var LS2 = "yawmi.v1";
var store = {
  days: {},
  goals: { pray: 5, taskRate: 80 },
  st: { u: 0 },
  moms: {}
};
function norm(d) {
  try {
    d = JSON.parse(JSON.stringify(d || {}));
  } catch (e) {
    d = {};
  }
  return {
    u: typeof d.u === "number" ? d.u : 0,
    tasks: Array.isArray(d.tasks) ? d.tasks : [],
    notes: Array.isArray(d.notes) ? d.notes : [],
    bike: Array.isArray(d.bike) ? d.bike : [],
    expenses: Array.isArray(d.expenses) ? d.expenses : [],
    cash: typeof d.cash === "number" && isFinite(d.cash) && d.cash >= 0 ? d.cash : null,
    pray: d.pray && typeof d.pray === "object" && !Array.isArray(d.pray) ? d.pray : {},
    glow: d.glow && typeof d.glow === "object" && !Array.isArray(d.glow) ? d.glow : {},
    ev: Array.isArray(d.ev) ? d.ev : [],
    evs: Array.isArray(d.evs) ? d.evs : [],
    hb: d.hb && typeof d.hb === "object" && !Array.isArray(d.hb) ? d.hb : {},
    cg: d.cg && typeof d.cg === "object" && !Array.isArray(d.cg) ? d.cg : {},
    wd: d.wd && typeof d.wd === "object" && !Array.isArray(d.wd) ? d.wd : {},
    rv: d.rv && typeof d.rv === "object" && !Array.isArray(d.rv) ? d.rv : {}
  };
}
function getDay(k) {
  return store.days[k] || norm();
}
function editDay(k) {
  if (!store.days[k]) store.days[k] = norm();
  return store.days[k];
}
function saveLocal(onFull) {
  try {
    localStorage.setItem(LS2, JSON.stringify({ days: store.days, goals: store.goals, state: store.st }));
  } catch (e) {
    onFull();
  }
  try {
    localStorage.setItem(LS2 + ".m", JSON.stringify(store.moms));
  } catch (e) {
    onFull();
  }
}
function loadLocal(normMom2) {
  try {
    const mm = JSON.parse(localStorage.getItem(LS2 + ".m") || "{}");
    Object.keys(mm).forEach((i) => {
      store.moms[i] = normMom2(mm[i], i);
    });
  } catch (e) {
  }
  try {
    const raw = localStorage.getItem(LS2);
    if (!raw) return;
    const o = JSON.parse(raw);
    if (o.days) Object.keys(o.days).forEach((k) => {
      store.days[k] = norm(o.days[k]);
    });
    if (o.goals) Object.assign(store.goals, o.goals);
    if (o.state) Object.assign(store.st, o.state);
  } catch (e) {
  }
}

// src/data/reminders.ts
var TIME = /^\d{1,2}:\d{2}$/;
function passed(t, now, remMins2) {
  return now.getHours() * 60 + now.getMinutes() - remMins2(t) > 3;
}
function buildReminders(days, goals, now, d) {
  const out = [];
  const today = d.key(now);
  Object.keys(days).forEach((k) => {
    if (k < today) return;
    (days[k].tasks || []).forEach((t) => {
      if (t.r && !t.d && TIME.test(String(t.r))) out.push({ id: t.id, date: k, time: String(t.r), title: "⏰ " + t.t, body: "تذكير مهمة" });
    });
  });
  (goals.g || []).forEach((x) => {
    if (x.r && !d.glowC(x) && TIME.test(String(x.r))) out.push({ id: "g" + x.id, time: x.r, title: "✨ " + x.t, body: "هدف Glow up" });
  });
  (goals.habs || []).forEach((x) => {
    const e = d.habEnd(x);
    if (x.r && TIME.test(String(x.r)) && !(e && today > e)) out.push({ id: "h" + x.id, time: x.r, title: (x.q ? "🚫 " : "🔁 ") + x.t, body: x.q ? "تذكير: كمّل امتناعك" : "تذكير عادة" });
  });
  const c = goals.camp;
  if (c && c.r && c.s && c.d && TIME.test(String(c.r))) {
    for (let i = 0; i < 30; i++) {
      const k2 = d.addDays(today, i);
      const n = Math.round((d.parse(k2) - d.parse(c.s)) / 864e5) + 1;
      if (n < 1 || n > c.d) continue;
      out.push({ id: "c" + k2, date: k2, time: c.r, title: "🏕️ " + (c.n || "المعسكر"), body: "يوم " + n + " من " + c.d + (c.t ? " · " + c.t : "") });
    }
  }
  const WRt = goals.wr && typeof goals.wr === "object" ? goals.wr : {};
  d.WRD.forEach((w) => {
    const raw = WRt[w[0]];
    if (!raw || !TIME.test(raw)) return;
    const tm = d.remPad(raw);
    for (let wi = 0; wi < 3; wi++) {
      const wk = d.addDays(today, wi);
      const wd = d.getDay(wk);
      if (wd.wd && wd.wd[w[0]]) continue;
      if (wi === 0 && passed(tm, now, d.remMins)) continue;
      out.push({ id: "w-" + w[0] + "-" + wk, date: wk, time: tm, title: "📖 " + w[1], body: "تذكير الورد والأذكار" });
    }
  });
  return out;
}

// src/data/session.ts
var S_LS = "yawmi.session.v1";
function ssnTwo(n) {
  return (n < 10 ? "0" : "") + n;
}
function ssnClock(ms) {
  var t = Math.max(0, Math.floor((ms || 0) / 1e3));
  var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  return h ? h + ":" + ssnTwo(m) + ":" + ssnTwo(s) : ssnTwo(m) + ":" + ssnTwo(s);
}
function ssnDur(ms) {
  var t = Math.max(0, Math.round((ms || 0) / 6e4));
  if (t < 1) return "أقل من دقيقة";
  var h = Math.floor(t / 60), m = t % 60;
  if (!h) return m + " دقيقة";
  return h + " ساعة" + (m ? " و" + m + " دقيقة" : "");
}
function ssnNorm(raw) {
  var o = raw && typeof raw === "object" ? raw : {};
  var start = +o.start || 0;
  var laps = [];
  if (Array.isArray(o.laps)) {
    laps = o.laps.map(function(x) {
      return +x || 0;
    }).filter(function(x) {
      return x > 0;
    });
  }
  return {
    on: !!o.on && start > 0,
    name: String(o.name == null ? "" : o.name).slice(0, 80),
    start,
    acc: +o.acc || 0,
    segStart: +o.segStart || 0,
    paused: !!o.paused,
    laps,
    alarmAt: +o.alarmAt || 0,
    alarmName: String(o.alarmName == null ? "" : o.alarmName).slice(0, 80)
  };
}
function ssnElapsed(r, now) {
  if (!r || !r.on || !r.start) return 0;
  return Math.max(0, (+r.acc || 0) + (r.segStart ? now - r.segStart : 0));
}
function ssnHand(ms) {
  return (ms % 6e4) / 6e4 * 360;
}
var SSN_TICKS = null;
function ssnTicks() {
  if (SSN_TICKS) return SSN_TICKS;
  var s = "";
  for (var i = 0; i < 60; i++) {
    var maj = i % 5 === 0;
    var ang = i / 60 * Math.PI * 2 - Math.PI / 2;
    var r1 = maj ? 104 : 110, r2 = 116;
    var x1 = 120 + Math.cos(ang) * r1, y1 = 120 + Math.sin(ang) * r1;
    var x2 = 120 + Math.cos(ang) * r2, y2 = 120 + Math.sin(ang) * r2;
    s += '<line class="ssn-tk' + (maj ? " maj" : "") + '" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) +
      '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
  }
  SSN_TICKS = s;
  return s;
}
function ssnTask(name, start, end, id) {
  return { id, t: name, k: "other", d: true, c: start, a: start, z: end };
}

// src/core/dates.ts
var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
var WD = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
var WDS = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
function p2(n) {
  return n < 10 ? "0" + n : "" + n;
}
function key(d) {
  return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
}
function parse(k) {
  var a = k.split("-");
  return new Date(+a[0], +a[1] - 1, +a[2], 12);
}
function addDays(k, n) {
  var d = parse(k);
  d.setDate(d.getDate() + n);
  return key(d);
}
function wIdx(k) {
  return (parse(k).getDay() + 1) % 7;
}
function weekStart(k) {
  return addDays(k, -wIdx(k));
}
function daysIn(y, m) {
  return new Date(y, m + 1, 0).getDate();
}
function dayNum(k) {
  return +k.slice(8);
}
function monthOf(k) {
  return +k.slice(5, 7) - 1;
}
function todayKey() {
  return key(/* @__PURE__ */ new Date());
}
function longDate(k) {
  var d = parse(k);
  return WD[wIdx(k)] + " " + d.getDate() + " " + MONTHS[d.getMonth()];
}
function rangeLabel(a, b) {
  var da = parse(a), db = parse(b);
  if (da.getMonth() === db.getMonth()) return da.getDate() + " – " + db.getDate() + " " + MONTHS[db.getMonth()];
  return da.getDate() + " " + MONTHS[da.getMonth()] + " – " + db.getDate() + " " + MONTHS[db.getMonth()];
}
function monthWeeks(y, m) {
  var first = y + "-" + p2(m + 1) + "-01", last = y + "-" + p2(m + 1) + "-" + p2(daysIn(y, m));
  var s = weekStart(first), out = [];
  while (s <= last) {
    out.push(s);
    s = addDays(s, 7);
  }
  return out;
}

// src/core/time.ts
function hhmm(h, fxm) {
  var v = fxm(h + 0.5 / 60, 24), H = Math.floor(v);
  return p2(H) + ":" + p2(Math.floor((v - H) * 60));
}
function remPad(t) {
  var a = String(t).split(":");
  return p2(+a[0]) + ":" + p2(+a[1]);
}
function remMins(t) {
  var a = String(t).split(":");
  return +a[0] * 60 + +a[1];
}
function remPassed(t) {
  var n = /* @__PURE__ */ new Date();
  return n.getHours() * 60 + n.getMinutes() - remMins(t) > 3;
}

// src/bar/parse.ts
var CMD_NUMW = {
  "واحد": 1,
  "واحده": 1,
  "اتنين": 2,
  "اثنين": 2,
  "تلاته": 3,
  "ثلاثه": 3,
  "اربع": 4,
  "اربعه": 4,
  "خمسه": 5,
  "سته": 6,
  "سبعه": 7,
  "تمانيه": 8,
  "ثمانيه": 8,
  "تسعه": 9,
  "عشره": 10,
  "حداشر": 11,
  "احدعشر": 11,
  "اتناشر": 12,
  "اثناعشر": 12,
  "تلاتاشر": 13,
  "اربعطاشر": 14,
  "خمستاشر": 15,
  "ستاشر": 16,
  "سبعتاشر": 17,
  "تمنتاشر": 18,
  "تسعتاشر": 19,
  "عشرين": 20,
  "تلاتين": 30,
  "ثلاثين": 30,
  "اربعين": 40,
  "خمسين": 50,
  "ستين": 60,
  "سبعين": 70,
  "تمانين": 80,
  "ثمانين": 80,
  "تسعين": 90,
  "ميه": 100,
  "مايه": 100,
  "مئه": 100,
  "ميتين": 200,
  "تلتميه": 300,
  "ربعميه": 250,
  "خمسميه": 500,
  "ستميه": 600,
  "سبعميه": 700,
  "تمنميه": 800,
  "تسعميه": 900,
  "الف": 1e3,
  "فين": 2e3,
  "الفين": 2e3,
  "تلاتاف": 3e3,
  "تلاتهالاف": 3e3,
  "الاف": 1e3
};
function cmdNumConvert(s) {
  const t = String(s || "").split(" ");
  const out = [];
  let acc = null, last = 0;
  const flush = () => {
    if (acc !== null) {
      out.push(String(acc));
      acc = null;
      last = 0;
    }
  };
  for (let i = 0; i < t.length; i++) {
    const w = t[i], ww = w.replace(/^و/, ""), v = CMD_NUMW[ww];
    if (v == null) {
      flush();
      out.push(w);
      continue;
    }
    if (acc === null) {
      acc = v;
      last = v;
      continue;
    }
    if (v >= 100 && last > 0 && last < 10) {
      acc = acc - last + last * v;
      last = last * v;
    } else {
      acc += v;
      last = v;
    }
  }
  flush();
  return out.join(" ");
}
var CMD_SECS = [
  ["tasks", "المهمات|مهام|المهام|مهامي|مهمات|تاسك|التاسكات|تاسكات|الشغل"],
  ["notes", "الملاحظات|ملاحظات|ملاحظه|نوتس|النوتس"],
  ["spend", "المصاريف|مصاريف|المصروف|مصروفي|الفلوس|الميزانيه|الميزانية|الخزنه|الحساب"],
  ["fun", "الرحلات|رحلات|الرحله|الركوب|العجله|الدراجه|التراك"],
  ["cal", "التقويم|المواعيد|مواعيدي|الكالندر|الكاليندر|الاجنده|الاجندة"],
  ["habits", "العادات|عاداتي|العاده"],
  ["pray", "الصلاه|الصلوات|صلاتي"],
  ["week", "الاسبوع|مراجعه الاسبوع"],
  ["moments", "اللحظات|الممنتس|لحظات"],
  ["goals", "الاهداف|اهدافي|الجولز|الهدف"]
];
var CMD_SECNAME = {
  tasks: "المهمات",
  notes: "الملاحظات",
  spend: "المصاريف",
  fun: "الرحلات",
  cal: "التقويم",
  habits: "العادات",
  pray: "الصلاة",
  week: "مراجعة الأسبوع",
  moments: "اللحظات",
  goals: "الأهداف"
};
var CMD_WDS = [["السبت", 6], ["الاحد", 0], ["الاتنين", 1], ["الاثنين", 1], ["التلاته", 2], ["التلات", 2], ["الثلاثاء", 2], ["الاربعاء", 3], ["الاربع", 3], ["الخميس", 4], ["الجمعه", 5]];
function cmdLoose(w) {
  return w.replace(/ا/g, "[اأإآ]").replace(/ه/g, "[هة]").replace(/ي/g, "[يى]").replace(/و/g, "[وؤ]");
}
function cmdRe(words) {
  return new RegExp("(^|\\s)(?:ال)?[لبك]?(?:" + words.split("|").map(cmdLoose).join("|") + ")(?=\\s|$)", "g");
}
function cmdCat(n) {
  n = String(n || "");
  if (/مواصلات|تاكسي|مشوار|اتوبيس|ميكروباص|بنزين|اوبر|كريم/.test(n)) return "transport";
  if (/شاي|قهوه|نسكافيه|كوفي/.test(n)) return "tea";
  if (/لبان|سجاير|اندومي/.test(n)) return "gum";
  if (/مناديل|كلينكس/.test(n)) return "tissue";
  if (/مياه|ميه|عصير|بيبسي|كولا/.test(n)) return "water";
  return "other";
}
var CMD_NOUNS = "مهمه|تاسك|موعد|ميعاد|اجتماع|محاضره|امتحان|كويز|مقابله|مصروف|مصاريف|فلوس";
var CMD_STOP = "ضيف|ضيفلي|اضف|اضيف|زود|زودلي|حط|حطلي|سجل|سجللي|اعمل|خلي|عايز|عاوز|فكرني|ذكرني|نبهني|افتكرني|انه|إنه|ان|أن|إن|افتح|افتحلي|وديني|وريني|روح|خش|ادخل|اذهب|خدني|صرفت|دفعت|اشتريت|صرف|دفع|امسح|امسحي|شيل|احذف|الغي|كنسل|خلصت|خلص|خلصتها|علم|عملتها|تم|غير|عدل|اجل|مد|قدم|علي|على|في|الساعه|ساعه|ساعات|ساعتين|دقيقه|دقايق|جنيه|ج\\.م|ج|ريال|دولار|بعد|بكره|غدا|النهارده|اليوم|امبارح|الضهر|الظهر|العصر|المغرب|الصبح|صباحا|بالليل|الليل|مساء|بالعشا|العشا|الفجر|نص|وربع|ربع|الا|ونص|كمان|بس|دلوقتي|اخر|اول|اللي|ضفت|حاجه|ده|دي|الجاي|الجيه|الاسبوع|اسبوع|اسبوعين|الشهر|شهر|شهرين|يوم|يومين|ايام|سنه|السنه";
var CMD_STOP_RE = cmdRe(CMD_STOP);
var CMD_NOUN_RE = cmdRe(CMD_NOUNS);
var CMD_WD_RE = cmdRe(CMD_WDS.map((x) => x[0]).join("|"));
var CMD_NUM_RE = cmdRe(Object.keys(CMD_NUMW).join("|"));
function cmdStripRaw(raw, keepNouns) {
  let out = " " + String(raw == null ? "" : raw).replace(/[،,؛;!؟?"«»]/g, " ") + " ";
  if (!keepNouns) out = out.replace(CMD_NOUN_RE, " ");
  out = out.replace(CMD_STOP_RE, " ").replace(CMD_WD_RE, " ").replace(CMD_NUM_RE, " ");
  out = out.replace(/(^|\s)[\d٠-٩۰-۹]{1,6}(?::[\d٠-٩۰-۹]{1,2})?(?=\s|$)/g, " ");
  return out.replace(/\s+/g, " ").trim();
}

// src/bar/hours.ts
var CMDHOUR = {};
try {
  CMDHOUR = JSON.parse(localStorage.getItem("yawmi.hours") || "{}") || {};
} catch (e) {
  CMDHOUR = {};
}
function hours(P) {
  function cmdHourSave() {
    try {
      localStorage.setItem("yawmi.hours", JSON.stringify(CMDHOUR));
    } catch (e) {
    }
  }
  function cmdHourList() {
    var o = [], k;
    for (k in CMDHOUR) if (CMDHOUR[k] === "am" || CMDHOUR[k] === "pm") o.push({ h: +k, per: CMDHOUR[k] });
    o.sort(function(a, b) {
      return a.h - b.h;
    });
    return o;
  }
  function cmdHourDel(h) {
    delete CMDHOUR[String(h)];
    cmdHourSave();
  }
  function cmdHourClear() {
    CMDHOUR = {};
    cmdHourSave();
  }
  function cmdHourName(h) {
    var n = Math.abs(+h) % 12;
    if (n === 0) n = 12;
    return String(n).replace(/[0-9]/g, function(d) {
      return "٠١٢٣٤٥٦٧٨٩".charAt(+d);
    });
  }
  function cmdPerWord(per) {
    return per === "am" ? "الصبح" : "بالليل";
  }
  function cmdHourLearn(h, per) {
    if (per !== "am" && per !== "pm") return false;
    var hh = Math.abs(+h) % 12;
    if (hh === 0) hh = 12;
    if (hh === 12) return false;
    if (CMDHOUR[String(hh)] === per) return false;
    var first = CMDHOUR[String(hh)] === void 0;
    CMDHOUR[String(hh)] = per;
    cmdHourSave();
    return first ? "new" : "changed";
  }
  function cmdHourFix(tm, k, noRoll) {
    if (!tm || !tm.amb) return { tm, k };
    var now = Date.now(), hh = tm.h % 12, mi = tm.mi || 0;
    if (hh === 0) hh = 12;
    function at(h, key2) {
      return (/* @__PURE__ */ new Date(key2 + "T00:00:00")).getTime() + (h * 60 + mi) * 6e4;
    }
    var per = CMDHOUR[String(hh)];
    if (per === "am" || per === "pm") {
      var hp = per === "am" ? hh === 12 ? 0 : hh : hh === 12 ? 12 : hh + 12;
      if (at(hp, k) < now - 6e4 && !noRoll) k = P.addDays(k, 1);
      return { tm: { h: hp, mi }, k };
    }
    var a = hh === 12 ? 0 : hh, b = hh === 12 ? 12 : hh + 12;
    var keys = noRoll ? [k] : [k, P.addDays(k, 1)], best = null, i, j, hh2, t;
    for (i = 0; i < keys.length; i++) {
      for (j = 0; j < 2; j++) {
        hh2 = j ? b : a;
        t = at(hh2, keys[i]);
        if (t > now + 6e4 && (best === null || t < best.t)) best = { t, h: hh2, k: keys[i] };
      }
    }
    if (!best) return { tm: { h: a, mi }, k };
    return { tm: { h: best.h, mi }, k: best.k };
  }
  function cmdNoteOnce(act) {
    if (act && act.kind === "once") {
      var h = String(act.h), i;
      if (act.prev === "am" || act.prev === "pm") CMDHOUR[h] = act.prev;
      else delete CMDHOUR[h];
      cmdHourSave();
      for (i = 0; i < P.CMDLOG.length; i++) {
        if (P.CMDLOG[i].act && P.CMDLOG[i].act.kind === "once" && String(P.CMDLOG[i].act.h) === h) P.CMDLOG[i].act = null;
      }
      P.cmdSaveLog();
    }
    return "تمام، مش هحفظها — الجملة دي بس كانت كده.";
  }
  return { cmdHourSave, cmdHourList, cmdHourDel, cmdHourClear, cmdHourName, cmdPerWord, cmdHourLearn, cmdHourFix, cmdNoteOnce };
}

// src/bar/find.ts
function find(P) {
  function cmdFind(kind, q, dayHint) {
    var out = [], toks = String(q || "").split(" ").filter(Boolean), ks = dayHint ? [dayHint] : P.cmdDays(), i, j;
    for (i = 0; i < ks.length; i++) {
      var d = P.getDay(ks[i]) || {};
      var arr = kind === "task" ? d.tasks || [] : kind === "event" ? d.evs || [] : d.expenses || [];
      for (j = 0; j < arr.length; j++) {
        var it = arr[j];
        if (!it || !it.id) continue;
        if (kind === "event" && it.del) continue;
        var txt = P.cmdNorm(kind === "expense" ? (it.n || "") + " " + (it.c || "") : it.t || "");
        var hit = true, x, y;
        for (x = 0; x < toks.length && hit; x++) {
          var vars = [toks[x], toks[x].replace(/^ال/, ""), toks[x].replace(/^[لبك]/, "")], found = false;
          for (y = 0; y < vars.length; y++) if (vars[y] && txt.indexOf(vars[y]) >= 0) {
            found = true;
            break;
          }
          if (!found) hit = false;
        }
        if (!hit && kind === "expense" && toks.length === 1 && /^\d+$/.test(toks[0])) hit = +it.a === +toks[0];
        if (hit) out.push({ k: ks[i], it, kind });
      }
    }
    return out;
  }
  function cmdPick(list) {
    if (!list.length) return null;
    var t = P.todayKey(), best = list[0], bi = 1e9, i;
    for (i = 0; i < list.length; i++) {
      var diff = Math.abs((/* @__PURE__ */ new Date(list[i].k + "T00:00:00")).getTime() - (/* @__PURE__ */ new Date(t + "T00:00:00")).getTime());
      if (diff < bi) {
        bi = diff;
        best = list[i];
      }
    }
    return best;
  }
  function cmdDays() {
    var out = [], t = P.todayKey(), i, k;
    if (typeof P.days === "undefined" || !P.days) return [t];
    for (i = -1; i <= 62; i++) {
      k = P.addDays(t, i);
      if (P.days[k]) out.push(k);
    }
    if (!out.length) out.push(t);
    return out;
  }
  function cmdDayPhrase(k) {
    var w = P.cmdDayWord(k);
    return (w ? w + " " : "") + P.cmdDateTxt(k);
  }
  function cmdNoun(kind) {
    return kind === "task" ? "مهام" : kind === "expense" ? "مصاريف" : "مواعيد";
  }
  return { cmdFind, cmdPick, cmdDays, cmdDayPhrase, cmdNoun };
}

// src/bar/planwords.ts
function planWords(P) {
  function cmdItemWords(kind, x, k) {
    var t = "";
    if (kind === "event" && x.s) t = P.cmdClockWords(P.cmdTimeFromMs(x.s));
    else if (kind === "task" && x.r) t = P.cmdClockWords(P.cmdTimeFromR(x.r));
    else if (kind === "expense") t = P.cmdDigits(x.a) + " جنيه";
    var nm = x.t || x.n || "";
    return t ? t + " «" + nm + "»" : "«" + nm + "»";
  }
  function cmdHourHit(kind, tm, k) {
    var out = [], hs = tm.amb ? [tm.h, (tm.h + 12) % 24] : [tm.h], mi = tm.mi || 0, i, arr;
    if (kind === "event") {
      arr = (P.getDay(k).evs || []).filter(function(x) {
        return !x.del;
      });
      for (i = 0; i < arr.length; i++) {
        var d = new Date(arr[i].s);
        if (hs.indexOf(d.getHours()) >= 0 && d.getMinutes() === mi) out.push({ k, it: arr[i], kind: "event" });
      }
    } else if (kind === "task") {
      arr = P.getDay(k).tasks || [];
      for (i = 0; i < arr.length; i++) {
        var r = P.cmdTimeFromR(arr[i].r);
        if (r && hs.indexOf(r.h) >= 0 && (r.mi || 0) === mi) out.push({ k, it: arr[i], kind: "task" });
      }
    }
    return out;
  }
  function cmdPlanWords(p) {
    if (!p || typeof p !== "object") return "";
    if (p.intent === "task") return "«" + (p.title || "") + "»" + (p.time ? " · " + P.cmdClockTxt(p.time) : "");
    if (p.intent === "event") return "موعد «" + (p.title || "") + "»" + (p.time ? " · " + P.cmdClockTxt(p.time) : "");
    if (p.intent === "spend") return "مصروف " + P.cmdDigits(p.amount) + " جنيه" + (p.note ? " · " + p.note : "");
    if (p.intent === "del") return "إلغاء «" + (p.name || "") + "»";
    if (p.intent === "delall") return "إلغاء " + P.cmdDigits((p.ids || []).length) + " " + P.cmdNoun(p.kind);
    if (p.intent === "move") return "تغيير «" + (p.name || "") + "»" + (p.time ? " لـ " + P.cmdClockTxt(p.time) : "");
    if (p.intent === "done") return "تعليم «" + (p.name || "") + "» خلصت";
    if (p.intent === "open") return "فتح " + (P.CMD_SECNAME[p.sec] || "قسم");
    if (p.intent === "batch") return P.cmdDigits((p.plans || []).length) + " خطوات";
    return "";
  }
  function cmdDoneWords(p) {
    if (!p || typeof p !== "object") return "";
    if (p.intent === "task") return "ضفت «" + (p.title || "") + "»" + (p.time ? " · " + P.cmdClockTxt(p.time) : "");
    if (p.intent === "event") return "حجزت «" + (p.title || "") + "»" + (p.time ? " · " + P.cmdClockTxt(p.time) : "");
    if (p.intent === "spend") return "سجلت مصروف " + P.cmdDigits(p.amount) + " جنيه" + (p.note ? " · " + p.note : "");
    if (p.intent === "del") return "لغيت «" + (p.name || "") + "»";
    if (p.intent === "delall") return "لغيت " + P.cmdDigits((p.ids || []).length) + " " + P.cmdNoun(p.kind);
    if (p.intent === "move") return "غيّرت «" + (p.name || "") + "»" + (p.time ? " لـ " + P.cmdClockTxt(p.time) : "");
    if (p.intent === "done") return "علّمت «" + (p.name || "") + "» خلصت";
    if (p.intent === "open") return "فتحت " + (P.CMD_SECNAME[p.sec] || "قسم");
    if (p.intent === "gear") return "فتحت الإعدادات";
    return "";
  }
  function cmdSharedDay(plans2) {
    var seen = {}, list = [], i, k;
    for (i = 0; i < plans2.length; i++) {
      k = plans2[i] && plans2[i].k;
      if (k && !seen[k]) {
        seen[k] = 1;
        list.push(k);
      }
    }
    return list.length === 1 ? " — " + P.cmdDayPhrase(list[0]) : "";
  }
  function cmdMultiAsk(plans2) {
    var lines = [], clean = [], i, w;
    for (i = 0; i < plans2.length; i++) {
      var pl0 = plans2[i];
      if (pl0 && pl0.intent === "ask" && pl0.kind === "delall" && pl0.partial) pl0 = pl0.partial;
      if (pl0 && pl0.intent !== "ask") clean.push(pl0);
    }
    plans2 = clean;
    for (i = 0; i < plans2.length; i++) {
      w = cmdPlanWords(plans2[i]);
      if (w) lines.push(P.cmdDigits(i + 1) + ") " + w);
    }
    var head = (plans2.length === 1 ? "هعمل حاجة واحدة" : "هعمل " + P.cmdDigits(plans2.length) + " حاجة") + cmdSharedDay(plans2) + ":";
    return {
      intent: "ask",
      kind: "batch",
      partial: { intent: "batch", plans: plans2 },
      head,
      lines,
      q: head + "\n" + lines.join("\n") + "\nأنفذ؟"
    };
  }
  return { cmdItemWords, cmdHourHit, cmdPlanWords, cmdDoneWords, cmdSharedDay, cmdMultiAsk };
}

// src/bar/when.ts
var MONTH = MONTHS;
var WDAY = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
function cmdDigits(x) {
  return String(x).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩".charAt(+d));
}
function cmdClockTxt(t) {
  return t ? (t.h % 12 || 12) + ":" + (t.mi < 10 ? "0" + t.mi : t.mi) + " " + (t.h >= 12 ? "م" : "ص") : "";
}
function cmdDateTxt(k) {
  const d = /* @__PURE__ */ new Date(k + "T00:00:00");
  return cmdDigits(d.getDate()) + " " + MONTH[d.getMonth()];
}
function cmdDayWord(k, today) {
  if (k === today) return "النهارده";
  const diff = Math.round(((/* @__PURE__ */ new Date(k + "T00:00:00")).getTime() - (/* @__PURE__ */ new Date(today + "T00:00:00")).getTime()) / 864e5);
  if (diff === 1) return "بكره";
  if (diff === 2) return "بعد بكره";
  const d = /* @__PURE__ */ new Date(k + "T00:00:00");
  if (diff > 2 && diff < 7) return "يوم " + WDAY[d.getDay()];
  return "";
}
function cmdClockWords(t) {
  if (!t) return "";
  const h = +t.h, mi = +t.mi || 0;
  if (h === 0) return "الساعة نص الليل";
  if (h === 12) return "الساعة ١٢ الضهر";
  const per = h >= 12 ? "بالليل" : "الصبح", hh = h % 12;
  return "الساعة " + cmdDigits(hh) + (mi ? ":" + cmdDigits(mi < 10 ? "0" + mi : mi) : "") + " " + per;
}
function cmdTimeFromR(r) {
  if (!r) return null;
  const q = String(r).split(":");
  return { h: +q[0], mi: +q[1] };
}
function cmdTimeFromMs(ms) {
  const d = new Date(ms);
  return { h: d.getHours(), mi: d.getMinutes() };
}
function cmdWhenTxt(p, today) {
  const dw = cmdDayWord(p.k, today);
  let out = (dw ? dw + " " : "") + cmdDateTxt(p.k);
  if (p.time) out += " " + cmdClockWords(p.time);
  return out;
}

// src/bar/exec.ts
function runPlan(p, D) {
  if (p.intent === "ask") {
    if (p.kind === "delall" && p.partial) D.pend = { kind: "delall", partial: p.partial, q: p.q };
    if (p.kind === "batch" && p.partial) D.pend = { kind: "batch", partial: p.partial, q: p.q };
    return { say: p.q };
  }
  if (p.intent === "batch") {
    var bplans = (p.plans || []).slice(), bres = D.cmdDo({ intent: "multi", plans: bplans });
    var outl = [], bi, bw;
    for (bi = 0; bi < bplans.length; bi++) {
      bw = D.cmdDoneWords(bplans[bi]);
      if (bw) outl.push(D.cmdDigits(outl.length + 1) + ") " + bw);
    }
    var bhead = "نفذت " + D.cmdDigits(outl.length) + " حاجة" + D.cmdSharedDay(bplans) + ":";
    return {
      say: bhead + "\n" + outl.join("\n"),
      head: bhead,
      list: outl,
      undo: bres.undo
    };
  }
  if (p.intent === "open") {
    var go = D.CMDNAV[p.sec];
    if (!go) return { say: "القسم ده مش موجود." };
    go();
    return { say: "فتحت " + (D.CMD_SECNAME[p.sec] || "القسم"), close: true };
  }
  if (p.intent === "task") {
    var d = D.editDay(p.k), rec = { id: D.uid(), t: p.title, k: "other", d: false, c: Date.now(), r: p.time ? D.p2(p.time.h) + ":" + D.p2(p.time.mi) : null };
    d.tasks.push(rec);
    D.commit(p.k);
    D.last = { op: "add", kind: "task", k: p.k, id: rec.id, name: rec.t, time: p.time || null };
    var whenT = D.cmdWhenTxt(p);
    var un1 = function() {
      var dd = D.editDay(p.k);
      dd.tasks = dd.tasks.filter(function(x) {
        return x.id !== rec.id;
      });
      D.commit(p.k);
      D.render();
    };
    un1.say = "شلت مهمة «" + p.title + "» من " + whenT + ".";
    return {
      say: "ضفت مهمة «" + p.title + "» " + whenT + (p.time ? "، وهنبهك في ميعادها." : "."),
      undo: un1
    };
  }
  if (p.intent === "event") {
    var ms = (/* @__PURE__ */ new Date(p.k + "T00:00:00")).getTime() + (p.time.h * 60 + p.time.mi) * 6e4;
    var id = D.uid();
    D.evSave(p.k, { id, t: p.title, s: ms, e: ms + 30 * 6e4, cal: "", pid: "", loc: "", w: "app" });
    D.last = { op: "add", kind: "event", k: p.k, id, name: p.title, time: p.time || null };
    var whenE = D.cmdWhenTxt(p);
    var un2 = function() {
      D.evDrop(p.k, id);
      D.render();
    };
    un2.say = "شلت موعد «" + p.title + "» من " + whenE + ".";
    return {
      say: "حجزتلك موعد «" + p.title + "» " + whenE + "، وهينبهك في ميعاده.",
      undo: un2
    };
  }
  if (p.intent === "brief") {
    var kb = p.k || D.todayKey(), rows2 = [], i5;
    var evsB = (D.getDay(kb).evs || []).filter(function(x) {
      return !x.del;
    }).sort(function(a, b) {
      return (a.s || 0) - (b.s || 0);
    });
    var tksB = (D.getDay(kb).tasks || []).filter(function(x) {
      return !x.d;
    });
    if (p.kind === "expense") {
      var exB = D.getDay(kb).expenses || [], totalB = exB.reduce(function(sum, x) {
        return sum + (+x.a || 0);
      }, 0);
      return { say: exB.length ? "مصاريفك " + D.cmdDayPhrase(kb) + ": " + D.num(D.r2(totalB)) + " جنيه (" + D.cmdDigits(exB.length) + ")." : "مفيش مصاريف " + D.cmdDayPhrase(kb) + "." };
    }
    if (p.kind === "task") evsB = [];
    if (p.kind === "event") tksB = [];
    for (i5 = 0; i5 < evsB.length; i5++) rows2.push("موعد " + D.cmdClockWords(D.cmdTimeFromMs(evsB[i5].s)) + " «" + (evsB[i5].t || "") + "»");
    for (i5 = 0; i5 < tksB.length; i5++) rows2.push("مهمة «" + (tksB[i5].t || "") + "»" + (tksB[i5].r ? " الساعة " + D.cmdClockWords(D.cmdTimeFromR(tksB[i5].r)) : ""));
    if (!rows2.length) return { say: "مفيش حاجة " + D.cmdDayPhrase(kb) + " — يومك فاضي." };
    return { say: D.cmdDayPhrase(kb) + " عندك " + D.cmdDigits(rows2.length) + ": " + rows2.join(" · ") + "." };
  }
  if (p.intent === "gear") return { say: "الإعدادات من الصفحة الرئيسية." };
  if (p.intent === "spend") {
    var dd2 = D.editDay(p.k), n = /* @__PURE__ */ new Date();
    if (!dd2.expenses) dd2.expenses = [];
    var er = { id: D.uid(), c: p.cat, a: D.r2(p.amount), n: p.cat === "other" ? p.note || "" : "", at: D.p2(n.getHours()) + ":" + D.p2(n.getMinutes()) };
    dd2.expenses.push(er);
    D.commit(p.k);
    D.last = { op: "add", kind: "expense", k: p.k, id: er.id, name: p.note || String(p.amount), time: null };
    return {
      say: "سجلت " + D.num(p.amount) + " جنيه" + (p.note ? " على «" + p.note + "»" : "") + " " + (p.dayLabel || "النهارده") + ".",
      undo: function() {
        var d3 = D.editDay(p.k);
        d3.expenses = d3.expenses.filter(function(x) {
          return x.id !== er.id;
        });
        D.commit(p.k);
        D.render();
      }
    };
  }
  if (p.intent === "del") {
    var kd = p.k, id2 = p.id, kindD = p.kind, nm = p.name, oldRec = null;
    if (kindD === "task") {
      var dl = D.editDay(kd);
      oldRec = (dl.tasks || []).filter(function(x) {
        return x.id === id2;
      })[0];
      dl.tasks = (dl.tasks || []).filter(function(x) {
        return x.id !== id2;
      });
      D.commit(kd);
    } else if (kindD === "event") {
      oldRec = (D.getDay(kd).evs || []).filter(function(x) {
        return x.id === id2;
      })[0];
      D.evDrop(kd, id2);
    } else {
      var de = D.editDay(kd);
      oldRec = (de.expenses || []).filter(function(x) {
        return x.id === id2;
      })[0];
      de.expenses = (de.expenses || []).filter(function(x) {
        return x.id !== id2;
      });
      D.commit(kd);
    }
    D.last = null;
    var what = kindD === "task" ? "مهمة" : kindD === "event" ? "موعد" : "مصروف";
    var whenD = kindD === "event" && oldRec && oldRec.s ? D.cmdWhenTxt({ k: kd, time: D.cmdTimeFromMs(oldRec.s) }) : kindD === "task" && oldRec && oldRec.r ? D.cmdWhenTxt({ k: kd, time: D.cmdTimeFromR(oldRec.r) }) : D.cmdDayPhrase(kd);
    var un6 = function() {
      if (!oldRec) return;
      if (kindD === "task") {
        D.editDay(kd).tasks.push(oldRec);
        D.commit(kd);
      } else if (kindD === "event") {
        D.evSave(kd, oldRec);
      } else {
        var dx = D.editDay(kd);
        if (!dx.expenses) dx.expenses = [];
        dx.expenses.push(oldRec);
        D.commit(kd);
      }
      D.render();
    };
    un6.say = "رجعت " + what + " «" + nm + "» " + whenD + ".";
    return {
      say: (kindD === "event" ? "لغيت موعد" : "مسحت " + what) + " «" + nm + "» " + whenD + (p.others ? " (فيه " + p.others + " تانين بالاسم ده لسه موجودين)" : "") + ".",
      undo: un6
    };
  }
  if (p.intent === "delall") {
    var ka = p.k, idsA = p.ids || [], kdA = p.kind || "event", gone = [], namesA = [], i4;
    var arrA = kdA === "event" ? (D.getDay(ka).evs || []).slice() : kdA === "task" ? (D.getDay(ka).tasks || []).slice() : (D.getDay(ka).expenses || []).slice();
    for (i4 = 0; i4 < idsA.length; i4++) {
      var itA = arrA.filter(function(x) {
        return x.id === idsA[i4];
      })[0];
      if (!itA) continue;
      gone.push(itA);
      namesA.push(D.cmdItemWords(kdA, itA, ka));
      if (kdA === "event") D.evDrop(ka, itA.id);
      else if (kdA === "task") {
        var dA = D.editDay(ka);
        dA.tasks = (dA.tasks || []).filter(function(x) {
          return x.id !== itA.id;
        });
        D.commit(ka);
      } else {
        var dE = D.editDay(ka);
        dE.expenses = (dE.expenses || []).filter(function(x) {
          return x.id !== itA.id;
        });
        D.commit(ka);
      }
    }
    D.last = null;
    if (!gone.length) {
      if (D.batch && D.batch.k === ka && D.batch.undo) return { say: "الحاجات دي كانت اتلغت خلاص — مفيش حاجة لسه موجودة. لو غلط، زرار التراجع اللي فوق بيرجّعهم.", undo: D.batch.undo };
      return { say: "مفيش حاجة ألغيها — يمكن اتلغت خلاص." };
    }
    var nounA = kdA === "event" ? "مواعيد" : kdA === "task" ? "مهام" : "مصاريف";
    var unA = function() {
      for (var z = 0; z < gone.length; z++) {
        var g = gone[z];
        if (kdA === "event") D.evSave(ka, g);
        else if (kdA === "task") {
          var dz = D.editDay(ka);
          dz.tasks = dz.tasks || [];
          dz.tasks.push(g);
          D.commit(ka);
        } else {
          var de2 = D.editDay(ka);
          de2.expenses = de2.expenses || [];
          de2.expenses.push(g);
          D.commit(ka);
        }
      }
      D.render();
    };
    unA.say = "رجعت " + D.cmdDigits(gone.length) + " " + nounA + " " + D.cmdDayPhrase(ka) + ".";
    D.batch = { k: ka, undo: unA };
    return {
      say: "لغيت " + D.cmdDigits(gone.length) + " " + nounA + " " + D.cmdDayPhrase(ka) + ": " + namesA.join(" · ") + ".",
      undo: unA
    };
  }
  if (p.intent === "done") {
    var kk = p.k, idk = p.id, task = null;
    var dt = D.editDay(kk);
    (dt.tasks || []).forEach(function(x) {
      if (x.id === idk) {
        task = x;
        x.d = true;
      }
    });
    D.commit(kk);
    if (!task) return { say: "مش لاقي المهمة دي." };
    var un7 = function() {
      var dx2 = D.editDay(kk);
      (dx2.tasks || []).forEach(function(x) {
        if (x.id === idk) x.d = false;
      });
      D.commit(kk);
      D.render();
    };
    un7.say = "رجعت «" + task.t + "» مش خلصانة.";
    return {
      say: "علّمت «" + task.t + "» خلصت ✓" + (p.others ? " (فيه " + p.others + " بنفس الاسم)" : ""),
      undo: un7
    };
  }
  if (p.intent === "move") {
    var km = p.k, idm = p.id;
    if (D.last && D.last.id === idm) {
      D.last.op = "edit";
      D.last.k = km;
      D.last.time = p.time || D.last.time;
    }
    if (p.kindOf === "task") {
      var found = null, srcK = null, k2;
      var ks = D.cmdDays();
      for (k2 = 0; k2 < ks.length && !found; k2++) {
        (D.getDay(ks[k2]).tasks || []).forEach(function(x) {
          if (x.id === idm) {
            found = x;
            srcK = ks[k2];
          }
        });
      }
      if (!found) return { say: "مش لاقي المهمة دي." };
      var oldK = srcK, oldR = found.r, oldT = found.t;
      var dsrc = D.editDay(oldK);
      dsrc.tasks = dsrc.tasks.filter(function(x) {
        return x.id !== idm;
      });
      D.commit(oldK);
      found.r = p.time ? D.p2(p.time.h) + ":" + D.p2(p.time.mi) : null;
      var ddst = D.editDay(km);
      ddst.tasks.push(found);
      D.commit(km);
      var un3 = function() {
        var a = D.editDay(km);
        a.tasks = a.tasks.filter(function(x) {
          return x.id !== idm;
        });
        D.commit(km);
        found.r = oldR;
        D.editDay(oldK).tasks.push(found);
        D.commit(oldK);
        D.render();
      };
      un3.say = "رجعت مهمة «" + oldT + "» لـ" + D.cmdWhenTxt({ k: oldK, time: D.cmdTimeFromR(oldR) }) + ".";
      return {
        say: "غيّرت مهمة «" + oldT + "» لـ" + D.cmdWhenTxt(p) + ".",
        undo: un3
      };
    }
    var targetK = km, srcK2 = km;
    var ev = (D.getDay(targetK).evs || []).filter(function(x) {
      return x.id === idm;
    })[0];
    if (!ev) {
      var ks2 = D.cmdDays(), hitK = null;
      for (k2 = 0; k2 < ks2.length && !hitK; k2++) {
        (D.getDay(ks2[k2]).evs || []).forEach(function(x) {
          if (x.id === idm) hitK = ks2[k2];
        });
      }
      if (!hitK) return { say: "مش لاقي الموعد ده." };
      srcK2 = hitK;
      ev = (D.getDay(srcK2).evs || []).filter(function(x) {
        return x.id === idm;
      })[0];
    }
    if (!ev) return { say: "مش لاقي الموعد ده." };
    var oldS = ev.s, oldE = ev.e, dur2 = Math.max(6e5, (ev.e || 0) - (ev.s || 0));
    var ns = (/* @__PURE__ */ new Date(targetK + "T00:00:00")).getTime() + (p.time.h * 60 + p.time.mi) * 6e4;
    if (srcK2 !== targetK) D.evDrop(srcK2, idm);
    ev.s = ns;
    ev.e = ns + dur2;
    D.evSave(targetK, ev);
    var un4 = function() {
      var cur = (D.getDay(targetK).evs || []).filter(function(x) {
        return x.id === idm;
      })[0];
      if (!cur) return;
      if (srcK2 !== targetK) D.evDrop(targetK, idm);
      cur.s = oldS;
      cur.e = oldE;
      D.evSave(srcK2, cur);
      D.render();
    };
    un4.say = "رجعت ميعاد «" + ev.t + "» لـ" + D.cmdWhenTxt({ k: srcK2, time: D.cmdTimeFromMs(oldS) }) + ".";
    return {
      say: "غيّرت ميعاد «" + ev.t + "» لـ" + D.cmdWhenTxt(p) + ".",
      undo: un4
    };
  }
  if (p.intent === "extend" || p.intent === "shift") {
    var ke = p.k, ide = p.id, ev3 = (D.getDay(ke).evs || []).filter(function(x) {
      return x.id === ide;
    })[0];
    if (!ev3) {
      var ks3 = D.cmdDays(), hk = null, k3;
      for (k3 = 0; k3 < ks3.length && !hk; k3++) (D.getDay(ks3[k3]).evs || []).forEach(function(x) {
        if (x.id === ide) hk = ks3[k3];
      });
      if (!hk) return { say: "مش لاقي الموعد ده." };
      ke = hk;
      ev3 = (D.getDay(ke).evs || []).filter(function(x) {
        return x.id === ide;
      })[0];
    }
    if (!ev3) return { say: "مش لاقي الموعد ده." };
    var os = ev3.s, oe = ev3.e, nm2 = ev3.t;
    if (p.intent === "extend") ev3.e = (ev3.e || ev3.s) + p.ms;
    else {
      ev3.s = (ev3.s || 0) + p.ms;
      ev3.e = (ev3.e || 0) + p.ms;
    }
    D.evSave(ke, ev3);
    var un5 = function() {
      var e3 = (D.getDay(ke).evs || []).filter(function(x) {
        return x.id === ide;
      })[0];
      if (e3) {
        e3.s = os;
        e3.e = oe;
        D.evSave(ke, e3);
      }
      D.render();
    };
    un5.say = "رجعت «" + nm2 + "» لميعاده: " + D.cmdWhenTxt({ k: ke, time: D.cmdTimeFromMs(os) }) + ".";
    return {
      say: (p.intent === "extend" ? "مدّيت «" + nm2 + "» " + p.txt + "." : (p.sign < 0 ? "قدّمت «" : "أجّلت «") + nm2 + "» " + p.txt + ".") + " بقى " + D.cmdClockWords(D.cmdTimeFromMs(ev3.s)) + ".",
      undo: un5
    };
  }
  return { say: "مش عارف أنفذ الأمر ده." };
}

// src/bar/chips.ts
function cmdOptsFor(pend) {
  const p = pend;
  if (!p || !p.kind) return null;
  if (p.kind === "period") return ["الصبح", "بالليل"];
  if (p.kind === "amount") return ["٢٥", "٥٠", "١٠٠", "٢٠٠"];
  if (p.kind === "time") return ["٦ الصبح", "١٢ الضهر", "٥ العصر", "٨ بالليل"];
  if (p.kind === "delall") return [{ t: "الغي الكل", p: p.partial, label: "الغي الكل" }, { t: "سيبهم", p: { intent: "ask", q: "تمام، سِبتهم زي ما هم." }, label: "سيبهم" }];
  if (p.kind === "batch") return [{ t: "أنفذ الكل", p: p.partial, label: "أنفذ الكل" }, { t: "سيبها", p: { intent: "ask", q: "تمام، مبعتش حاجة." }, label: "سيبها" }];
  if (p.kind === "amb") return ["الصبح", "بالليل"];
  if (p.kind === "guess" && p.opts) return p.opts;
  return null;
}
function cmdChipBtn(c, esc, addHit) {
  const label = c && typeof c === "object" ? String(c.t || "") : String(c == null ? "" : c);
  const arg = c && typeof c === "object" && c.p ? addHit({ p: c.p, label }) : label;
  return '<button class="chip" data-act="cmdchip" data-arg="' + esc(arg) + '">' + esc(label) + "</button>";
}

// src/bar/thread.ts
function cmdCtxAdd(D, u, a) {
  D.ctx.push({ u: String(u || "").slice(0, 160), a: String(a || "").slice(0, 160) });
  if (D.ctx.length > 6) D.ctx = D.ctx.slice(-6);
  try {
    D.save("yawmi.ctx", JSON.stringify(D.ctx));
  } catch (e) {
  }
}
function cmdSaveLog(D) {
  try {
    D.save("yawmi.cmd", JSON.stringify(D.log.slice(-200)));
  } catch (e) {
  }
}
function cmdLogAdd(D, m) {
  if (!m.id) {
    D.seq = D.seq + 1;
    m.id = "m" + D.seq + Date.now().toString(36);
  }
  D.log.push(m);
  if (D.log.length > 200) D.log = D.log.slice(-200);
  cmdSaveLog(D);
  return m;
}
function cmdLogLast(D) {
  return D.log.length ? D.log[D.log.length - 1] : null;
}
function cmdDrawLog(D) {
  const t = D.gid("cmdThread");
  if (!t) return;
  let html = "";
  if (!D.log.length) html = '<div class="cbw a"><div class="bub"><span class="sys">اكتب أو اتكلم وأنا أنفذ. جرّب: «بكره ٥ العصر دكتور» أو «صرفت خمسين جنيه أكل».</span></div></div>';
  html += D.log.map((m) => {
    const u = m.w === "u";
    let inner;
    if (u) inner = D.esc(m.t);
    else if (m.list && m.list.length > 1) {
      inner = (m.head ? "<div>" + D.esc(m.head) + "</div>" : "") + m.list.map((r) => '<div class="lrow">' + (m.head || /^[٠-٩0-9]/.test(String(r)) ? "" : "<b>•</b>") + "<span>" + D.esc(r) + "</span></div>").join("");
    } else inner = '<span class="' + (m.sys ? "sys" : "") + '">' + D.esc(m.t) + "</span>";
    if (!u && m.opts && m.opts.length) inner += '<div class="bq">' + m.opts.map(D.cmdChipBtn).join("") + "</div>";
    if (!u && m.act && m.act.kind === "once") inner += '<div class="bact"><button class="btn sm" data-act="cmdnoteonce" data-arg="' + D.esc(String(m.act.h) + "|" + (m.act.prev || "")) + '">مرة واحدة بس</button></div>';
    if (!u && m.id && D.undo[m.id]) inner += '<div class="bact"><button class="btn sm" data-act="cmdundo" data-arg="' + D.esc(m.id) + '">تراجع</button></div>';
    return '<div class="cbw ' + (u ? "u" : "a") + '"><div class="bub">' + inner + "</div></div>";
  }).join("");
  t.innerHTML = html;
  t.scrollTop = t.scrollHeight;
}

// src/bar/sanitize.ts
function cmdSanDay(d, today) {
  const t = today;
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    var diff = ((/* @__PURE__ */ new Date(d + "T00:00:00")).getTime() - (/* @__PURE__ */ new Date(t + "T00:00:00")).getTime()) / 864e5;
    if (diff >= -1 && diff <= 120) return d;
  }
  return t;
}
function cmdSanTime(x) {
  if (typeof x !== "string" || !/^\d{1,2}:\d{2}$/.test(x)) return null;
  var p = x.split(":"), h = +p[0], mi = +p[1];
  if (h > 23 || mi > 59) return null;
  return { h, mi };
}
function cmdSanOld(j, D) {
  if (!j || typeof j !== "object") return null;
  var it = String(j.intent || "");
  if (it === "open" || it === "spend" || it === "gear") return null;
  if (it === "open") {
    var sec = String(j.sec || "");
    return D.CMD_SECNAME[sec] ? { intent: "open", sec } : null;
  }
  if (it === "spend") {
    var a = +j.amount;
    if (!(a > 0 && a < 1e6)) return null;
    var note = String(j.note || "").slice(0, 80);
    return { intent: "spend", k: cmdSanDay(j.day, D.todayKey()), dayLabel: null, amount: a, note, cat: D.cmdCat(note) };
  }
  if (it === "task" || it === "event") {
    var t = String(j.title || "").trim().slice(0, 80);
    if (!t) return null;
    var k = cmdSanDay(j.day, D.todayKey()), tm = cmdSanTime(j.time);
    if (it === "event") {
      if (!tm) return null;
      return { intent: "event", k, dayLabel: null, title: t, time: tm };
    }
    return { intent: "task", k, dayLabel: null, title: t, time: tm, remind: !!tm };
  }
  if (it === "cancel" || it === "del") {
    var ckind = /^(event|task|expense)$/.test(String(j.kind || "")) ? String(j.kind) : "event";
    var ck = cmdSanDay(j.day, D.todayKey()), ct = cmdSanTime(j.time), cti = String(j.title || "").trim().slice(0, 80);
    var ch = cti ? D.cmdFind(ckind, cti, ck) : [];
    if (!ch.length && ct) ch = D.cmdHourHit(ckind, ct, ck);
    if (!ch.length) {
      var dayArr = ckind === "event" ? (D.getDay(ck).evs || []).filter(function(x) {
        return !x.del;
      }) : ckind === "task" ? (D.getDay(ck).tasks || []).filter(function(x) {
        return !x.d;
      }) : D.getDay(ck).expenses || [];
      var nounC = ckind === "event" ? "مواعيد" : ckind === "task" ? "مهام" : "مصاريف";
      if (!dayArr.length) return { intent: "ask", q: "مفيش " + nounC + " " + D.cmdDayPhrase(ck) + " — مفيش حاجة ألغيها." };
      if (dayArr.length === 1) return { intent: "del", kind: ckind, k: ck, id: dayArr[0].id, name: dayArr[0].t || dayArr[0].n || "", others: 0 };
      return {
        intent: "ask",
        kind: "delall",
        partial: { intent: "delall", kind: ckind, k: ck, ids: dayArr.map(function(x) {
          return x.id;
        }) },
        q: "عندك " + D.cmdDigits(dayArr.length) + " " + nounC + " " + D.cmdDayPhrase(ck) + ": " + dayArr.slice(0, 8).map(function(x) {
          return D.cmdItemWords(ckind, x, ck);
        }).join(" · ") + ". ألغيهم كلهم؟"
      };
    }
    var cp = D.cmdPick(ch);
    return { intent: "del", kind: cp.kind, k: cp.k, id: cp.it.id, name: cp.it.t || cp.it.n || "", others: ch.length - 1 };
  }
  return null;
}

// src/bar/voice.ts
function cmdWebSpeech(D) {
  try {
    const R = D.speechCtor();
    return R ? new R() : null;
  } catch (e) {
    return null;
  }
}
function cmdVoiceReady(D) {
  return !!D.native() || !!cmdWebSpeech(D);
}
function cmdVoice(D) {
  const btn = D.gid("cmdMic");
  const reset = () => {
    if (btn) btn.textContent = "🎤";
  };
  if (!cmdVoiceReady(D)) {
    D.toast("الصوت مش متاح هنا. اكتب الأمر دلوقتي.");
    return;
  }
  const native = D.native();
  if (!native) {
    const r = cmdWebSpeech(D);
    if (!r) {
      D.toast("الصوت مش متاح هنا. اكتب الأمر دلوقتي.");
      return;
    }
    if (btn) btn.textContent = "…";
    r.lang = "ar-EG";
    r.maxAlternatives = 3;
    r.interimResults = false;
    r.onresult = (ev) => {
      reset();
      let t = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "";
      t = String(t || "").trim();
      if (!t) {
        D.toast("مسمعتش حاجة، جرّب تاني.");
        return;
      }
      const inp0 = D.gid("cmdIn");
      if (inp0) inp0.value = t;
      D.cmdSend(t);
    };
    r.onerror = () => {
      reset();
      D.toast("مفيش تعرّف صوت شغال دلوقتي. اكتبها وأنا أنفذ.");
    };
    r.onend = () => {
      reset();
    };
    try {
      r.start();
      return;
    } catch (e) {
      reset();
    }
    D.toast("الصوت مش متاح دلوقتي.");
    return;
  }
  if (btn) btn.textContent = "…";
  try {
    native.start().then((txt) => {
      reset();
      txt = String(txt || "").trim();
      if (!txt) {
        D.toast("مسمعتش حاجة، جرّب تاني.");
        return;
      }
      const i = D.gid("cmdIn");
      if (i) i.value = txt;
      D.cmdSend(txt);
    }).catch(() => {
      reset();
      const i = D.gid("cmdIn");
      if (i) i.focus();
      D.toast("مفيش تعرّف صوت شغال على الجهاز ده. اكتبها وأنا أنفذ.");
    });
  } catch (e) {
    reset();
    D.toast("الصوت مش متاح دلوقتي.");
  }
}

// src/bar/guards.ts
var CMDYES = /^(تمام|تم|ايوه|ايوا|ايوة|ماشي|يلا|نفذ|انفذ|اكد|اوك|موافق|الكل|كلهم|الغي الكل|الغيهم|امسحهم|شيلهم|امسح الكل|ok|yes)$/;
var CMDNO = /^(لا|لاء|سيب|سيبها|سيبهم|سيبيه|بلاش|مش|استني|استنى|كنسل|الغيه)$/;
function guards(P) {
  function cmdLatin(x) {
    return String(x || "").replace(/[٠-٩]/g, function(d) {
      return String("٠١٢٣٤٥٦٧٨٩".indexOf(d));
    });
  }
  function cmdDayNorm(x) {
    return cmdLatin(x).replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/(^|\s)لل/g, "$1ال").replace(/(^|\s)لبكر/g, "$1بكر").replace(/(^|\s)لبعد(\s)/g, "$1بعد$2");
  }
  function cmdDayGuard(raw, j) {
    if (!j || !(j.actions instanceof Array)) return j;
    var t = " " + cmdDayNorm(raw) + " ", hits = [], today = P.todayKey(), dow = (/* @__PURE__ */ new Date()).getDay(), m, i, a;
    if (/(^|\s)بعد\s*بكر[هة](\s|$)/.test(t)) hits.push(2);
    else if (/(^|\s)بكر[هة](\s|$)/.test(t)) hits.push(1);
    if (/(^|\s)(النهارد[هة]?|انهارد[هة]?|الليله)(\s|$)/.test(t)) hits.push(0);
    var names = [["الاحد", 0], ["الاتنين", 1], ["الاثنين", 1], ["التلات", 2], ["الثلاثاء", 2], ["الاربع", 3], ["الاربعاء", 3], ["الخميس", 4], ["الجمعه", 5], ["السبت", 6]];
    for (i = 0; i < names.length; i++) if (t.indexOf(" " + names[i][0] + " ") >= 0) hits.push((names[i][1] - dow + 7) % 7 || 7);
    if (hits.length !== 1) return j;
    var tk = P.addDays(today, hits[0]);
    for (i = 0; i < j.actions.length; i++) {
      a = j.actions[i];
      if (a.op === "edit") {
        if (!a.newDay && !a.newTime && (a.day || today) !== tk) a.newDay = tk;
        else if (a.newTime && !a.newDay && (a.day || today) !== tk && /(^|\s)(خليه|خليها|حطه|حطها|انقله|انقلها|نقل)/.test(t)) a.newDay = tk;
      } else if (a.op === "add" || a.op === "spend" || a.op === "list" || a.op === "query") {
        if (!a.day || a.day === today) a.day = tk;
      }
    }
    return j;
  }
  function cmdPeriodGuard(raw, j) {
    if (!j || !(j.actions instanceof Array)) return j;
    var t = cmdLatin(raw), neg = /(^|\s)(مش|مو|مش عايزه?|ماشي)\s*(ب|ال|بال)?(صبح|صباح|ص)(\s|$)/.test(t) ? "pm" : /(^|\s)(مش|مو|مش عايزه?)\s*(ب|ال|بال)?(ليل|مساء|مسا|عصر|عشا|م)(\s|$)/.test(t) ? "am" : "";
    var mark = /(صبح|صباح|مساء|مسا|ليل|عصر|ضهر|ظهر|مغرب|عشا|فجر|نهار|(^|\s)[صم](\s|$))/.test(t);
    var dig = /(^|[^\d:])(1[0-2]|[1-9])(?![\d:])/.test(t) && !/(^|[^\d])(1[3-9]|2[0-3]):[0-5]\d/.test(t);
    var noMin = !/(نص|نصف|ربع|تلت|:|دقيق|دقايق)/.test(t) && !/بعد\s*(\d+|ساع|ربع|نص|تلت)/.test(t);
    var hit = false, i, a, f, m;
    for (i = 0; i < j.actions.length; i++) {
      a = j.actions[i];
      for (f = 0; f < 2; f++) {
        var key2 = f ? "newTime" : "time";
        m = /^(\d{1,2}):(\d{2})$/.exec(String(a[key2] || ""));
        if (!m) continue;
        hit = true;
        var h = +m[1], mi = +m[2];
        if (neg && h < 24) {
          h = neg === "pm" ? h % 12 + 12 : h % 12;
          if (noMin) mi = 0;
        } else if (noMin && mi === 30 && /بعد\s*شوي/.test(t)) mi = 0;
        a[key2] = (h < 10 ? "0" : "") + h + ":" + (mi < 10 ? "0" : "") + mi;
      }
    }
    if (hit && dig && !neg && !mark) {
      var hn = +/(^|[^\d:])(1[0-2]|[1-9])(?![\d:])/.exec(t)[2], nw = /* @__PURE__ */ new Date(), nowM = nw.getHours() * 60 + nw.getMinutes();
      for (i = 0; i < j.actions.length; i++) {
        a = j.actions[i];
        var tk = a.newTime ? "newTime" : "time", dk = a.newTime ? "newDay" : "day", mm = /^(\d{1,2}):(\d{2})$/.exec(String(a[tk] || ""));
        if (!mm || +mm[1] % 12 !== hn % 12) continue;
        var dd = a[dk] || a.day || P.todayKey();
        if (dd !== P.todayKey()) continue;
        var mi2 = +mm[2], c1 = hn % 12 * 60 + mi2, c2 = c1 + 720, pick = c1 > nowM ? c1 : c2 > nowM ? c2 : -1;
        if (pick < 0) {
          pick = c1;
          a[dk] = P.addDays(P.todayKey(), 1);
          if (a.newTime && !a.newDay) a.newDay = a[dk];
        }
        a[tk] = P.p2(Math.floor(pick / 60)) + ":" + P.p2(pick % 60);
      }
    }
    return j;
  }
  function cmdYesNo(raw) {
    var s = P.cmdNorm(String(raw || "").replace(/[.!،,؟?]+$/, "")).trim();
    if (!s || s.split(" ").length > 2) return "";
    if (CMDYES.test(s)) return "yes";
    if (CMDNO.test(s)) return "no";
    return "";
  }
  return { cmdLatin, cmdDayNorm, cmdDayGuard, cmdPeriodGuard, cmdYesNo, CMDYES, CMDNO };
}

// src/bar/titles.ts
var CMD_VERB_SET = {};
(function() {
  var w = "ضيف اضف اضيف زود حط حطلي سجل سجللي اعمل خلي فكرني ذكرني نبهني امسح امسحي شيل شيلها احذف الغي الغى الغيه كنسل خلصت خلص علم غير عدل اجل مد قدم افتح افتحلي وريني وديني خدني صرفت دفعت اشتريت روح خش".split(" ");
  for (var i = 0; i < w.length; i++) CMD_VERB_SET[w[i]] = 1;
})();
function titles(P) {
  function cmdFindLoose(kind, ti, k) {
    var hit = P.cmdFind(kind, ti, k), s2, toks, i, out = [];
    if (hit.length) return hit;
    s2 = P.cmdStripRaw(ti);
    if (s2 && s2 !== ti) {
      hit = P.cmdFind(kind, s2, k);
      if (hit.length) return hit;
    }
    toks = String(s2 || ti || "").split(" ").filter(Boolean);
    for (i = 0; i < toks.length; i++) out = out.concat(P.cmdFind(kind, toks[i], k));
    return out;
  }
  function cmdTitleFix(t) {
    var s = String(t || "").replace(/\s+/g, " ").trim(), i;
    if (s.split(" ").length > 8) return "";
    if (s && P.CMDSENT && P.cmdNorm(s) === P.cmdNorm(P.CMDSENT)) return "";
    for (i = 0; i < 3; i++) s = s.replace(/^(انه|إنه|ان|أن|إن|في|على|علي|بقى|كمان)\s+/, "");
    if (/^(ان|أن|إن|في|ده|دي|هو|هي|حاجه|حاجة|على|علي)$/.test(s)) return "";
    return s;
  }
  function cmdTitleOk(t, sent) {
    var tt = P.cmdNorm(String(t || "")).split(" ").filter(Boolean);
    var ss = P.cmdNorm(String(sent || "")).split(" ").filter(Boolean), i, w, tstr;
    if (!tt.length || tt.length > 4) return false;
    for (i = 0; i < tt.length; i++) {
      w = tt[i].replace(/^و/, "").replace(/^ال/, "");
      if (CMD_VERB_SET[w]) return false;
    }
    if (!ss.length) return true;
    tstr = tt.join(" ");
    if (tstr === ss.join(" ")) return false;
    if (ss.join(" ").indexOf(tstr) >= 0 && tt.length >= Math.ceil(ss.length * 0.7)) return false;
    return true;
  }
  return { cmdFindLoose, cmdTitleFix, cmdTitleOk, CMD_VERB_SET };
}

// src/bar/plans.ts
var CMD_OOS = "الشريط للمواعيد والمهام بس، والباقي من زر المشاركة";
function plans(P) {
  function cmdActPlan(a) {
    if (!a || typeof a !== "object") return null;
    if (/^(spend|open|settings)$/.test(String(a.op || "")) || String(a.kind || "") === "expense") return { intent: "oos" };
    var op = String(a.op || ""), kind = /^(event|task|expense)$/.test(String(a.kind || "")) ? String(a.kind) : "";
    var k = P.cmdSanDay(a.day), tm = P.cmdSanTime(a.time), ti = String(a.title || "").trim().slice(0, 80);
    var amt = +a.amount || 0, note = String(a.note || "").trim().slice(0, 60);
    ti = P.cmdTitleFix(ti);
    var nk = a.newDay ? P.cmdSanDay(a.newDay) : null, nt = P.cmdSanTime(a.newTime);
    if (op === "add") {
      if (!ti && amt > 0) op = "spend";
      else {
        if (!ti) return { intent: "ask", q: "الحاجة دي اسمها إيه باختصار؟" };
        if (kind === "expense") return { intent: "spend", k, amount: amt > 0 ? amt : 0, note: ti };
        if (kind === "event") {
          if (!tm) return { intent: "ask", q: "الساعة كام في «" + ti + "»؟" };
          return { intent: "event", k, title: ti, time: tm, remind: true };
        }
        return { intent: "task", k, title: ti, time: tm, remind: !!tm };
      }
    }
    if (op === "spend") {
      if (!(amt > 0 && amt < 1e6)) return null;
      return { intent: "spend", k, amount: amt, note: note || ti };
    }
    if (op === "open") return P.CMD_SECNAME[String(a.sec || "")] ? { intent: "open", sec: String(a.sec) } : null;
    if (op === "list" || op === "query") return { intent: "brief", k, kind };
    var scopeDay = String(a.scope || "") === "day", hit = [];
    if (kind === "expense") hit = P.cmdFindLoose("expense", ti || note, k);
    else if (ti) {
      hit = P.cmdFindLoose(kind || "event", ti, k);
      if (!hit.length) hit = P.cmdFindLoose(kind || "event", ti).concat(P.cmdFindLoose("task", ti)).concat(P.cmdFindLoose("event", ti));
    }
    if (!hit.length && tm && kind !== "expense") {
      hit = P.cmdHourHit(kind || "event", tm, k);
      if (!hit.length) hit = P.cmdHourHit("event", tm, k);
    }
    if (scopeDay && !ti && !tm) {
      var arr = kind === "task" ? (P.getDay(k).tasks || []).filter(function(x) {
        return !x.d;
      }) : (P.getDay(k).evs || []).filter(function(x) {
        return !x.del;
      });
      var nounS = kind === "task" ? "مهام" : "مواعيد";
      if (!arr.length) return { intent: "ask", q: "مفيش " + nounS + " " + P.cmdDayPhrase(k) + " — مفيش حاجة ألغيها." };
      return {
        intent: "ask",
        kind: "delall",
        partial: { intent: "delall", kind: kind || "event", k, ids: arr.map(function(x) {
          return x.id;
        }) },
        q: "عندك " + P.cmdDigits(arr.length) + " " + nounS + " " + P.cmdDayPhrase(k) + ": " + arr.slice(0, 8).map(function(x) {
          return P.cmdItemWords(kind || "event", x, k);
        }).join(" · ") + ". ألغيهم كلهم؟"
      };
    }
    if (!hit.length) {
      if (op === "cancel" || op === "delete") {
        return { intent: "ask", q: "مفيش " + (kind === "task" ? "مهمة" : kind === "expense" ? "مصروف" : "موعد") + " " + P.cmdDayPhrase(k) + (ti ? " اسمه «" + ti + "»" : "") + " — مفيش حاجة ألغيها." };
      }
      return { intent: "ask", q: "مش لاقي " + (ti ? "«" + ti + "»" : "الحاجة دي") + " " + P.cmdDayPhrase(k) + "." };
    }
    var pick = P.cmdPick(hit);
    if (op === "complete") {
      return pick.kind === "task" ? { intent: "done", k: pick.k, id: pick.it.id, name: pick.it.t } : { intent: "ask", q: "«" + (pick.it.t || "") + "» مش مهمة، فمش هعلّمها خلصت." };
    }
    if (op === "edit") {
      var mtime = nt || tm;
      if (!mtime && nk) mtime = pick.kind === "task" ? P.cmdTimeFromR(pick.it.r) : P.cmdTimeFromMs(pick.it.s);
      if (!mtime && !(nk && pick.kind === "task")) return { intent: "ask", q: "أحطّه إمتى؟" };
      return { intent: "move", k: nk || k, id: pick.it.id, name: pick.it.t || "", kindOf: pick.kind, time: mtime };
    }
    return { intent: "del", kind: pick.kind, k: pick.k, id: pick.it.id, name: pick.it.t || pick.it.n || "", others: hit.length - 1 };
  }
  function cmdSan(j) {
    if (!j || typeof j !== "object") return null;
    var acts = j.actions instanceof Array ? j.actions : null, plans2 = [], i, pl;
    var oos = false;
    if (acts) for (i = 0; i < acts.length && i < 12; i++) {
      pl = cmdActPlan(acts[i]);
      if (pl && pl.intent === "oos") oos = true;
      else if (pl) plans2.push(pl);
    }
    if (oos) return { answer: P.CMD_OOS };
    if (plans2.length) {
      var ans = "";
      return plans2.length === 1 ? { plan: plans2[0], answer: ans } : { plan: P.cmdMultiAsk(plans2), answer: ans };
    }
    var it = String(j.intent || "");
    if (it === "clarify") {
      var cq = String(j.clarify || "").trim().slice(0, 160);
      if (cq) return { ask: cq };
    }
    if (it === "answer") {
      var an = String(j.answer || "").trim().slice(0, 400);
      if (an) return { answer: an };
    }
    var old = P.cmdSanOld(j);
    return old ? { plan: old, answer: "" } : null;
  }
  function cmdAiToken() {
    return new Promise(function(res) {
      try {
        var f = window.firebase;
        if (!f || !f.auth) return res("");
        var cu = f.auth().currentUser;
        if (!cu) return res("");
        cu.getIdToken().then(function(t) {
          res(t || "");
        }).catch(function() {
          res("");
        });
      } catch (e) {
        res("");
      }
    });
  }
  function cmdDataCtx() {
    var out = {}, nm = ["النهارده", "بكره"], i, k, d;
    for (i = 0; i < 2; i++) {
      k = i ? P.addDays(P.todayKey(), 1) : P.todayKey();
      d = P.getDay(k) || {};
      var evs = (d.evs || []).filter(function(x) {
        return !x.del;
      }), tasks = d.tasks || [];
      out[nm[i]] = {
        ne: evs.length,
        nt: tasks.length,
        evs: evs.slice(0, 8).map(function(x) {
          var t = new Date(x.s);
          return { t: String(x.t || "").slice(0, 22), hm: P.p2(t.getHours()) + ":" + P.p2(t.getMinutes()) };
        }),
        tasks: tasks.slice(0, 8).map(function(x) {
          return { t: String(x.t || "").slice(0, 22), d: !!x.d };
        })
      };
    }
    return out;
  }
  function cmdAiAsk(raw, retried, withIndex) {
    var url = P.cmdAiUrl();
    if (!url) return Promise.resolve(null);
    return cmdAiToken().then(function(tk) {
      var hd = { "Content-Type": "application/json" };
      if (tk) hd.Authorization = "Bearer " + tk;
      var lastA = P.CMDLAST ? { op: P.CMDLAST.op || "", kind: P.CMDLAST.kind || "", name: P.CMDLAST.name || "", k: P.CMDLAST.k || "", time: P.CMDLAST.time || null } : null;
      var dc = null;
      try {
        if (withIndex) dc = cmdDataCtx();
      } catch (e) {
        dc = null;
      }
      return fetch(url, { method: "POST", headers: hd, body: JSON.stringify({
        q: raw,
        v: 5,
        ctx: P.CMDCTX.slice(-4),
        last: lastA,
        data: dc,
        ask: P.CMDASK || "",
        pend: P.CMDPEND && P.CMDPEND.kind === "batch" ? { q: String(P.CMDPEND.q || ""), plans: P.CMDPEND.partial && P.CMDPEND.partial.plans || [] } : null
      }) });
    }).then(function(r) {
      return r.ok ? r.json() : "down";
    }).then(function(j) {
      if (j === "down" || j && j.err) return aiRetry(raw, retried, withIndex);
      if (j && j.intent === "need_data") return withIndex ? { ask: "تقصد أنهي حاجة بالظبط؟" } : cmdAiAsk(raw, retried, true);
      j = P.cmdPeriodGuard(raw, P.cmdDayGuard(raw, j));
      if (j && j.ask) return j;
      return cmdSan(j);
    }).catch(function() {
      return aiRetry(raw, retried, withIndex);
    });
  }
  function aiRetry(raw, retried, withIndex) {
    if (retried) return "down";
    return new Promise(function(res) {
      setTimeout(res, 400);
    }).then(function() {
      return cmdAiAsk(raw, true);
    });
  }
  function cmdPlanOk(p, sent) {
    var a, i;
    if (!p || typeof p !== "object") return false;
    if (p.kind === "batch" && p.partial) p = p.partial;
    if (p.intent === "batch") {
      a = p.plans || [];
      if (!a.length) return false;
      for (i = 0; i < a.length; i++) if (!cmdPlanOk(a[i], sent)) return false;
      return true;
    }
    if (p.intent === "task" || p.intent === "event") return P.cmdTitleOk(p.title, sent);
    if (p.intent === "spend") return !p.note || P.cmdTitleOk(p.note, sent) || P.cmdTitleOk(p.title, sent);
    return true;
  }
  function cmdStraight(p) {
    return !!(p && (p.intent === "task" || p.intent === "event" || p.intent === "spend" || p.intent === "open" || p.intent === "gear"));
  }
  function cmdPreview(p) {
    var w;
    if (!p) return null;
    if (p.kind === "batch" && p.partial) p = p.partial;
    if (p.intent === "batch") return P.cmdMultiAsk(p.plans);
    w = P.cmdPlanWords(p);
    if (!w) return null;
    var h1 = "هعمل حاجة واحدة" + P.cmdSharedDay([p]) + ":";
    return { intent: "ask", kind: "batch", partial: { intent: "batch", plans: [p] }, head: h1, lines: ["١) " + w], q: h1 + "\n١) " + w + "\nأنفذ؟" };
  }
  function cmdSend(txt) {
    var raw = String(txt == null ? P.val("cmdIn") || "" : txt).trim();
    if (!raw) {
      var i0 = P.gid("cmdIn");
      if (i0) i0.focus();
      return;
    }
    var inp = P.gid("cmdIn");
    if (inp) {
      inp.value = "";
      inp.dispatchEvent(new Event("input"));
    }
    P.cmdLogAdd({ w: "u", t: raw });
    P.CMDSENT = raw;
    var pend0 = P.CMDPEND, pendAsk = !!(pend0 && (pend0.kind === "batch" || pend0.kind === "delall")), yn = pendAsk ? P.cmdYesNo(raw) : "";
    if (yn) {
      P.CMDPEND = null;
      P.CMDASK = null;
      P.cmdWaitClear();
      if (yn === "no") {
        P.cmdDone(raw, { say: "تمام، مفيش حاجة اتكتبت." });
        return;
      }
      var r0;
      try {
        r0 = P.cmdDo(pend0.partial);
      } catch (e) {
        r0 = { say: "مقدرتش أنفذ: " + (e && e.message || e) };
      }
      P.cmdDone(raw, r0);
      return;
    }
    if (pendAsk && pend0.q) P.CMDASK = pend0.q;
    P.CMDLOG.push({ w: "a", t: "بفكر…", sys: 1, wait: 1 });
    P.cmdDrawLog();
    const generation = P.CMDGEN;
    cmdAiAsk(raw).then(function(out) {
      if (generation !== P.CMDGEN) return;
      P.CMDPEND = null;
      if (out === "down") {
        P.cmdDone(raw, { say: "مش قادر أفهم دلوقتي — مفيش حاجة اتكتبت. جرّب تاني بعد لحظة." });
        return;
      }
      if (!out) {
        P.CMDASK = null;
        P.cmdDone(raw, { say: "مش فاهم الجملة دي — مفيش حاجة اتكتبت. قولها بصيغة تانية." });
        return;
      }
      if (out.ask) {
        P.CMDASK = out.ask;
        P.cmdDone(raw, { say: out.ask });
        return;
      }
      if (!out.plan) {
        P.CMDASK = null;
        P.cmdDone(raw, { say: out.answer || "مش فاهم الجملة دي — مفيش حاجة اتكتبت." });
        return;
      }
      P.CMDASK = null;
      var p = out.plan;
      if (!cmdPlanOk(p, raw)) {
        P.cmdDone(raw, { say: "مش فاهم الحاجة دي اسمها إيه بالظبط — مفيش حاجة اتكتبت. قولها كلمة أو اتنين." });
        return;
      }
      if (p.intent === "ask" && p.kind === "delall" && p.partial) {
        P.CMDPEND = { kind: "delall", partial: p.partial, q: p.q };
        P.cmdDone(raw, { say: p.q });
        return;
      }
      if (p.intent === "brief") {
        P.cmdDone(raw, P.cmdDo(p));
        return;
      }
      if (cmdStraight(p)) {
        var r1;
        try {
          r1 = P.cmdDo(p);
        } catch (e) {
          r1 = { say: "مقدرتش أنفذ: " + (e && e.message || e) };
        }
        if (out.answer) r1.say = String(r1.say || "") + "\n" + out.answer;
        P.cmdDone(raw, r1);
        return;
      }
      var prev = cmdPreview(p);
      if (!prev) {
        if (p.q) {
          P.CMDASK = p.q;
          P.cmdDone(raw, { say: p.q });
          return;
        }
        P.cmdDone(raw, { say: "مش فاهم الجملة دي — مفيش حاجة اتكتبت." });
        return;
      }
      P.CMDPEND = { kind: "batch", partial: prev.partial, q: prev.q };
      var res = { say: prev.q, head: prev.head, list: prev.lines };
      if (out.answer) res.say = String(res.say || "") + "\n" + out.answer;
      P.cmdDone(raw, res);
    });
  }
  return { cmdActPlan, cmdSan, cmdAiToken, cmdDataCtx, cmdAiAsk, aiRetry, cmdPlanOk, cmdStraight, cmdPreview, cmdSend, CMD_OOS };
}

// src/screens/sheet.ts
var edUI = null;
function edState() {
  return edUI;
}
function edClose(D) {
  const b = D.gid("edBox");
  if (b && b.parentNode) b.parentNode.removeChild(b);
  edUI = null;
}
function edOpen(D, kind, id) {
  const dayKey = D.dayKey();
  const d = D.editDay(dayKey);
  let it = null, h = "", ttl = "";
  const f = (a) => (a || []).filter((x) => x.id === id)[0];
  if (kind === "task") it = f(d.tasks);
  else if (kind === "note") it = f(d.notes);
  else if (kind === "spend") it = f(d.expenses);
  else if (kind === "bike") it = f(d.bike);
  else if (kind === "glow") it = (D.goals().g || []).filter((x) => x.id === id)[0];
  if (!it) return;
  edClose(D);
  edUI = { kind, id, day: dayKey };
  if (kind === "task" || kind === "note" || kind === "glow") {
    ttl = kind === "task" ? "تعديل المهمة" : kind === "glow" ? "تعديل الهدف" : "تعديل الملاحظة";
    h = '<textarea id="edTx" rows="3">' + D.esc(it.t || "") + "</textarea>" + (kind === "task" || kind === "glow" ? '<label class="field-label" for="edRm" style="margin-top:10px">وقت التنبيه (اختياري)</label><input type="time" id="edRm" value="' + D.esc(it.r || "") + '">' : "") + (kind === "glow" ? '<label class="field-label" for="edLs" style="margin-top:10px">آخر خطوة وصلتلها</label><input type="text" id="edLs" value="' + D.esc(it.ls || "") + '"><label class="field-label" for="edNx" style="margin-top:10px">الخطوة الجاية</label><input type="text" id="edNx" value="' + D.esc(it.nx || "") + '"><label class="field-label" for="edHz" style="margin-top:10px">نوع الهدف</label><select id="edHz"><option value="">عادي</option><option value="m"' + (it.hz === "m" ? " selected" : "") + '>هدف الشهر</option><option value="y"' + (it.hz === "y" ? " selected" : "") + '>هدف السنة</option></select><label class="field-label" for="edDl" style="margin-top:10px">آخر ميعاد (اختياري)</label><input type="date" id="edDl" value="' + D.esc(it.dl || "") + '"><label class="field-label" for="edSt" style="margin-top:10px">الخطوات (سطر لكل خطوة)</label><textarea id="edSt" rows="4" placeholder="خطوة 1&#10;خطوة 2">' + D.esc((it.st || []).map((y) => y.t).join("\n")) + "</textarea>" : "");
  } else if (kind === "spend") {
    ttl = "تعديل المصروف";
    h = '<select id="edCat">' + D.SPC.map((p) => '<option value="' + p[0] + '"' + (p[0] === it.c ? " selected" : "") + ">" + p[1] + "</option>").join("") + '</select><div class="fr"><div><label class="field-label" for="edAmt">المبلغ (جنيه)</label><input type="text" id="edAmt" inputmode="decimal" value="' + D.esc(it.a) + '" data-enter="edsave" autocomplete="off"></div></div><input type="text" id="edNote" placeholder="الوصف" value="' + D.esc(it.n || "") + '" data-enter="edsave" autocomplete="off">';
  } else {
    ttl = "تعديل الرحلة";
    const hh = Math.floor((it.m || 0) / 60), mm = (it.m || 0) % 60;
    h = '<div class="fr"><div><label class="field-label" for="edKm">المسافة (كم)</label><input type="text" id="edKm" inputmode="decimal" value="' + D.esc(it.km) + '" data-enter="edsave" autocomplete="off"></div><div><label class="field-label" for="edH">ساعات</label><input type="text" id="edH" inputmode="decimal" value="' + (hh || "") + '" data-enter="edsave" autocomplete="off"></div><div><label class="field-label" for="edM">دقايق</label><input type="text" id="edM" inputmode="numeric" value="' + (mm || "") + '" data-enter="edsave" autocomplete="off"></div></div>';
  }
  const doc = D.doc();
  const box = doc.createElement("div");
  box.id = "edBox";
  box.className = "edb";
  box.setAttribute("data-act", "edcancel");
  box.innerHTML = '<div class="sh" data-act="edstop" role="dialog" aria-label="' + ttl + '"><h3>' + ttl + "</h3>" + h + '<div class="acts"><button class="btn primary" data-act="edsave">حفظ</button><button class="btn" data-act="edcancel">إلغاء</button>' + (kind === "task" ? '<button class="btn" data-act="eddel" style="color:var(--danger)">احذف</button>' : "") + "</div></div>";
  doc.body.appendChild(box);
  const fe = box.querySelector("textarea,input");
  if (fe) {
    fe.focus();
    try {
      const n = fe.value.length;
      fe.setSelectionRange(n, n);
    } catch (e) {
    }
  }
}

// src/screens/share.ts
var SHARE_SEC = [
  ["cal", "التقويم والمهام", ["evs", "tasks"]],
  ["spend", "المصاريف", ["expenses", "cash"]],
  ["trips", "الرحلات", ["bike"]],
  ["pray", "الصلاة والأذكار", ["pray", "wd"]],
  ["habits", "العادات والأهداف", ["hb", "glow", "cg"]],
  ["notes", "الملاحظات واللحظات", ["notes"]],
  ["perf", "الأداء والمراجعة", ["rv"]],
  ["events", "الأحداث (نوم وأكل وغيره)", ["ev"]]
];
var SHARE_ON = {};
function shareEmpty(v) {
  return v == null || v === "" || v instanceof Array && !v.length || typeof v === "object" && !(v instanceof Array) && !Object.keys(v).length;
}
function shareClock(D, ms) {
  var d = new Date(ms);
  return D.p2(d.getHours()) + ":" + D.p2(d.getMinutes());
}
function shareLine(D, f, it) {
  if (f === "evs") return it.del ? "" : "موعد " + shareClock(D, it.s) + " " + (it.t || "");
  if (f === "tasks") return "مهمة " + (it.d ? "[تمت] " : "") + (it.t || "") + (it.r ? " " + it.r : "");
  if (f === "expenses") return "مصروف " + (it.a || 0) + " جنيه " + (it.n || it.c || "") + (it.at ? " " + it.at : "");
  if (f === "bike") return "رحلة " + (it.km || 0) + " كم في " + (it.m || 0) + " دقيقة" + (it.s ? " من " + it.s + " لـ " + (it.e || "") : "");
  if (f === "notes") return "ملاحظة " + (it.at ? it.at + " " : "") + (it.t || "");
  if (f === "ev") return "حدث " + (it.k || "") + (it.at ? " " + shareClock(D, it.at) : "");
  return JSON.stringify(it);
}
function shareBuild(D) {
  var chosen = SHARE_SEC.filter(function(x) {
    return D.on[x[0]];
  }), tk = D.todayKey(), out = { app: "الإدارة", exportedAt: (/* @__PURE__ */ new Date()).toISOString(), upTo: tk, sections: chosen.map(function(x) {
    return x[0];
  }), days: {} };
  var fields = {}, lines = [], keys = Object.keys(D.days).filter(function(k) {
    return k <= tk;
  }).sort(), i, j, c;
  chosen.forEach(function(x) {
    x[2].forEach(function(f) {
      fields[f] = x[0];
    });
  });
  lines.push("بيانات الإدارة لحد " + tk, "اتصدّرت: " + (/* @__PURE__ */ new Date()).toLocaleString("ar-EG"), "الأقسام: " + chosen.map(function(x) {
    return x[1];
  }).join("، "), "");
  keys.forEach(function(k) {
    var d = D.days[k] || {}, rec = {}, ls = [];
    Object.keys(fields).forEach(function(f) {
      var v = d[f];
      if (shareEmpty(v)) return;
      if (f === "bike") v = v.map(function(b) {
        var o = {};
        Object.keys(b).forEach(function(q) {
          if (q !== "p") o[q] = b[q];
        });
        return o;
      });
      rec[f] = v;
      if (v instanceof Array) v.forEach(function(it) {
        var l = shareLine(D, f, it);
        if (l) ls.push(l);
      });
      else if (f === "cash") ls.push("الكاش " + v);
      else if (f === "pray") ls.push("الصلاة: " + D.PR.filter(function(x) {
        return v[x[0]];
      }).map(function(x) {
        return x[1];
      }).join("، "));
      else if (f === "wd") ls.push("الأذكار والورد: " + D.WRD.filter(function(x) {
        return v[x[0]];
      }).map(function(x) {
        return x[1];
      }).join("، "));
      else if (f === "rv") ls.push("المراجعة: الطاقة " + (v.e || "-") + "/5، المزاج " + (v.m || "-") + "/5، التركيز " + (v.f || "-") + "/5" + (v.l ? " · " + v.l : ""));
      else ls.push(f + ": " + Object.keys(v).map(function(q) {
        return q + "=" + (typeof v[q] === "object" ? JSON.stringify(v[q]) : v[q]);
      }).join("، "));
    });
    if (Object.keys(rec).length) {
      out.days[k] = rec;
      lines.push("== " + k + " ==", ls.join("\n"), "");
    }
  });
  if (D.on.habits) out.goals = D.goals;
  if (D.on.notes) {
    out.moments = Object.keys(D.moms).map(function(i2) {
      var m = D.moms[i2];
      return { k: m.k, at: m.at, t: m.t };
    }).filter(function(m) {
      return m.k <= tk;
    });
    out.moments.forEach(function(m) {
      lines.push("لحظة " + m.k + " " + (m.at || "") + ": " + (m.t || ""));
    });
  }
  var n = Object.keys(out.days).length;
  lines.splice(3, 0, "عدد الأيام: " + n);
  return { json: JSON.stringify(out, null, 1), text: lines.join("\n"), days: n };
}
function shareClose(D) {
  var e = D.gid("shareSheet");
  if (e) e.remove();
}
function shareDraw(D) {
  var e = D.gid("shareSheet");
  if (!e) return;
  var all = SHARE_SEC.every(function(x) {
    return D.on[x[0]];
  });
  var h = '<div class="shp" role="dialog" aria-label="مشاركة البيانات"><div class="shh"><b>مشاركة البيانات</b><button type="button" data-act="shareclose" aria-label="إغلاق">✕</button></div><div class="shd">كل اللي اتسجل لحد النهارده ' + D.cmdDigits((/* @__PURE__ */ new Date()).getDate()) + " " + D.MONTHS[(/* @__PURE__ */ new Date()).getMonth()] + '. بتختار تبعته فين بنفسك.</div><button type="button" class="shi" data-act="shareall" aria-pressed="' + all + '"><span class="shk">' + (all ? "✓" : "") + '</span>كل البيانات</button><div class="shs">';
  SHARE_SEC.forEach(function(x) {
    h += '<button type="button" class="shi" data-act="sharetog" data-arg="' + x[0] + '" aria-pressed="' + !!D.on[x[0]] + '"><span class="shk">' + (D.on[x[0]] ? "✓" : "") + "</span>" + x[1] + "</button>";
  });
  h += '</div><button type="button" class="shg" data-act="sharego"' + (SHARE_SEC.some(function(x) {
    return D.on[x[0]];
  }) ? "" : " disabled") + ">مشاركة</button></div>";
  e.innerHTML = h;
}
function shareOpen(D) {
  shareClose(D);
  SHARE_SEC.forEach(function(x) {
    D.on[x[0]] = true;
  });
  var e = document.createElement("div");
  e.id = "shareSheet";
  document.body.appendChild(e);
  shareDraw(D);
}
function shareGo(D) {
  var b = shareBuild(D), tk = D.todayKey(), nm = "yawmi-" + tk;
  var files = [new File([b.text], nm + ".txt", { type: "text/plain" }), new File([b.json], nm + ".json", { type: "application/json" })];
  var done = function() {
    D.toast("تمت المشاركة");
    shareClose(D);
  };
  var dl = function() {
    files.forEach(function(f, i) {
      setTimeout(function() {
        var u = URL.createObjectURL(f), a = document.createElement("a");
        a.href = u;
        a.download = f.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function() {
          URL.revokeObjectURL(u);
        }, 4e3);
      }, i * 400);
    });
    D.toast("نزّلت الملفين");
    shareClose(D);
  };
  try {
    if (navigator.canShare && navigator.canShare({ files })) {
      navigator.share({ files, title: "بيانات الإدارة لحد " + tk }).then(done).catch(function(er) {
        if (er && er.name === "AbortError") return;
        dl();
      });
      return;
    }
  } catch (er) {
  }
  dl();
}

// src/screens/bits.ts
function meter(label, color, valueTxt, pct) {
  const w = Math.max(0, Math.min(100, pct || 0));
  return '<div><div class="meter-h"><span><i class="dot" style="background:var(' + color + ')"></i>' + label + '</span><b class="num">' + valueTxt + '</b></div><div class="track"><span style="width:' + w + "%;background:var(" + color + ')"></span></div></div>';
}
function dayMeters(D, m, d, k) {
  k = k || D.dayKey();
  const g = D.gw(k);
  const done = d.tasks.filter((t) => t.d).length;
  const tTxt = d.tasks.length ? done + " من " + d.tasks.length : "مفيش مهام";
  const tPct = d.tasks.length ? done / d.tasks.length * 100 : 0;
  return '<div class="meters">' + meter("المهام", "--task", tTxt, tPct) + meter("الصلاة", "--pc-pray", D.prayN(d) + " من " + g.pray, Math.min(100, D.prayN(d) / g.pray * 100)) + "</div>";
}

// src/screens/chart.ts
function topRound(x, y, w, h, r) {
  r = Math.min(r, w / 2, h);
  if (h <= 0) return "";
  return "M" + x + " " + (y + h) + "V" + (y + r) + "Q" + x + " " + y + " " + (x + r) + " " + y + "H" + (x + w - r) + "Q" + (x + w) + " " + y + " " + (x + w) + " " + (y + r) + "V" + (y + h) + "Z";
}
function frame(W, H, pt, pb, pr, pl, max, ticks, fmt) {
  var ih = H - pt - pb, s = "";
  ticks.forEach(function(t) {
    var y = pt + ih - t / max * ih;
    s += '<line class="' + (t === 0 ? "base" : "gl") + '" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '"/><text class="ax" x="' + (W - pr + 6) + '" y="' + (y + 4) + '" text-anchor="start">' + fmt(t) + "</text>";
  });
  return s;
}

// src/screens/review.ts
function review(P) {
  function heatReview() {
    var tk = P.todayKey(), st = P.addDays(P.weekStart(tk), -119), c = "", n = 0;
    for (var i = 0; i < 126; i++) {
      var k = P.addDays(st, i);
      if (k > tk) {
        c += '<i style="visibility:hidden"></i>';
        continue;
      }
      var s = P.dsc(k), l = s <= 0 ? 0 : s < 0.34 ? 1 : s < 0.67 ? 2 : s < 1 ? 3 : 4;
      if (l) n++;
      c += '<i title="' + k + '" style="border-radius:3px;background:' + (l ? "color-mix(in srgb,var(--accent) " + l * 25 + "%,transparent)" : "var(--grid)") + (k === tk ? ";outline:1px solid var(--ink2)" : "") + '"></i>';
    }
    return '<div class="card"><div class="yc-hd"><b>خريطة الالتزام</b><span class="num">' + n + ' يوم نشط · 18 أسبوع</span></div><div style="overflow-x:auto;direction:ltr"><div style="display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,14px);grid-auto-columns:14px;gap:3px;width:max-content">' + c + '</div></div><div class="muted" style="font-size:11.5px;margin-top:6px">الصلاة + الورد والأذكار + العادات</div></div>';
  }
  function moodReview() {
    var tk = P.todayKey(), S = [["e", "الطاقة", "--score"], ["m", "المزاج", "--pc"], ["f", "التركيز", "--glow"]], cnt = 0, sv = "";
    var ks = [];
    for (var i = 29; i >= 0; i--) ks.push(P.addDays(tk, -i));
    S.forEach(function(s) {
      var pth = "", pen = false, sum = 0, c = 0;
      ks.forEach(function(k, i2) {
        var v = P.days[k] && P.days[k].rv ? P.days[k].rv[s[0]] : 0;
        if (v >= 1 && v <= 5) {
          pth += (pen ? "L" : "M") + (5 + i2 / 29 * 290).toFixed(1) + " " + (110 - (v - 1) * 25) + " ";
          pen = true;
          sum += v;
          c++;
          cnt++;
        } else pen = false;
      });
      s.push(c ? (sum / c).toFixed(1) : "-");
      sv += '<path d="' + pth + '" fill="none" stroke="var(' + s[2] + ')" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    if (!cnt) return '<div class="card"><div class="yc-hd"><b>الطاقة والمزاج والتركيز</b><span>آخر 30 يوم</span></div><div class="yc-ln">سجّل مراجعة يومك وهيظهر الرسم هنا.</div></div>';
    var g = "";
    for (var j = 1; j <= 5; j++) g += '<line x1="5" x2="295" y1="' + (110 - (j - 1) * 25) + '" y2="' + (110 - (j - 1) * 25) + '" stroke="var(--grid)"/>';
    return '<div class="card"><div class="yc-hd"><b>الطاقة والمزاج والتركيز</b><span>آخر 30 يوم · من 1 لـ 5</span></div><div style="direction:ltr"><svg viewBox="0 0 300 120" width="100%" role="img" aria-label="الطاقة والمزاج والتركيز">' + g + sv + '</svg></div><div class="row" style="gap:12px;margin-top:4px;font-size:12.5px">' + S.map(function(s) {
      return '<span><i class="dot" style="background:var(' + s[2] + ')"></i> ' + s[1] + ' <b class="num">' + s[3] + "</b></span>";
    }).join("") + "</div></div>";
  }
  return { heatReview, moodReview };
}

// src/screens/pray.ts
function pray(P) {
  function prayPage(k, d) {
    return prayPage0(k, d) + (k === P.todayKey() ? P.sleepBox() : "");
  }
  function prayPage0(k, d) {
    var n = P.prayN(d), PT = P.ptimes(k);
    var h = '<div class="card yc-pc"><div class="yc-hd"><b>الصلوات</b><span class="num">' + n + " من 5</span></div>" + P.nextP(k, PT) + '<ul class="list prl">' + P.PR.map(function(p) {
      var on = !!(d.pray && d.pray[p[0]]);
      return '<li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="togglepray" data-arg="' + p[0] + '" aria-label="' + p[1] + '">' + (on ? "✓" : "") + '</button><span class="tx"' + (on ? ' style="color:var(--ink)"' : ' style="color:var(--ink2)"') + ">" + p[1] + '</span><span class="meta num">' + P.pf(PT[p[0]]) + "</span></li>";
    }).join("") + "</ul></div>";
    h += wirdCard(k, d);
    var ws = P.weekStart(k), tot = 0, row = "", wk = [];
    for (var i = 0; i < 7; i++) {
      var dk = P.addDays(ws, i), c = P.prayN(P.getDay(dk));
      tot += c;
      wk.push(dk);
      row += '<button class="dc' + (dk === P.todayKey() ? " today" : "") + '" data-act="openday" data-arg="' + dk + '" aria-pressed="' + (dk === k) + '" aria-label="' + P.longDate(dk) + '"><span class="w">' + P.WDS[i] + '</span><span class="d num">' + c + '</span><span class="bar"><i style="width:' + c / 5 * 100 + '%;background:var(--pc)"></i></span></button>';
    }
    h += '<div class="card yc-pc"><div class="yc-hd"><b>الأسبوع</b><span class="num">' + tot + " من " + (P.elapsedN(wk) || 7) * 5 + ' صلاة</span></div><div class="daysrow">' + row + "</div></div>";
    return h;
  }
  function wirdCard(k, d) {
    var n = P.wdN(d), WRv = P.goals.wr && typeof P.goals.wr === "object" ? P.goals.wr : {}, anyT = false;
    var rows = P.WRD.map(function(w) {
      var on = !!(d.wd && d.wd[w[0]]), tv = WRv[w[0]] || "";
      if (tv) anyT = true;
      return '<li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="togglewd" data-arg="' + w[0] + '" aria-label="' + w[1] + '">' + (on ? "✓" : "") + '</button><button class="tx adhopen" data-act="adhopen" data-arg="' + w[0] + '">' + w[1] + '</button><input type="time" class="wrt' + (tv ? " has" : "") + '" id="wrt-' + w[0] + '" data-wr="' + w[0] + '" value="' + P.esc(tv) + '" step="60" title="وقت التذكير (اختياري)" aria-label="وقت تذكير ' + w[1] + '"></li>';
    }).join("");
    var h = '<div class="card yc-pc"><div class="yc-hd"><b>الورد والأذكار</b><span class="num">' + n + " من " + P.WRD.length + '</span><button class="btn sm adhadd" data-act="adhadd" data-arg="">+ أضف</button></div><ul class="list prl">' + rows + "</ul>" + (anyT ? "" : '<div class="muted" style="font-size:12px;margin-top:6px">حطّ وقت جنب أي ورد يوصلك تذكير بيه</div>') + (P.ui.adhFrom === "card" && P.ui.adhOpen ? adhForm(P.ui.adhSec) : "") + "</div>";
    return h;
  }
  function adhLbl(sec) {
    var L = { am: "أذكار الصباح", pm: "أذكار المساء", sl: "أذكار النوم", quran: "ورد القرآن" };
    return L[sec] || "";
  }
  function adhOwn(sec) {
    var a = P.goals.adh && typeof P.goals.adh === "object" ? P.goals.adh : {};
    return a[sec] && a[sec].length ? a[sec] : [];
  }
  function adhItem(t, s, id) {
    return '<li><div class="adht">' + P.esc(t) + "</div>" + (s ? '<div class="adhs">' + P.esc(s) + "</div>" : "") + (id ? '<div class="adhb"><button class="btn sm" data-act="adhedit" data-arg="' + id + '">تعديل</button><button class="btn sm" data-act="adhdel" data-arg="' + id + '" style="color:var(--danger)">حذف</button></div>' : "") + "</li>";
  }
  /* الأذكار المعتمدة (الصباح/المساء/النوم) بقت قابلة للتعديل والحذف زي اللي هو بيضيفه.
     الهوية بتتاخد من نص الذكر نفسه، فلو الترتيب اتغيّر في نسخة جديدة التعديل يفضل على ذكره.
     adhE = التعديلات (نص/مصدر)، adhD = المعتمدة اللي اتحذفت — والاتنين قابلين للرجوع. */
  function adhHash(t) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(36);
  }
  function adhDefId(x) {
    return "d" + adhHash(String(x.t || ""));
  }
  function adhEdits() {
    return P.goals.adhE && typeof P.goals.adhE === "object" ? P.goals.adhE : {};
  }
  function adhDels() {
    return P.goals.adhD && typeof P.goals.adhD === "object" ? P.goals.adhD : {};
  }
  function adhFindDef(sec, id) {
    var defs = sec === "sl" ? P.ADH.sl : sec === "quran" ? [] : P.ADH.am, out = null;
    defs.forEach(function(x) {
      if (adhDefId(x) === id) out = x;
    });
    return out;
  }
  function adhItemDef(t, s, id, edited, deleted) {
    var body = '<div class="adht"' + (deleted ? ' style="opacity:.5;text-decoration:line-through"' : "") + ">" + P.esc(t) + "</div>" + (s ? '<div class="adhs">' + P.esc(s) + "</div>" : "");
    var b = '<div class="adhb">';
    if (!deleted) {
      b += '<button class="btn sm" data-act="adhedit" data-arg="def:' + id + '">تعديل</button>';
      b += '<button class="btn sm" data-act="adhdel" data-arg="def:' + id + '" style="color:var(--danger)">حذف</button>';
    }
    if (edited || deleted) b += '<button class="btn sm" data-act="adhrestore" data-arg="def:' + id + '">رجّع الأصلي</button>';
    b += "</div>";
    return "<li>" + body + b + "</li>";
  }
  function adhForm(sec) {
    sec = sec || "am";
    var own = adhOwn(sec), ed = null, edDef = null;
    if (P.ui.adhEdit && String(P.ui.adhEdit).indexOf("def:") === 0) {
      edDef = adhFindDef(sec, String(P.ui.adhEdit).slice(4));
      var ov = adhEdits()[String(P.ui.adhEdit).slice(4)] || {};
      if (edDef) ed = { t: ov.t !== void 0 ? ov.t : edDef.t, s: ov.s !== void 0 ? ov.s : edDef.s };
    }
    if (!ed && P.ui.adhEdit) own.forEach(function(x) {
      if (x.id === P.ui.adhEdit) ed = x;
    });
    var h = '<div class="card adhf"><h2>' + (ed ? "تعديل الذكر" : "ذكر جديد") + "</h2>";
    if (!ed) {
      h += '<label class="field-label" for="adhS" style="margin-top:12px;display:block">القسم</label><select id="adhS">' + P.WRD.map(function(w) {
        return '<option value="' + w[0] + '"' + (sec === w[0] ? " selected" : "") + ">" + w[1] + "</option>";
      }).join("") + "</select>";
    }
    h += '<label class="field-label" for="adhT" style="margin-top:12px;display:block">الذكر</label><textarea id="adhT" rows="4" style="width:100%">' + P.esc(ed ? ed.t : "") + "</textarea>";
    if (edDef) h += '<label class="field-label" for="adhSrc" style="margin-top:12px;display:block">المصدر</label><input id="adhSrc" type="text" style="width:100%" value="' + P.esc(ed && ed.s ? ed.s : "") + '">';
    h += '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="adhsave">' + (ed ? "احفظ" : "أضف") + '</button><button class="btn" data-act="adhcancel">إلغاء</button></div></div>';
    return h;
  }
  function adhPage() {
    var sec = P.ui.adhSec || "am";
    var defs = sec === "quran" ? [] : sec === "sl" ? P.ADH.sl : P.ADH.am;
    var own = adhOwn(sec), items = "", ED = adhEdits(), DL = adhDels();
    defs.forEach(function(x) {
      var id = adhDefId(x), ov = ED[id] || null, del = !!DL[id];
      items += adhItemDef(ov && ov.t !== void 0 ? ov.t : x.t, ov && ov.s !== void 0 ? ov.s : x.s, id, !!ov, del);
    });
    own.forEach(function(x) {
      items += adhItem(x.t, "", x.id);
    });
    var h = '<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>' + adhLbl(sec) + "</b></div>";
    h += '<div class="card"><ul class="list adhl">' + (items || '<li><div class="adht adhempty">لسه مفيش هنا</div></li>') + '</ul><div class="row" style="margin-top:12px"><button class="btn primary" data-act="adhadd" data-arg="' + sec + '">+ أضف ذكر</button></div></div>';
    if (!items || P.ui.adhFrom === "page" && P.ui.adhOpen) h += adhForm(sec);
    return h;
  }
  return { prayPage, prayPage0, wirdCard, adhPage };
}

// src/screens/spend.ts
function spend(P) {
  function spendPage(k, d) {
    var ex = d.expenses || [], tot = P.spTotal(d), cat = P.ui.spCat || "transport", by = {};
    ex.forEach(function(x) {
      by[x.c] = P.r2((by[x.c] || 0) + (+x.a || 0));
    });
    var h = '<div class="card"><h2>مصروفات اليوم <small class="num">' + ex.length + ' بند</small></h2><div class="score-head" style="margin-bottom:12px"><div class="big num">' + P.num(tot) + '<small>جنيه</small></div><div class="muted" style="font-size:13px">إجمالي اليوم</div></div>';
    var tg = P.SPC.filter(function(x) {
      return by[x[0]];
    }).map(function(x) {
      return '<span class="tag P.num">' + x[1] + " " + P.num(by[x[0]]) + "</span>";
    }).join("");
    if (tg) h += '<div class="subj-sum" style="margin-top:0">' + tg + "</div>";
    var cash = typeof d.cash === "number" ? d.cash : null, rem = cash === null ? null : P.r2(cash - tot);
    h += '<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:14px"><div class="row" style="align-items:flex-end"><div style="flex:1 1 120px"><label class="field-label" for="spCash">المبلغ اللي معايا</label><input type="text" id="spCash" inputmode="decimal" placeholder="مثلاً 200" value="' + (cash === null ? "" : cash) + '" data-enter="setcash" autocomplete="off"></div><button class="btn primary" data-act="setcash">حفظ</button></div>';
    h += rem === null ? "" : '<div class="score-head" style="margin-top:12px"><div class="big num"' + (rem < 0 ? ' style="color:var(--danger)"' : "") + ">" + (rem < 0 ? "−" : "") + String(Math.abs(rem)) + '<small>جنيه</small></div><div class="muted" style="font-size:13px">' + (rem < 0 ? "عجز عن اللي معاك" : "المتبقي") + "</div></div>";
    h += "</div>";
    h += '</div><div class="card"><h2>سجّل مصروف</h2><div class="row" style="margin-bottom:12px">' + P.SPC.map(function(x) {
      return '<button class="chip" data-act="spcat" data-arg="' + x[0] + '" aria-pressed="' + (cat === x[0]) + '">' + x[1] + "</button>";
    }).join("") + '</div><div class="addmini"><input type="text" id="spAmt" inputmode="decimal" placeholder="المبلغ بالجنيه" aria-label="المبلغ" data-enter="addspend" autocomplete="off"><button class="btn primary" data-act="addspend">أضف</button></div>' + (cat === "other" ? '<div class="addmini" style="margin-top:8px"><input type="text" id="spNote" placeholder="إيه المصروف؟ (اختياري)" aria-label="وصف المصروف" data-enter="addspend" autocomplete="off"></div>' : "") + "</div>";
    h += '<div class="dh">المصروفات المسجلة <span class="num">' + (ex.length || "") + "</span></div>";
    h += ex.length ? P.spGroups(ex) : '<div class="card"><div class="empty">مفيش مصروفات في اليوم ده.</div></div>';
    return h;
  }
  return { spendPage };
}

// src/screens/daypanel.ts
function dayPanel(P) {
  function dayPanel2(k) {
    var d = P.getDay(k), m = P.dayM(k);
    var h = '<div class="panel"><div class="panel-h"><b>' + P.longDate(k) + "</b>";
    h += m.tracked ? '<span><span class="lvl">' + P.lvl(m.score) + '</span> <b class="num" style="margin-inline-start:6px">' + Math.round(m.score) + "%</b></span>" : '<span class="muted" style="font-size:13px">يوم من غير تسجيل</span>';
    h += "</div>" + P.dayMeters(m, d, k);
    var pn = P.prayN(d);
    if (pn) h += '<div class="subj-sum"><span class="tag pray">صلاة ' + pn + " من 5</span></div>";
    var spT = P.spTotal(d);
    if (spT) h += '<div class="subj-sum"><span class="tag" style="background:color-mix(in srgb,var(--spend) 16%,transparent);color:var(--spend)">مصروفات ' + P.num(spT) + " جنيه</span></div>";
    var bk = P.bikeStats(d);
    if (bk.n) h += '<div class="subj-sum"><span class="tag fun">🚲 ' + P.num(bk.km) + " كم" + (bk.m ? " · " + P.hrs(bk.m) : "") + "</span></div>";
    h += '<div class="panel-foot"><span class="muted" style="font-size:13px">' + (d.notes.length ? d.notes.length + " ملاحظات" : "مفيش ملاحظات") + '</span><button class="btn sm" data-act="openday" data-arg="' + k + '">عرض اليوم</button></div></div>';
    return h;
  }
  return { dayPanel: dayPanel2 };
}

// src/screens/dayview.ts
function dayView(P) {
  function dayView2() {
    var k = P.ui.dayKey, d = P.getDay(k), m = P.dayM(k), isToday = k === P.todayKey();
    var h = "";
    h += '<div class="card"><div class="datenav">' + '<button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">›</button>'.replace("dnext", "dprev") + '<div class="t"><b>' + P.longDate(k) + "</b><span>" + (isToday ? "النهارده" : "") + '&nbsp;</span></div><button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">‹</button></div>' + (isToday ? "" : '<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="dtoday">ارجع للنهارده</button></div>') + "</div>";
    var hNav = h;
    h = "";
    hNav += '<button class="card cmdbar" data-act="cmdopen" aria-label="أوامر الإدارة"><span class="cb-i" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.3-3.3A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 11.5h.1m3.4 0h.1m3.4 0h.1"/></svg></span><span class="cb-t">اكتبلي أمرك… «بكره ٥ العصر دكتور»</span></button>';
    var sc = m.tracked ? Math.round(m.score) : 0;
    h += '<div class="card"><div class="score-head"><div class="big num">' + sc + '<small>%</small></div><div><div class="lvl">' + (m.tracked ? P.lvl(m.score) : "لسه ما بدأتش") + '</div><div class="muted" style="font-size:13px;margin-top:4px">درجة اليوم (مهام + صلاة)</div></div></div>' + P.dayMeters(m, d) + "</div>";
    var pSum = h;
    h = "";
    var yk = P.addDays(k, -1), yUndone = P.getDay(yk).tasks.filter(function(t) {
      return !t.d && !t.mv && !d.tasks.some(function(x) {
        return x.t === t.t;
      });
    });
    var done = d.tasks.filter(function(t) {
      return t.d;
    }).length, total = d.tasks.length;
    function tkTime(t) {
      return t.c || t.a || t.z || 0;
    }
    var tl = d.tasks.map(function(t, i) {
      return { t, i };
    }).sort(function(a, b) {
      return tkTime(a.t) - tkTime(b.t) || a.i - b.i;
    });
    var notes = d.notes.slice().sort(function(a, b) {
      return a.at < b.at ? -1 : a.at > b.at ? 1 : 0;
    });
    function mcard(id, title, count, pv, bar2) {
      return '<button class="card mcard" data-act="openpage" data-arg="' + id + '"><span class="mc-h"><span class="fold-t"><b>' + title + '</b><small class="num">' + count + '</small></span><i class="chev" aria-hidden="true">‹</i></span>' + (bar2 || "") + '<span class="fold-pv">' + pv + "</span></button>";
    }
    var nx = tl.filter(function(x) {
      return !x.t.d;
    })[0], ln = notes.length ? notes[notes.length - 1] : null;
    h = mcard(
      "tasks",
      "المهام",
      total ? done + " من " + total : "مفيش مهام",
      total ? nx ? "التالي: " + P.esc(nx.t.t) : "كل المهام خلصت" : "اضغط عشان تضيف مهمة",
      total ? '<span class="track" style="display:block;margin-top:12px"><span style="width:' + done / total * 100 + '%;background:var(--task)"></span></span>' : ""
    ) + mcard("notes", "ملاحظات اليوم", notes.length ? notes.length + " ملاحظة" : "مفيش ملاحظات", ln ? '<span class="num">' + ln.at + "</span> · " + P.esc(ln.t.length > 80 ? ln.t.slice(0, 80) + "…" : ln.t) : "اكتب ملاحظة");
    function pageHead(title, sub) {
      return '<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>' + title + "</b></div>";
    }
    var tasksPage = pageHead("المهام", total ? done + " من " + total : "") + '<div class="pg" style="--pc:var(--task)"><div class="card"><div class="addmini"><textarea id="tkTx" rows="1" placeholder="اكتب مهمة جديدة" aria-label="المهمة" data-enter="addtask"></textarea><input type="time" id="tkRm" aria-label="وقت التنبيه" title="وقت التنبيه (اختياري)"><button class="btn primary" data-act="addtask">أضف</button></div>' + (yUndone.length ? '<div style="margin:10px 0 2px"><button class="btn sm" data-act="carry">رحّل ' + yUndone.length + " من امبارح</button></div>" : "");
    tasksPage += "</div>";
    if (total) {
      tasksPage += '<div class="card tkl">' + tl.map(function(o) {
        var t = o.t, bits = [], open = P.ui.tkMenu === t.id;
        if (t.a && t.z) {
          var tdur = t.z - t.a, t1 = P.clock(t.a), t2 = P.clock(t.z);
          /* سيشن قصير: الوقتين بيبقوا نفس الدقيقة، فالنطاق لوحده بيبان كأنه صفر */
          if (tdur < 6e4) bits.push(t1 === t2 ? "أقل من دقيقة" : "من " + t1 + " ← " + t2);
          else bits.push("من " + t1 + " ← " + t2 + " · " + P.dur(tdur));
        }
        else if (t.z) bits.push("إلى " + P.clock(t.z));
        else if (t.a) bits.push("من " + P.clock(t.a));
        if (t.r) bits.push("⏰ " + P.esc(t.r));
        if (t.fr) bits.push("↪ " + P.shortD(t.fr));
        return '<div class="tkr' + (t.d ? " done" : "") + '"><button class="tkc" role="checkbox" aria-checked="' + !!t.d + '" data-act="toggletask" data-arg="' + t.id + '" aria-label="تمت">' + (t.d ? "✓" : "") + '</button><span class="tki" aria-hidden="true">' + P.taskIcon(t.t) + '</span><div class="tkt" data-act="edit" data-arg="task:' + t.id + '" role="button" aria-label="تعديل"><span class="tt">' + P.esc(t.t) + "</span>" + (bits.length ? '<small class="num">' + bits.join(" · ") + "</small>" : "") + '</div><div class="tkm">' + (open ? '<button class="tkb' + (t.a && !t.d ? " on" : "") + '" data-act="starttask" data-arg="' + t.id + '" aria-label="ابدأ المهمة">▶</button><button class="tkb" data-act="edit" data-arg="task:' + t.id + '" aria-label="تعديل">✎</button><button class="tkb" data-act="deltask" data-arg="' + t.id + '" aria-label="احذف">×</button>' : "") + '<button class="tkb" data-act="tkmenu" data-arg="' + t.id + '" aria-label="المزيد" aria-expanded="' + open + '">⋯</button></div></div>';
      }).join("") + "</div>";
    } else tasksPage += '<div class="card"><div class="empty">مفيش مهام لليوم ده.</div></div>';
    tasksPage += "</div>";
    var notesPage = pageHead("الملاحظات", notes.length ? notes.length + " ملاحظة" : "") + '<div class="pg" style="--pc:var(--task)"><div class="card"><div class="addmini"><textarea id="ntTx" rows="1" placeholder="اكتب ملاحظة" aria-label="ملاحظة" data-enter="addnote"></textarea><button class="btn primary" data-act="addnote">سجّل</button></div></div>';
    if (notes.length) notesPage += notes.map(function(n) {
      return '<div class="card ic"><ul class="list nt"><li class="ni"><span class="notetime num">' + n.at + '</span><span class="tx" style="white-space:pre-wrap">' + P.esc(n.t) + '</span><span class="mact"><button class="x" data-act="edit" data-arg="note:' + n.id + '" aria-label="تعديل">✎</button><button class="x" data-act="delnote" data-arg="' + n.id + '" aria-label="احذف">×</button></span></li></ul></div>';
    }).join("");
    else notesPage += '<div class="card"><div class="empty">مفيش ملاحظات لسه.</div></div>';
    notesPage += "</div>";
    if (P.ui.page === "tasks") return tasksPage;
    if (P.ui.page === "notes") return notesPage;
    var pTasks = h, pFun = P.funCard(k, d), pg = P.ui.dsub || "pray", own = P.ui.tab === "spend" || P.ui.tab === "moments" || P.ui.tab === "fun";
    if (own) pg = P.ui.tab;
    var PG = [["pray", "الصلاة", "--pc-pray"], ["tasks", "المهام والملاحظات", "--task"], ["habits", P.cgIn(k) ? "العادات والأهداف" : "العادات", "--camp"], ["rv", "مراجعة اليوم", "--camp"], ["wr", "مراجعة الأسبوع", "--camp"]];
    var HID = { fun: ["الرحلات", "--fun"], carry: ["متراكمة", "--task"], moments: ["لحظات مثيرة", "--log"], spend: ["المصروفات", "--spend"] };
    if (pg === "cgoals") pg = "habits";
    if (pg === "quick") pg = "pray";
    if (HID[pg]) PG.push([pg, HID[pg][0], HID[pg][1]]);
    var bar = '<div class="subtabs" role="tablist" aria-label="أقسام اليوم">' + PG.map(function(x) {
      return '<button role="tab" style="--c:var(' + x[2] + ')" data-act="dsub" data-arg="' + x[0] + '" aria-selected="' + (pg === x[0]) + '">' + x[1] + "</button>";
    }).join("") + "</div>";
    var body = pg === "wr" ? P.weekPage(k) : pg === "habits" ? P.habitsPage(k, d) : pg === "rv" ? P.rvPage(k, d) : pg === "tasks" ? pSum + P.carryLink() + pTasks : pg === "carry" ? P.carryPage() : pg === "cgoals" ? P.cgPage(k, d) : pg === "fun" ? pFun : pg === "moments" ? P.momPage(k) : pg === "spend" ? P.spendPage(k, d) : P.prayPage(k, d);
    var pcol = pg === "habits" || pg === "rv" || pg === "wr" ? "--camp" : pg === "tasks" || pg === "carry" ? "--task" : pg === "cgoals" ? "--camp" : pg === "fun" ? "--fun" : pg === "moments" ? "--log" : pg === "spend" ? "--spend" : "--pc-pray";
    if (own) return hNav + '<div class="pgh"><b style="color:var(' + pcol + ')">' + HID[pg][0] + '</b></div><div class="pg" style="--pc:var(' + pcol + ')">' + body + "</div>";
    return hNav + bar + '<div class="pg" style="--pc:var(' + pcol + ')">' + body + "</div>";
  }
  return { dayView: dayView2 };
}

// src/screens/monthview.ts
function monthView(P) {
  function monthView2() {
    var y = P.ui.mY, m = P.ui.mM, weeks = P.monthWeeks(y, m), tk = P.todayKey();
    var h = '<div class="card"><div class="datenav"><button class="icon-btn" data-act="mprev" aria-label="الشهر اللي قبله">›</button><div class="t"><b>' + P.MONTHS[m] + " " + y + "</b><span>" + P.daysIn(y, m) + " يوم · " + weeks.length + ' أسابيع</span></div><button class="icon-btn" data-act="mnext" aria-label="الشهر اللي بعده">‹</button></div>' + (y !== (/* @__PURE__ */ new Date()).getFullYear() || m !== (/* @__PURE__ */ new Date()).getMonth() ? '<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="mtoday">ارجع لشهر النهارده</button></div>' : "") + '<div style="text-align:center;margin-top:10px"><button class="btn sm" data-act="mstats">إحصائيات الشهر ›</button></div></div>';
    weeks.forEach(function(ws, wi) {
      var keys = [];
      for (var j = 0; j < 7; j++) keys.push(P.addDays(ws, j));
      var W = P.agg(keys), selK = P.ui.sel[ws];
      if (!selK && keys.indexOf(tk) >= 0) selK = tk;
      h += '<section class="week" aria-label="الأسبوع ' + (wi + 1) + '"><div class="week-h"><b>الأسبوع ' + (wi + 1) + ' <span class="num">· ' + P.rangeLabel(keys[0], keys[6]) + '</span></b><span class="num">' + (W.avg == null ? "لسه" : Math.round(W.avg) + "%") + (W.bikeKm ? " · 🚲 " + P.num(W.bikeKm) + " كم" : "") + '</span></div><div class="daysrow">';
      keys.forEach(function(dk, di) {
        var dm = P.dayM(dk), inM = P.monthOf(dk) === m;
        h += '<button class="dc' + (inM ? "" : " off") + (dk === tk ? " today" : "") + '" data-act="selday" data-arg="' + dk + '" data-wk="' + ws + '" aria-pressed="' + (dk === selK) + '" aria-label="' + P.longDate(dk) + '"><span class="w">' + P.WDS[di] + '</span><span class="d num">' + P.dayNum(dk) + '</span><span class="bar"><i style="width:' + (dm.tracked ? Math.round(dm.score) : 0) + '%"></i></span></button>';
      });
      h += "</div>";
      if (selK) h += P.dayPanel(selK);
      else h += '<div class="empty" style="margin-top:10px">اختار يوم</div>';
      h += "</section>";
    });
    return h;
  }
  function evalKeys(anchor, mode) {
    if (mode === "day") return [anchor];
    if (mode === "year") return P.periodKeys("year", anchor);
    var out = [];
    if (mode === "week") {
      var s = P.weekStart(anchor);
      for (var i = 0; i < 7; i++) out.push(P.addDays(s, i));
    } else {
      var d = P.parse(anchor), y = d.getFullYear(), m = d.getMonth();
      for (var j = 1; j <= P.daysIn(y, m); j++) out.push(y + "-" + P.p2(m + 1) + "-" + P.p2(j));
    }
    return out;
  }
  function shiftAnchor(anchor, mode, dir) {
    if (mode === "day") return P.addDays(anchor, dir);
    if (mode === "week") return P.addDays(anchor, 7 * dir);
    if (mode === "year") return +anchor.slice(0, 4) + dir + "-01-01";
    var d = P.parse(anchor);
    d.setDate(1);
    d.setMonth(d.getMonth() + dir);
    return P.key(d);
  }
  return { monthView: monthView2, evalKeys, shiftAnchor };
}

// src/screens/carry.ts
function carry(P) {
  function carryLink() {
    var n = P.carryList().length;
    return n ? '<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><span>فيه <b class="num">' + n + '</b> مهمة متراكمة من أيام فاتت</span><button class="btn sm primary" data-act="gocarry">افتحها</button></div></div>' : "";
  }
  function carryMove(k, id, to) {
    var d = P.editDay(k), td = P.editDay(to || P.todayKey()), n = 0;
    d.tasks.forEach(function(t) {
      if (t.mv || t.d || id && t.id !== id) return;
      t.mv = true;
      n++;
      if (!td.tasks.some(function(x) {
        return x.t === t.t;
      })) td.tasks.push({ id: P.uid(), t: t.t, k: t.k || "other", d: false, c: Date.now(), r: null, fr: k });
    });
    return n;
  }
  function carryPage() {
    var L = P.carryList(), h = '<div class="card"><h2>مهام متراكمة' + (L.length ? ' <small class="num">' + L.length + "</small>" : "") + "</h2>";
    if (!L.length) return h + '<div class="empty">مفيش مهام متراكمة. كله اتنفذ أو اترحّل ✓</div></div>';
    h += '<div class="row" style="gap:8px;margin:6px 0 4px"><button class="btn sm primary" data-act="cmvall">رحّل الكل لليوم</button></div>';
    var by = {};
    L.forEach(function(o) {
      (by[o.k] = by[o.k] || []).push(o.t);
    });
    Object.keys(by).sort().reverse().forEach(function(k) {
      h += '<div class="muted" style="font-size:13px;margin:14px 0 4px">' + P.longDate(k) + '</div><ul class="list tk">' + by[k].map(function(t) {
        var a = k + "|" + t.id;
        return '<li><button class="check" role="checkbox" aria-checked="false" data-act="ctoggle" data-arg="' + a + '" aria-label="تمت"></button><span class="tx"><span class="tt">' + P.esc(t.t) + '</span></span><button class="x ed" data-act="cmv" data-arg="' + a + '" aria-label="رحّلها لليوم" title="رحّلها لليوم">↪</button><button class="x" data-act="cdel" data-arg="' + a + '" aria-label="احذف">×</button></li>';
      }).join("") + "</ul>";
    });
    return h + "</div>";
  }
  function carryReview(keys, mode) {
    var tot = 0, und = 0, open = 0, mvd = 0, grp = {}, ord = [];
    keys.forEach(function(k) {
      var d = P.days[k];
      if (!d) return;
      var g = mode === "month" ? P.weekStart(k) : mode === "year" ? k.slice(0, 7) : k, u = 0;
      d.tasks.forEach(function(t) {
        if (t.fr) return;
        tot++;
        if (!t.d) {
          und++;
          u++;
          if (t.mv) mvd++;
          else open++;
        }
      });
      if (!(g in grp)) {
        grp[g] = 0;
        ord.push(g);
      }
      grp[g] += u;
    });
    if (!und) return "";
    var mx = 0;
    ord.forEach(function(g) {
      mx = Math.max(mx, grp[g]);
    });
    var lab = function(g) {
      return mode === "month" ? P.rangeLabel(g, P.addDays(g, 6)) : mode === "year" ? P.MONTHS[+g.slice(5, 7) - 1] : P.shortD(g);
    };
    var op = !!P.ui.carryOpen;
    var h = '<div class="card"><button class="fold" data-act="carrytog" aria-expanded="' + op + '" style="padding:0"><span class="fold-t"><b>المهام المتراكمة</b><small class="num">' + und + " من " + tot + " · اتأجّلت " + mvd + " · لسه مفتوحة " + open + '</small></span><i class="chev' + (op ? " open" : "") + '">‹</i></button>';
    if (op && mode !== "day" && ord.length > 1) h += ord.map(function(g) {
      return P.meter(lab(g), "--task", grp[g] + " مهمة", mx ? grp[g] / mx * 100 : 0);
    }).join("");
    if (op) {
      var ks = keys.filter(function(k) {
        return P.days[k] && P.days[k].tasks.some(function(t) {
          return !t.fr && !t.d;
        });
      }).sort();
      h += '<div style="margin-top:12px">' + ks.map(function(k) {
        return '<div class="dh">' + P.longDate(k) + '</div><ul class="list">' + P.days[k].tasks.filter(function(t) {
          return !t.fr && !t.d;
        }).map(function(t) {
          var a2 = k + "|" + t.id;
          return '<li><span class="tx"><span class="tt">' + P.esc(t.t) + '</span></span><span class="tag">' + (t.mv ? "اتأجّلت" : "مفتوحة") + "</span>" + (t.mv ? "" : '<button class="x ed" data-act="cmv" data-arg="' + a2 + '" aria-label="رحّلها لليوم" title="رحّلها لليوم">↪</button>') + '<button class="x" data-act="cdel" data-arg="' + a2 + '" aria-label="احذف">×</button></li>';
        }).join("") + "</ul>";
      }).join("") + "</div>";
    }
    return h + "</div>";
  }
  return { carryLink, carryMove, carryPage, carryReview };
}

// src/screens/sleep.ts
function sleep(P) {
  function openSleep() {
    var tk = P.todayKey(), last = null;
    [P.addDays(tk, -2), P.addDays(tk, -1), tk].forEach(function(k) {
      var d = P.days[k];
      if (!d) return;
      (d.ev || []).forEach(function(e) {
        if ((e.k === "sleep" || e.k === "wake") && (!last || e.at > last.at)) last = e;
      });
    });
    return last && last.k === "sleep" ? { e: last } : null;
  }
  function slTxt(o) {
    var st = o.e.at + 36e5, n = Date.now();
    return n < st ? "الحساب يبدأ بعد " + P.dur(st - n) : P.dur(n - st);
  }
  function sleepBox() {
    var o = openSleep();
    if (o) return '<div class="card slp"><div class="slr"><div><b>نهاية اليوم</b><small class="num">نايم · ضغطت ' + P.clock(o.e.at) + " · الحساب من " + P.clock(o.e.at + 36e5) + '</small></div><span class="num" id="slT">' + slTxt(o) + '</span></div><button class="btn sm primary" data-act="wakeup">صحيت</button></div>';
    return '<div class="card slp"><div class="slr"><div><b>نهاية اليوم</b></div></div><button class="btn sm primary" data-act="sleepgo">هنام</button></div>';
  }
  function sleepTot(keys) {
    var tk = P.todayKey(), t = 0, n = 0;
    keys.forEach(function(k) {
      if (k > tk) return;
      var d = P.days[k];
      if (!d) return;
      (d.ev || []).forEach(function(e) {
        if (e.k === "wake" && e.dur > 0) {
          t += e.dur;
          n++;
        }
      });
    });
    return { t, n };
  }
  function sleepReview(keys, pkeys, mode) {
    var S = sleepTot(keys), P2 = sleepTot(pkeys);
    if (!S.n) return '<div class="card"><div class="yc-hd"><b>النوم</b><span>مفيش نوم متسجل في الفترة دي</span></div></div>';
    var av = S.t / S.n, d = "";
    if (P2.n && mode !== "day") {
      var df = av - P2.t / P2.n;
      if (Math.abs(df) >= 6e4) d = ' · <span class="delta ' + (df > 0 ? "up" : "down") + '">' + (df > 0 ? "+" : "−") + P2.dur(Math.abs(df)) + "</span>";
    }
    return '<div class="card"><div class="yc-hd"><b>النوم</b><span class="num">' + S.n + ' ليلة</span></div><div class="yc-ln num">إجمالي <b>' + P2.dur(S.t) + "</b>" + (mode === "day" ? "" : " · متوسط الليلة <b>" + P2.dur(av) + "</b>" + d) + "</div></div>";
  }
  return { openSleep, slTxt, sleepBox, sleepTot, sleepReview };
}

// src/screens/campview.ts
function campView(P) {
  function campStatsCard(Z, len) {
    var row = function(l, v) {
      return v == null ? "" : '<li><span class="tx">' + l + '</span><span class="meta num" style="font-size:16px;color:var(--ink)">' + v + "</span></li>";
    };
    var evs = "";
    var gr = Z.g && Z.g.length ? row("أهداف المعسكر (نسبة التنفيذ)", Z.gp + "%") + Z.g.map(function(g) {
      return row("· " + P.esc(g.t), g.x + " من " + g.n + " يوم");
    }).join("") : "";
    var rows = row("الأيام المسجلة", Z.tr + " من " + len) + row("متوسط درجة اليوم", Z.avg == null ? null : Z.avg + "%") + row("المهام", Z.total ? Z.done + " من " + Z.total : null) + row("الصلوات", Z.pray + " (" + Math.round(Z.pray / len * 10) / 10 + " في اليوم)") + gr + row("متوسط الطاقة", Z.e == null ? null : Z.e + " / 5") + row("متوسط المزاج", Z.m == null ? null : Z.m + " / 5") + row("متوسط التركيز", Z.f == null ? null : Z.f + " / 5") + row("التزام العادات", Z.hp == null ? null : Z.hp + "%") + row("المصروفات", Z.spend ? Z.spend + " ج" : null) + row("الرحلات", Z.bikeKm ? Z.bikeKm + " كم" : null) + row("أحسن يوم", Z.best ? P.longDate(Z.best) : null) + row("أضعف يوم", Z.worst && Z.worst !== Z.best ? P.longDate(Z.worst) : null);
    return '<div class="card"><h2>إحصائيات المعسكر</h2><div class="muted" style="font-size:13px;margin-bottom:6px">كل اللي حصل في أيام المعسكر: المهام والصلاة والعادات والمراجعة والصرف وغيرهم.</div><ul class="list">' + rows + "</ul>" + (evs ? '<div class="subj-sum" style="margin-top:12px">' + evs + "</div>" : "") + "</div>";
  }
  function campView2() {
    var ci = P.campInfo(), c = P.goals.camp, h = '<div class="pg" style="--pc:var(--camp)">' + campCard();
    if (ci) {
      var len = Math.min(ci.n, +c.d);
      h += campStatsCard(P.campSum(c, len), len);
      if (ci.n > c.d) h += '<div class="card"><div class="muted">مدة المعسكر خلّصت. اضغط "إنهاء المعسكر" عشان نتيجته تتحفظ في السجل.</div></div>';
    }
    var hist = P.goals.camps || [];
    h += '<div class="card"><h2>معسكرات فاتت <small class="num">' + hist.length + "</small></h2>";
    if (!hist.length) h += '<div class="empty">لما تنهي معسكر هتتحفظ نتيجته هنا.</div>';
    else h += '<ul class="list">' + hist.map(function(x, i) {
      return { x, i };
    }).reverse().map(function(o) {
      var x = o.x;
      return '<li style="display:block"><div class="row" style="justify-content:space-between"><b>' + P.esc(x.n || "معسكر") + '</b><button class="x" data-act="delcamp" data-arg="' + o.i + '" aria-label="احذف">×</button></div><div class="muted num" style="font-size:13px">' + P.shortD(x.s) + " ← " + P.shortD(x.e) + " · " + x.len + " من " + x.d + " يوم · تقدّم الهدف " + (x.p || 0) + "%</div>" + (x.t ? '<div style="font-size:14px">' + P.esc(x.t) + "</div>" : "") + (x.z && x.z.g && x.z.g.length ? '<div class="muted" style="font-size:13px;margin-top:4px">' + x.z.g.map(function(g) {
        return P.esc(g.t) + " " + g.x + "/" + g.n;
      }).join(" · ") + "</div>" : "") + '<div class="muted num" style="font-size:13px;margin-top:4px">' + P.campSumLine(x.z, x.len) + "</div></li>";
    }).join("") + "</ul>";
    return h + "</div></div>";
  }
  function campCard() {
    var ci = P.campInfo(), c = P.goals.camp || {};
    if (!ci) return '<div class="card"><h2>معسكر مغلق</h2><label class="field-label" for="cmN">اسم المعسكر</label><input type="text" id="cmN" value="' + P.esc(P.dr().n) + '" placeholder="اسم المعسكر" autocomplete="off"><label class="field-label" for="cmD" style="margin-top:10px;display:block">عدد الأيام</label><input type="text" id="cmD" inputmode="numeric" value="' + P.esc(P.dr().d) + '" placeholder="90" autocomplete="off"><label class="field-label" for="cmT" style="margin-top:10px;display:block">الهدف الكبير</label><input type="text" id="cmT" value="' + P.esc(P.dr().t) + '" placeholder="الهدف اللي داخل عشانه" autocomplete="off">' + P.cmDraftGoals() + '<label class="field-label" for="cmR" style="margin-top:10px;display:block">تذكير يومي (اختياري)</label><input type="time" id="cmR" value="' + P.esc(P.dr().r) + '"><div style="margin-top:12px"><button class="btn primary" data-act="campstart">ابدأ المعسكر</button></div></div>';
    var pct = Math.min(100, Math.round(ci.n / c.d * 100)), pr = P.campProg(c);
    function bar(v, col) {
      return '<span class="track" style="display:block;margin:6px 0 14px"><span style="width:' + v + "%;background:" + col + '"></span></span>';
    }
    return '<div class="card"><h2>' + P.esc(c.n || "المعسكر") + ' <small class="num">يوم ' + Math.min(ci.n, c.d) + " من " + c.d + "</small></h2>" + (c.t ? '<div style="font-size:16px;margin-bottom:12px">' + P.esc(c.t) + "</div>" : "") + '<div class="muted num" style="font-size:13px">الوقت ' + pct + "% · فاضل " + ci.left + " يوم</div>" + bar(pct, "var(--camp)") + '<div class="muted num" style="font-size:13px">تقدم الهدف ' + pr + "%</div>" + bar(pr, "var(--pc-pray)") + '<div class="row" style="gap:8px;align-items:center;margin-bottom:12px"><label class="field-label" for="cmRt" style="margin:0">⏰ تذكير يومي</label><input type="time" id="cmRt" value="' + P.esc(c.r || "") + '" style="flex:0 0 110px"></div>' + (function() {
      var g = c.gs || [], td = P.days[P.todayKey()] || {};
      return '<div class="field-label" style="margin:4px 0 6px">أهداف المعسكر (لكل يوم)' + (g.length ? ' <small class="num">' + pr + "%</small>" : "") + "</div>" + (g.length ? '<ul class="list tk">' + g.map(function(x) {
        var q = P.campGStat(c, x), on = !!(td.cg && td.cg[x.id]);
        return '<li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="campgt" data-arg="' + x.id + '" aria-label="تم النهارده">' + (on ? "✓" : "") + '</button><span class="tx">' + P.esc(x.t) + '<small class="num muted"> ' + q.t + " من " + q.n + ' يوم</small></span><button class="x" data-act="campgx" data-arg="' + x.id + '" aria-label="احذف">×</button></li>';
      }).join("") + '</ul><div class="muted" style="font-size:12px;margin-bottom:6px">العلامة بتعلّم النهارده بس. باقي الأيام من تاب اليوم ← أهداف المعسكر.</div>' : '<div class="muted" style="font-size:13px;margin-bottom:6px">ضيف أهداف، وكل يوم من أيام المعسكر هتعلّمها من تاب اليوم.</div>') + '<div class="addmini" style="margin-bottom:12px"><input type="text" id="cmGn" placeholder="هدف جديد في المعسكر" aria-label="هدف المعسكر" data-enter="campgadd" autocomplete="off"><button class="btn primary" data-act="campgadd">أضف</button></div>';
    })() + '<div class="row" style="gap:8px">' + (c.gs && c.gs.length ? "" : '<button class="btn sm" data-act="campp" data-arg="-10">−10%</button><button class="btn sm" data-act="campp" data-arg="10">+10%</button>') + '<button class="btn sm" data-act="campend">إنهاء المعسكر</button></div></div>';
  }
  return { campStatsCard, campView: campView2, campCard };
}

// src/data/habits.ts
function habits(P) {
  function habLv(x) {
    return (x.lv || []).map(function(l) {
      return typeof l === "string" ? { n: l, d: 14 } : { n: l.n, d: Math.max(1, +l.d || 14) };
    });
  }
  function habStage(x) {
    var L = habLv(x);
    if (!L.length) return null;
    var T = habStreak(x.id), cum = 0, i;
    for (i = 0; i < L.length; i++) {
      if (T < cum + L[i].d) return { i, L, T, in: T - cum, left: cum + L[i].d - T, done: false, total: L.reduce(function(a, b) {
        return a + b.d;
      }, 0) };
      cum += L[i].d;
    }
    return { i: L.length - 1, L, T, in: L[L.length - 1].d, left: 0, done: true, total: cum };
  }
  function habStreak(id) {
    var x = (P.goals.habs || []).filter(function(h) {
      return h.id === id;
    })[0];
    if (!x) return 0;
    var n = 0;
    Object.keys(P.days).forEach(function(k) {
      if (habDone(x, k)) n++;
    });
    return n;
  }
  function habEnd(x) {
    return !x.perm && x.s && x.n ? P.addDays(x.s, x.n - 1) : null;
  }
  function habActive(x, k) {
    if (x.s && k < x.s) return false;
    var e = habEnd(x);
    return !(e && k > e);
  }
  function habDone(x, k) {
    var d = P.days[k];
    return !!(d && d.hb && d.hb[x.id]) && habActive(x, k);
  }
  function habBest(x) {
    var ks = Object.keys(P.days).filter(function(k) {
      return habDone(x, k);
    }).sort(), b = 0, c = 0, prev = null;
    ks.forEach(function(k) {
      c = prev && P.addDays(prev, 1) === k ? c + 1 : 1;
      if (c > b) b = c;
      prev = k;
    });
    return b;
  }
  function hab30(x) {
    var n = 0, tk = P.todayKey();
    for (var i = 0; i < 30; i++) if (habDone(x, P.addDays(tk, -i))) n++;
    return n;
  }
  function habCur(x) {
    var tk = P.todayKey(), k = tk, n = 0;
    if (!habDone(x, k)) k = P.addDays(k, -1);
    while (habDone(x, k) && n < 4e3) {
      n++;
      k = P.addDays(k, -1);
    }
    return n;
  }
  return { habLv, habStage, habStreak, habEnd, habActive, habDone, habBest, hab30, habCur };
}

// src/data/campstats.ts
function campStats(P) {
  function campStats2(keys) {
    var tk = P.todayKey(), ks = keys.filter(function(x) {
      return x <= tk;
    }), hb = P.goals.habs || [];
    var s = { n: ks.length, e: [], m: [], f: [], best: null, worst: null, hd: 0, ev: {} };
    ks.forEach(function(x) {
      var d = P.days[x];
      if (!d) return;
      var r = d.rv || {};
      if (r.e) s.e.push(r.e);
      if (r.m) s.m.push(r.m);
      if (r.f) s.f.push(r.f);
      if (r.e && r.m && r.f) {
        var sc = r.e + r.m + r.f;
        if (!s.best || sc > s.best.sc) s.best = { k: x, sc };
        if (!s.worst || sc < s.worst.sc) s.worst = { k: x, sc };
      }
      hb.forEach(function(h) {
        if (P.habActive(h, x) && d.hb && d.hb[h.id]) s.hd++;
      });
      (d.ev || []).forEach(function(e) {
        s.ev[e.k] = (s.ev[e.k] || 0) + 1;
      });
    });
    var ha = 0;
    ks.forEach(function(x) {
      ha += hb.filter(function(h) {
        return P.habActive(h, x);
      }).length;
    });
    s.hp = ha ? Math.round(s.hd / ha * 100) : null;
    return s;
  }
  function avgA(a) {
    return a.length ? Math.round(a.reduce(function(x, y) {
      return x + y;
    }, 0) / a.length * 10) / 10 : null;
  }
  function campReview(keys, pkeys, mode) {
    if (mode !== "week" && mode !== "month") return "";
    var S = campStats2(keys), Pv = campStats2(pkeys);
    function row(l, a, b, suf) {
      if (a === null) return "";
      var dl = b === null ? 0 : a - b, ds = Math.abs(dl) < 0.05 ? "" : '<small class="num" style="color:var(' + (dl > 0 ? "--pc-pray" : "--danger") + ')">' + (dl > 0 ? "+" : "−") + Math.abs(Math.round(dl * 10) / 10) + "</small>";
      return '<li><span class="tx">' + l + "</span>" + ds + '<span class="meta num" style="font-size:16px;color:var(--ink)">' + a + (suf || "") + "</span></li>";
    }
    var rows = row("متوسط الطاقة", avgA(S.e), avgA(Pv.e), " / 5") + row("متوسط المزاج", avgA(S.m), avgA(Pv.m), " / 5") + row("متوسط التركيز", avgA(S.f), avgA(Pv.f), " / 5") + row("التزام العادات", S.hp, Pv.hp, "%");
    var evs = P.EVT.filter(function(x) {
      return S.ev[x[0]];
    }).map(function(x) {
      return '<span class="tag num">' + x[1] + " " + S.ev[x[0]] + "</span>";
    }).join("");
    if (!rows && !evs) return '<div class="card"><h2>مراجعة المعسكر</h2><div class="empty">سجّل مراجعة يومك وعاداتك وهتظهر هنا مراجعة تلقائية.</div></div>';
    var notes = [];
    if (S.best) notes.push("أحسن يوم: " + P.longDate(S.best.k));
    if (S.worst && S.best && S.worst.k !== S.best.k) notes.push("أضعف يوم: " + P.longDate(S.worst.k));
    var ca = avgA(S.e.concat(S.m, S.f)), cp = avgA(Pv.e.concat(Pv.m, Pv.f)), vd = "";
    if (ca !== null && cp !== null) vd = ca > cp + 0.1 ? "أداؤك أحسن من الفترة اللي فاتت." : ca < cp - 0.1 ? "أداؤك أقل من الفترة اللي فاتت." : "أداؤك ثابت مقارنة بالفترة اللي فاتت.";
    if (S.hp !== null && S.hp < 50) vd += (vd ? " " : "") + "التزام العادات أقل من 50%، قلّل العادات أو ركّز على اتنين.";
    return '<div class="card"><h2>مراجعة المعسكر</h2><ul class="list">' + rows + "</ul>" + (evs ? '<div class="subj-sum" style="margin-top:12px">' + evs + "</div>" : "") + (notes.length ? '<p class="muted" style="font-size:13px;margin:12px 0 0">' + notes.join(" · ") + "</p>" : "") + (vd ? '<p style="font-size:14px;margin:10px 0 0">' + vd + "</p>" : "") + "</div>";
  }
  return { campStats: campStats2, avgA, campReview };
}

// src/screens/whereview.ts
function where(P) {
  var MP_TMR = null;
  function mpNow() {
    return P.weekStart(P.todayKey());
  }
  function mpWeek() {
    var cur = mpNow(), w = P.ui.mpWk ? P.weekStart(P.ui.mpWk) : cur;
    return w > cur ? cur : w;
  }
  function mpMap() {
    var m = P.goals.mp;
    if (!m || typeof m !== "object" || Array.isArray(m)) m = P.goals.mp = {};
    return m;
  }
  function mpRec(w) {
    var m = P.goals.mp, r = m && m[w];
    return r && typeof r === "object" ? r : null;
  }
  function mpEdit(w) {
    var m = mpMap(), r = m[w];
    if (!r || typeof r !== "object") r = m[w] = { t: "", s: [] };
    if (typeof r.t !== "string") r.t = "";
    if (!Array.isArray(r.s)) r.s = [];
    return r;
  }
  function mpInk(c) {
    if (c && c !== "ink") return c;
    try {
      var v = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
      if (v) return v;
    } catch (e) {
    }
    return "#ECE6DC";
  }
  /* الرسم بيتخزن في نفس مستند goals المتزامن، وله سقف 1 ميجا في السحابة.
     لو قربنا منه بنشيل رسومات الأقدم الأول، والكلام بيفضل زي ما هو. */
  function mpSize() {
    try {
      return JSON.stringify(P.goals.mp || {}).length;
    } catch (e) {
      return 0;
    }
  }
  function mpPrune(keep) {
    var m = P.goals.mp;
    if (!m || typeof m !== "object") return false;
    var ks = Object.keys(m).filter(function(k) {
      return k !== keep && m[k] && Array.isArray(m[k].s) && m[k].s.length;
    }).sort();
    var pruned = false;
    while (mpSize() > 6e5 && ks.length) {
      m[ks.shift()].s = [];
      pruned = true;
    }
    return pruned;
  }
  function mpColor() {
    return P.ui.mpC || "ink";
  }
  function mpWidth() {
    return +P.ui.mpW || 3.4;
  }
  /* يرسم خط واحد على الكانفس. الإحداثيات مخزّنة 0..1 عشان الرسم يفضل مظبوط على أي شاشة */
  function mpDraw(ctx, s, W, H) {
    var q = s && s.p;
    if (!q || q.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = s.e ? "destination-out" : "source-over";
    ctx.strokeStyle = s.e ? "rgba(0,0,0,1)" : mpInk(s.c);
    ctx.lineWidth = Math.max(0.6, (s.w || 3.4) * W / 360);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(q[0] * W, q[1] * H);
    if (q.length === 2) ctx.lineTo(q[0] * W + 0.01, q[1] * H + 0.01);
    else for (var i = 2; i < q.length; i += 2) ctx.lineTo(q[i] * W, q[i + 1] * H);
    ctx.stroke();
    ctx.restore();
  }
  function whereView() {
    var cur = mpNow(), w = mpWeek(), rec = mpRec(w), isCur = w === cur;
    var txt = rec && typeof rec.t === "string" ? rec.t : "";
    var lbl = P.rangeLabel(w, P.addDays(w, 6));
    var col = mpColor(), wid = mpWidth(), er = !!P.ui.mpE;
    var sw = [["ink", "الحبر"], ["#E03131", "أحمر"], ["#1C7ED6", "أزرق"], ["#2F9E44", "أخضر"], ["#F59F00", "برتقالي"]].map(function(c) {
      var on = !er && col === c[0];
      return '<button class="mp-sw' + (on ? " on" : "") + '" data-act="mpcol" data-arg="' + c[0] + '" title="' + c[1] + '" aria-label="' + c[1] + '" style="--sw:' + (c[0] === "ink" ? "var(--ink)" : c[0]) + '"></button>';
    }).join("");
    var szs = [[2.2, "رفيع"], [3.4, "وسط"], [6.5, "تخين"]].map(function(z) {
      var on = !er && Math.abs(wid - z[0]) < 0.2;
      return '<button class="mp-sz' + (on ? " on" : "") + '" data-act="mpsz" data-arg="' + z[0] + '" title="' + z[1] + '" aria-label="' + z[1] + '"><i style="width:' + Math.round(z[0] * 2.3) + "px;height:" + Math.round(z[0] * 2.3) + 'px"></i></button>';
    }).join("");
    return '<div class="pg" style="--pc:var(--task)">' + '<div class="card">' + '<div class="mp-hd"><h2>خريطة</h2>' + '<div class="mp-wk">' + '<button class="rd-nb" data-act="mpprev" aria-label="الأسبوع اللي فات">›</button>' + '<span class="mp-wl"><b>' + P.esc(lbl) + "</b><small>" + (isCur ? "الأسبوع الحالي" : "أسبوع فات") + "</small></span>" + '<button class="rd-nb" data-act="mpnext" aria-label="الأسبوع الجاي"' + (isCur ? " disabled" : "") + ">‹</button>" + "</div>" + "</div>" + '<div class="muted mp-hint">اكتب حالك الأسبوع ده: إنت حاسس بإيه؟ إنت كويس؟</div>' + '<textarea id="mpTx-' + w + '" class="mp-tx" rows="6" placeholder="اكتب هنا...">' + P.esc(txt) + "</textarea>" + "</div>" + '<div class="card">' + '<div class="mp-bar">' + sw + '<span class="mp-div"></span>' + szs + "</div>" + '<div class="mp-bar mp-bar2">' + '<button class="mp-tb' + (er ? " on" : "") + '" data-act="mpe" title="ممحاة" aria-label="ممحاة">ممحاة</button>' + '<button class="mp-tb" data-act="mpundo" title="تراجع" aria-label="تراجع">تراجع</button>' + '<button class="mp-tb" data-act="mpclear" title="امسح الرسم" aria-label="امسح الرسم">مسح الرسم</button>' + "</div>" + '<div class="mp-pg"><canvas id="mpCv" class="mp-cv"></canvas></div>' + "</div>" + "</div>";
  }
  /* بعد كل رسم للصفحة: الكانفس بيتبني من الأول، فبنرسم الخطوط المحفوظة عليه ونوصّل اللمس */
  function mapPaint() {
    var cv = P.gid("mpCv");
    if (!cv || !cv.getContext) return;
    var w = mpWeek(), rec = mpRec(w);
    var strokes = rec && Array.isArray(rec.s) ? rec.s : [];
    var ctx = cv.getContext("2d");
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = 1, H = 1;
    function size() {
      var r = cv.getBoundingClientRect();
      W = Math.max(1, Math.round(r.width));
      H = Math.max(1, Math.round(r.height));
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
        cv.width = Math.round(W * dpr);
        cv.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function paint() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < strokes.length; i++) mpDraw(ctx, strokes[i], W, H);
      if (!strokes.length) {
        ctx.save();
        ctx.fillStyle = "rgba(140,140,140,.38)";
        ctx.font = "15px -apple-system,BlinkMacSystemFont,sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("ارسم هنا", W / 2, H / 2);
        ctx.restore();
      }
    }
    size();
    paint();
    if (window.ResizeObserver) {
      try {
        new ResizeObserver(function() {
          size();
          paint();
        }).observe(cv);
      } catch (e) {
      }
    }
    var cur = null;
    function pt(e) {
      var r = cv.getBoundingClientRect();
      var x = (e.clientX - r.left) / Math.max(1, r.width), y = (e.clientY - r.top) / Math.max(1, r.height);
      return [Math.round(x * 1e3) / 1e3, Math.round(y * 1e3) / 1e3];
    }
    cv.addEventListener("pointerdown", function(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (x) {
      }
      var q = pt(e);
      cur = { c: mpColor(), w: mpWidth(), e: P.ui.mpE ? 1 : 0, p: [q[0], q[1]] };
      mpDraw(ctx, cur, W, H);
    });
    cv.addEventListener("pointermove", function(e) {
      if (!cur) return;
      e.preventDefault();
      var q = pt(e), n = cur.p.length, lx = cur.p[n - 2], ly = cur.p[n - 1];
      if (Math.abs(q[0] - lx) * W < 1.1 && Math.abs(q[1] - ly) * H < 1.1) return;
      cur.p.push(q[0], q[1]);
      mpDraw(ctx, { c: cur.c, w: cur.w, e: cur.e, p: [lx, ly, q[0], q[1]] }, W, H);
    });
    function end() {
      if (!cur) return;
      var s = cur;
      cur = null;
      if (s.p.length < 2) return;
      var r2 = mpEdit(w);
      while (r2.s.length > 600) r2.s.shift();
      r2.s.push(s);
      if (mpPrune(w)) P.toast("مساحة الرسم اتملّت، رسومات الأسابيع القديمة اتشالت والكلام لسه موجود");
      P.touch("goals");
    }
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
  }
  function mpGo(d) {
    var n = P.addDays(mpWeek(), d), cur = mpNow();
    if (n > cur) n = cur;
    P.ui.mpWk = n;
    P.ui.mpArm = 0;
    P.render();
  }
  function mpCol(c) {
    P.ui.mpC = c || "ink";
    P.ui.mpE = false;
    P.render();
  }
  function mpSize(z) {
    P.ui.mpW = +z || 3.4;
    P.ui.mpE = false;
    P.render();
  }
  function mpEraser() {
    P.ui.mpE = !P.ui.mpE;
    P.render();
  }
  function mpUndo() {
    var r = mpRec(mpWeek());
    if (!r || !Array.isArray(r.s) || !r.s.length) {
      P.toast("مفيش حاجة تترجع");
      return;
    }
    r.s.pop();
    P.touch("goals");
    P.render();
  }
  function mpClear() {
    var now = Date.now();
    if (P.ui.mpArm && now - P.ui.mpArm < 4000) {
      P.ui.mpArm = 0;
      var r = mpEdit(mpWeek());
      r.s = [];
      P.touch("goals");
      P.render();
      P.toast("الرسم اتمسح");
      return;
    }
    P.ui.mpArm = now;
    P.toast("دوس «مسح» تاني عشان تمسح الرسم");
  }
  function mpText(w, v) {
    var r = mpEdit(w);
    r.t = String(v == null ? "" : v);
    clearTimeout(MP_TMR);
    MP_TMR = setTimeout(function() {
      P.touch("goals");
    }, 600);
  }
  return { whereView: whereView, mapPaint: mapPaint, mpGo: mpGo, mpCol: mpCol, mpSize: mpSize, mpEraser: mpEraser, mpUndo: mpUndo, mpClear: mpClear, mpText: mpText };
}

// src/screens/search.ts
function search(P) {
  function sqNorm(s) {
    return String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  }
  function searchHits(q) {
    var nq = sqNorm(q);
    if (nq.length < 2) return [];
    var out = [], add = function(k, kind, txt, extra, act, arg) {
      out.push({ k: k || "", kind, txt: String(txt || ""), extra: extra || "", act: act || "sjump", arg: arg === void 0 ? k || "" : arg });
    };
    var hit = function(s) {
      return sqNorm(s).indexOf(nq) >= 0;
    };
    Object.keys(P.days).forEach(function(k) {
      var d = P.days[k];
      if (!d) return;
      (d.tasks || []).forEach(function(t) {
        if (hit(t.t)) add(k, "مهمة", t.t, t.d ? "خلصت" : "مفتوحة");
      });
      (d.notes || []).forEach(function(x) {
        if (hit(x.t)) add(k, "ملاحظة", x.t, x.at || "");
      });
      (d.evs || []).forEach(function(e) {
        if (hit(e.t)) add(k, "موعد", e.t, "");
      });
      (d.expenses || []).forEach(function(x) {
        if (hit(x.n) || hit(x.c)) add(k, "مصروف", x.n || x.c || "", x.a ? String(x.a) : "");
      });
      (d.ev || []).forEach(function(x) {
        if (hit(x.txt)) add(k, "تسجيل", x.txt, "");
      });
    });
    Object.keys(P.moms).forEach(function(id) {
      var m = P.moms[id];
      if (hit(m.t)) add(m.k, "لحظة", m.t, m.at || "");
    });
    (P.goals.g || []).forEach(function(x) {
      if (hit(x.t)) add("", "هدف", x.t, "", "sggoals", "");
    });
    (P.goals.habs || []).forEach(function(x) {
      if (hit(x.t)) add("", "عادة", x.t, "", "sggoals", "");
    });
    return out.sort(function(a, b) {
      return (b.k || "") < (a.k || "") ? -1 : (b.k || "") > (a.k || "") ? 1 : 0;
    }).slice(0, 80);
  }
  function searchBody(q) {
    if (sqNorm(q).length < 2) return '<div class="card srlist"><div class="srnote">اكتب حرفين على الأقل. البحث بيلف على كل المهام والملاحظات والمواعيد والمصروفات واللحظات، من أول يوم لآخر يوم.</div></div>';
    var hits = searchHits(q);
    if (!hits.length) return '<div class="card srlist"><div class="srnote">مفيش حاجة فيها «' + P.esc(q) + "».</div></div>";
    var h = '<div class="card srlist">' + hits.map(function(x) {
      return '<button class="srhit" data-act="' + x.act + '" data-arg="' + P.esc(x.arg) + '"><span class="srkind">' + x.kind + '</span><span class="st">' + P.esc(x.txt) + '</span><span class="sd num">' + (x.k ? P.longDate(x.k) : P.esc(x.extra)) + "</span></button>";
    }).join("") + "</div>";
    h += '<div class="muted" style="font-size:11.5px;padding:2px 4px">' + hits.length + " نتيجة</div>";
    return h;
  }
  function searchView() {
    var q = P.ui.sq || "";
    return '<div class="pgh"><b>بحث</b></div><div class="card"><div class="sqbox"><span class="si"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></span><input type="search" id="sq" value="' + P.esc(q) + '" placeholder="مهمة، ملاحظة، موعد، مصروف…" autocomplete="off" enterkeyhint="search"></div></div><div id="sres">' + searchBody(q) + "</div>";
  }
  return { sqNorm, searchHits, searchBody, searchView };
}

// src/screens/feedsview.ts
function feedsPage(P) {
  function feedsView() {
    var fs = P.feeds(), h = '<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>استيراد تقويم</b></div>';
    h += '<div class="pg" style="--pc:var(--accent)">';
    h += '<div class="card"><b style="font-size:15px">رابط تقويم</b><div class="muted" style="font-size:13px;margin:6px 0 10px">من Moodle: التقويم › تصدير › «كل المواعيد»، وخد الرابط اللي فيه authtoken. الرابط بيفضل يتحدّث لوحده.</div><input type="url" id="fUrl" dir="ltr" placeholder="https://lms.example.edu/calendar/export_execute.php?..." autocomplete="off"><button class="btn primary" data-act="feedadd" style="width:100%;margin-top:10px">استورد من الرابط</button></div>';
    h += '<div class="card"><b style="font-size:15px">ملف .ics</b><input type="file" id="fFile" accept=".ics,text/calendar,text/plain" aria-label="ملف التقويم" style="margin-top:10px;width:100%"><div class="field-label" style="margin-top:12px">أو الزق محتوى الملف</div><textarea id="fTxt" rows="3" dir="ltr" placeholder="BEGIN:VCALENDAR ..." style="margin-top:6px;font-size:12px"></textarea><button class="btn" data-act="feedpaste" style="width:100%;margin-top:8px">استورد اللي مكتوب</button></div>';
    if (fs.length) {
      h += '<div class="card"><b style="font-size:15px">التقاويم المستوردة</b>';
      fs.forEach(function(f) {
        var st = f.at ? "آخر تحديث " + P.agoTxt(f.at) : "لسه ما اتحدّثش";
        if (f.empty) st += " · آخر مرة رجعت فاضية";
        if (f.err) st += " · " + f.err;
        h += '<div style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px"><div class="row" style="justify-content:space-between;align-items:baseline"><b>' + P.esc(f.name || "تقويم") + '</b><small class="num muted">' + ((+f.n || 0) + " موعد") + '</small></div><div class="muted" style="font-size:12px;margin-top:4px">' + P.esc(st) + '</div><div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-act="feedrefresh" data-arg="' + P.esc(f.id) + '">حدّث</button><button class="btn sm" data-act="feeddel" data-arg="' + P.esc(f.id) + '" style="color:var(--danger)">احذفه ومعه مواعيده</button></div></div>';
      });
      h += "</div>";
    } else {
      h += '<div class="card"><div class="empty">مفيش تقويم مستورد لسه.</div></div>';
    }
    h += '<div class="card"><div class="muted" style="font-size:12px">مواعيد المستورد بتتحدّث من المصدر كل ما تفتح التطبيق، وأي تعديل عليها في الإدارة بيرجع زي ما هو في المصدر. حذف التقويم بيشيل مواعيده كلها مرة واحدة.</div></div>';
    h += "</div>";
    return h;
  }
  return { feedsView };
}

// src/screens/examsview.ts
function examsPage(P) {
  function xClock(ms) {
    var d = /* @__PURE__ */ new Date(+ms), h = d.getHours();
    return (h % 12 || 12) + (d.getMinutes() ? ":" + P.p2(d.getMinutes()) : "");
  }
  function xRange(s, e) {
    var a = /* @__PURE__ */ new Date(+s), b = /* @__PURE__ */ new Date(+e);
    var t1 = xClock(s), t2 = xClock(e);
    var ap1 = a.getHours() >= 12 ? "م" : "ص", ap2 = b.getHours() >= 12 ? "م" : "ص";
    return ap1 === ap2 ? t1 + "–" + t2 + " " + ap2 : t1 + " " + ap1 + " – " + t2 + " " + ap2;
  }
  function xDay(k) {
    var d = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10), 12);
    return P.wd(k) + " " + d.getDate() + "/" + (d.getMonth() + 1);
  }
  function xCount(n) {
    if (!n) return "مفيش امتحانات";
    if (n === 1) return "امتحان واحد";
    if (n === 2) return "امتحانين";
    return n + " امتحانات";
  }
  function xLeft(k) {
    var d = P.daysTo(P.todayKey(), k);
    if (d < 0) return "";
    if (d === 0) return "النهارده";
    if (d === 1) return "بكرة";
    if (d === 2) return "بعد بكرة";
    return "فاضل " + d + " أيام";
  }
  function xRow(x, now, nextId) {
    var k = P.key(/* @__PURE__ */ new Date(+x.s));
    var cls = "exr" + (x.e < now ? " past" : "") + (x.id === nextId ? " next" : "");
    return '<button class="' + cls + '" data-act="xeditopen" data-arg="' + P.esc(x.id) + '"><span class="exn">' + P.esc(x.n) + (x.c ? '<small class="excode">' + P.esc(x.c) + "</small>" : "") + '</span><span class="exd num">' + P.esc(xDay(k)) + '</span><span class="ext num">' + P.esc(xRange(+x.s, +x.e)) + "</span></button>";
  }
  function xForm() {
    var id = P.ui.xEdit || "";
    var cur = id ? P.exams().filter(function(x) {
      return x.id === id;
    })[0] : null;
    var tk = P.todayKey();
    var dk = cur ? P.key(/* @__PURE__ */ new Date(+cur.s)) : tk;
    var s1 = cur ? P.p2((/* @__PURE__ */ new Date(+cur.s)).getHours()) + ":" + P.p2((/* @__PURE__ */ new Date(+cur.s)).getMinutes()) : "09:00";
    var e1 = cur ? P.p2((/* @__PURE__ */ new Date(+cur.e)).getHours()) + ":" + P.p2((/* @__PURE__ */ new Date(+cur.e)).getMinutes()) : "11:00";
    var h = '<div class="card"><h2>' + (cur ? "عدّل الامتحان" : "امتحان جديد") + "<small>" + P.esc(P.longDate(dk)) + '</small></h2><label class="field-label" for="xN">المادة</label><input type="text" id="xN" value="' + P.esc(cur ? cur.n : "") + '" placeholder="مثال: الرياضيات (0)" data-enter="xsave" autocomplete="off"><div class="row" style="gap:8px;margin-top:10px"><div style="flex:1 1 130px"><label class="field-label" for="xD">اليوم</label><input type="date" id="xD" value="' + P.esc(dk) + '"></div><div style="flex:1 1 80px"><label class="field-label" for="xS">من</label><input type="time" id="xS" value="' + P.esc(s1) + '"></div><div style="flex:1 1 80px"><label class="field-label" for="xE">لـ</label><input type="time" id="xE" value="' + P.esc(e1) + '"></div></div><label class="field-label" for="xL" style="margin-top:10px">المكان (اختياري)</label><input type="text" id="xL" value="' + P.esc(cur ? cur.loc || "" : "") + '" placeholder="مثال: قاعة 3" autocomplete="off"><div class="row" style="gap:8px;margin-top:14px"><button class="btn primary" style="flex:1" data-act="xsave">حفظ</button><button class="btn" style="flex:1" data-act="xaddclose">إلغاء</button>' + (cur ? '<button class="btn" style="color:var(--danger)" data-act="xdel" data-arg="' + P.esc(cur.id) + '">احذف</button>' : "") + '</div><div class="muted" style="font-size:12px;margin-top:8px">الامتحان بيتحفظ في الإدارة وبيظهر في التقويم في يومه.</div></div>';
    return h;
  }
  function examsView() {
    var list = P.exams(), now = Date.now(), nx = P.nextExam(now), tk = P.todayKey();
    var h = '<div class="pgh"><b>الامتحانات</b>' + (P.link() ? '<button class="btn sm" data-act="xrefresh">تحديث</button>' : "") + "</div>";
    h += '<div class="pg" style="--pc:var(--accent)">';
    if (nx) {
      var k = P.key(/* @__PURE__ */ new Date(+nx.s)), lt = xLeft(k);
      h += '<div class="card exnext"><div class="muted" style="font-size:12px">الجاي</div><div class="row" style="justify-content:space-between;align-items:baseline;margin-top:4px;gap:8px"><span class="exbig">' + P.esc(nx.n) + (nx.c ? '<small class="excode">' + P.esc(nx.c) + "</small>" : "") + "</span>" + (lt ? '<span class="chip num" style="pointer-events:none">' + P.esc(lt) + "</span>" : "") + '</div><div class="muted" style="font-size:13px;margin-top:6px">' + P.esc(P.longDate(k)) + " · " + P.esc(xRange(+nx.s, +nx.e)) + (nx.loc ? " · " + P.esc(nx.loc) : "") + "</div></div>";
    } else {
      h += '<div class="card"><div class="empty">' + (list.length ? "الامتحانات كلها خلصت." : "مفيش امتحانات جاية.") + "</div></div>";
    }
    h += '<div class="card"><h2>الجدول كله <small class="num">' + P.esc(xCount(list.length)) + "</small></h2>";
    if (list.length) {
      h += '<div class="exhead"><span>المادة</span><span>اليوم</span><span>الوقت</span></div>';
      h += list.map(function(x) {
        return xRow(x, now, nx ? nx.id : "");
      }).join("");
    } else {
      h += '<div class="empty">لسه مفيش امتحانات. استوردهم من الرابط تحت، أو ضيفهم بإيدك.</div>';
    }
    h += "</div>";
    if (P.ui.xAdd) {
      h += xForm();
    } else {
      h += '<div class="card caladd"><button class="btn primary" data-act="xaddopen" style="width:100%">+ ضيف امتحان بإيدك</button></div>';
    }
    var lk = P.link();
    var st = P.at() ? "آخر تحديث " + P.agoTxt(P.at()) : "لسه ما اتحدّثش";
    if (P.err()) st += " · " + P.err();
    var fromFile = String(lk || "").indexOf("file:") === 0;
    var fname = fromFile ? String(lk).slice(5) : "";
    h += '<div class="card"><b style="font-size:15px">جدول من رابط أو ملف</b><div class="muted" style="font-size:13px;margin:6px 0 10px">الصق رابط تقويم فيه امتحاناتك (.ics)، أو اختار الملف من جهازك.</div><input type="url" id="xUrl" dir="ltr" value="' + P.esc(fromFile ? "" : lk || P.defaultUrl) + '" placeholder="https://..." autocomplete="off"><div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" data-act="ximport" style="flex:1 1 auto">استورد من الرابط</button><label class="btn" for="xFile" role="button" style="flex:0 0 auto">اختار ملف .ics</label><input type="file" id="xFile" accept=".ics,text/calendar,text/plain" hidden></div>' + (lk ? '<div class="muted" style="font-size:12px;margin-top:10px">' + P.esc(fromFile ? "مستورد من ملف " + fname + " · " + st : st) + '</div><div class="row" style="gap:8px;margin-top:10px">' + (fromFile ? "" : '<button class="btn sm" data-act="xrefresh">حدّث دلوقتي</button>') + '<button class="btn sm" data-act="xdrop" style="color:var(--danger)">شيل الجدول المستورد</button></div>' : "") + "</div>";
    h += '<div class="card"><div class="muted" style="font-size:12px">الامتحانات اللي بتستوردها من الرابط بتتحدّث من المصدر، واللي بتضيفها بإيدك بتفضل زي ما هي. الاتنين بيظهروا في التقويم في يومهم.</div></div>';
    h += "</div>";
    return h;
  }
  return { examsView };
}

// src/screens/habitsview.ts
function habitsView(P) {
  function habsActive(k) {
    return (P.goals.habs || []).filter(function(x) {
      return P.habActive(x, k);
    });
  }
  function habsPage(k, d) {
    var hb = habsActive(k), dn = hb.filter(function(x) {
      return d.hb && d.hb[x.id];
    }).length;
    var h = '<div class="card"><h2>العادات <small class="num">' + (hb.length ? dn + " من " + hb.length : "") + '</small></h2><button class="btn" data-act="tab" data-arg="habsx" style="width:100%">إدارة العادات وتخصيصها ‹</button></div>';
    if (!hb.length) return h + '<div class="card"><div class="empty">مفيش عادات شغالة في اليوم ده.</div></div>';
    return h + hb.map(function(x) {
      var v = d.hb && d.hb[x.id], on = !!v, s = P.habStreak(x.id), dots = "", sub;
      for (var i = 6; i >= 0; i--) {
        var dk = P.addDays(P.todayKey(), -i);
        dots += '<i class="hd' + (P.habDone(x, dk) ? " on" : "") + '"></i>';
      }
      if (!x.perm && x.s && x.n) {
        var dn2 = Math.min(x.n, Math.round((P.parse(k) - P.parse(x.s)) / 864e5) + 1);
        sub = "يوم " + dn2 + " من " + x.n;
      } else sub = s ? x.q ? "امتنعت " + s + " يوم" : "عملتها " + s + " يوم" : "لسه ما بدأتش";
      var sg = P.habStage(x), lv = "";
      if (sg) lv = '<span class="hlv"><span class="tag">' + (sg.done ? "اتقنتها · " + P.esc(sg.L[sg.i].n) : "المستوى " + (sg.i + 1) + " من " + sg.L.length + " · " + P.esc(sg.L[sg.i].n)) + "</span>" + (sg.done ? "" : '<span class="muted num" style="font-size:12px">' + sg.in + " من " + sg.L[sg.i].d + " يوم</span>") + "</span>";
      return '<div class="card ic"><ul class="list tk"><li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="togglehab" data-arg="' + x.id + '" aria-label="' + (x.q ? "امتنعت النهارده" : "تمت") + '">' + (on ? "✓" : "") + '</button><span class="tx">' + (x.q ? "🚫 " : "") + P.esc(x.t) + '<small class="num">' + sub + "</small>" + lv + '</span><span class="notetime hds">' + dots + "</span></li></ul></div>";
    }).join("");
  }
  function habitsPage0(k, d) {
    return habsPage(k, d);
  }
  function habitsPage(k, d) {
    var g = P.lock.gateBody(P.esc);
    if (g) return g;
    return (P.cgIn(k) ? P.cgPage(k, d) : "") + habitsPage0(k, d);
  }
  function habsxView() {
    var g = P.lock.gate(P.esc);
    if (g) return g;
    return habsxView0();
  }
  function habsxView0() {
    var f = P.ui.hf = P.ui.hf || { perm: true, n: 30, lv: false, t: "", lvs: [], q: false }, ed = P.ui.hedit, tk = P.todayKey();
    var h = '<div class="pgh"><b style="color:var(--camp)">العادات</b></div>' + P.lock.strip(P.esc);
    var seg = function(act, pairs, cur) {
      return '<div class="seg" role="group" style="display:flex;width:100%">' + pairs.map(function(p) {
        return '<button style="flex:1" data-act="hfset" data-arg="' + act + ":" + p[0] + '" aria-pressed="' + (cur === p[0]) + '">' + p[1] + "</button>";
      }).join("") + "</div>";
    };
    h += '<div class="card"><h2>' + (ed ? "تعديل العادة" : f.q ? "عادة جديدة للإبطال" : "عادة جديدة") + '</h2><div><span class="field-label">نوع العادة</span>' + seg("q", [["0", "🔁 عادة أعملها"], ["1", "🚫 عادة أبطلها"]], f.q ? "1" : "0") + '</div><label class="field-label" for="hbTx" style="margin-top:14px;display:block">' + (f.q ? "اسم العادة اللي هتبطلها" : "اسم العادة") + '</label><input type="text" id="hbTx" value="' + P.esc(f.t || "") + '" placeholder="' + (f.q ? "مثلًا: التدخين / السكر / السوشيال ميديا" : "مثلًا: قراءة ورد") + '" autocomplete="off"><div style="margin-top:14px"><span class="field-label">' + (f.q ? "مدة الامتناع" : "المدة") + "</span>" + seg("perm", [["1", "للأبد"], ["0", "فترة مؤقتة"]], f.perm ? "1" : "0") + "</div>" + (f.perm ? "" : '<div style="margin-top:12px"><label class="field-label" for="hbN">عدد الأيام</label><input type="text" id="hbN" inputmode="numeric" value="' + f.n + '" autocomplete="off"><div class="row" style="margin-top:8px">' + [7, 21, 30, 66, 90].map(function(n) {
      return '<button class="chip" data-act="hfset" data-arg="n:' + n + '" aria-pressed="' + (+f.n === n) + '">' + n + " يوم</button>";
    }).join("") + "</div></div>") + '<div style="margin-top:14px"><label class="field-label" for="hbR">تذكير يومي (اختياري)</label><input type="time" id="hbR" value="' + P.esc(f.r || "") + '" style="max-width:160px"></div><div style="margin-top:14px"><span class="field-label">المستويات (بإجمالي الأيام اللي ' + (f.q ? "امتنعت" : "تعملها") + " فيها)</span>" + seg("lv", [["0", "من غير مستويات"], ["1", "بمستويات"]], f.lv ? "1" : "0") + "</div>" + (f.lv ? '<div style="margin-top:10px">' + (f.lvs || []).map(function(l, i) {
      return '<div class="addmini" style="margin-bottom:8px"><input type="text" id="hbLn' + i + '" value="' + P.esc(l.n || "") + '" placeholder="المستوى ' + (i + 1) + '" aria-label="اسم المستوى ' + (i + 1) + '"><input type="text" id="hbLd' + i + '" inputmode="numeric" value="' + (l.d || "") + '" placeholder="أيام" aria-label="أيام المستوى" style="flex:0 0 76px;text-align:center"><button class="x" data-act="hfdellv" data-arg="' + i + '" aria-label="احذف المستوى">×</button></div>';
    }).join("") + ((f.lvs || []).length < 6 ? '<button class="btn sm" data-act="hfaddlv">+ مستوى</button>' : "") + '<p class="muted" style="font-size:12px;margin:8px 0 0">تنتقل للمستوى اللي بعده لما تكمّل أيامه (مش لازم ورا بعض).</p></div>' : "") + '<div class="row" style="margin-top:16px"><button class="btn primary" data-act="hfsave">' + (ed ? "حفظ التعديل" : f.q ? "أضف عادة الإبطال" : "أضف العادة") + "</button>" + (ed ? '<button class="btn" data-act="hfcancel">إلغاء</button>' : "") + "</div></div>";
    var hb = (P.goals.habs || []).slice().sort(function(a, b) {
      var fa = P.habEnd(a) && tk > P.habEnd(a) ? 1 : 0, fb = P.habEnd(b) && tk > P.habEnd(b) ? 1 : 0;
      return fa - fb;
    }), shownF = false;
    if (!hb.length) return h + '<div class="card"><div class="empty">مفيش عادات لسه. ابدأ بأول عادة من فوق.</div></div>';
    h += hb.map(function(x) {
      var e = P.habEnd(x), fin = e && tk > e, pend = x.s && tk < x.s, tot = P.habStreak(x.id), cur = P.habCur(x), bar = "", info;
      if (e) {
        var passed2 = Math.max(0, Math.min(x.n, Math.round((P.parse(tk) - P.parse(x.s)) / 864e5) + 1)), left = Math.max(0, x.n - passed2);
        var pct = Math.round(tot / x.n * 100);
        bar = '<div class="track" style="margin:10px 0 4px"><span style="width:' + Math.min(100, pct) + '%;background:var(--camp)"></span></div>';
        info = (x.q ? "امتنعت " : "عملتها ") + tot + " من " + x.n + " يوم · " + pct + "%" + (fin ? " · خلصت" : " · باقي " + left + " يوم");
      } else info = (x.q ? "امتنعت " : "عملتها ") + tot + " يوم" + (cur ? " · " + cur + " ورا بعض" : "");
      var lvs = "", sg = P.habStage(x);
      if (sg) {
        lvs = '<div style="display:flex;gap:4px;margin:10px 0 6px;direction:rtl">' + sg.L.map(function(l, i) {
          var c = sg.L.slice(0, i).reduce(function(a, b) {
            return a + b.d;
          }, 0), f2 = Math.max(0, Math.min(1, (sg.T - c) / l.d));
          return '<div style="flex:' + l.d + ';min-width:0"><div class="track" style="height:8px"><span style="width:' + Math.round(f2 * 100) + '%;background:var(--camp)"></span></div><div class="muted" style="font-size:11px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:' + (i === sg.i && !sg.done ? "var(--camp)" : "var(--muted)") + '">' + P.esc(l.n) + "</div></div>";
        }).join("") + '</div><div class="num" style="font-size:13px;color:var(--ink2)">' + (sg.done ? "خلصت كل المستويات · " + sg.total + " يوم" : "أنت في المستوى " + (sg.i + 1) + " من " + sg.L.length + " (" + P.esc(sg.L[sg.i].n) + ") · عملت " + sg.in + " من " + sg.L[sg.i].d + " · باقي " + sg.left + " يوم") + "</div>";
      }
      var pre = "";
      if (fin && !shownF) {
        shownF = true;
        pre = '<div class="dh">عادات منتهية</div>';
      }
      return pre + '<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b style="font-size:17px">' + (x.q ? "🚫 " : "") + P.esc(x.t) + '</b><div class="muted" style="font-size:13px;margin-top:2px">' + (x.q ? "عادة بتبطلها · " : "") + (x.perm || !x.n ? "للأبد" : "مؤقتة " + x.n + " يوم") + (x.lv && x.lv.length ? " · " + x.lv.length + " مستويات" : "") + (pend ? " · تبدأ " + P.shortD(x.s) : "") + (x.r ? " · ⏰ " + P.esc(x.r) : "") + '</div></div><span class="mact" style="display:flex"><button class="x" data-act="hfedit" data-arg="' + x.id + '" aria-label="تعديل">✎</button><button class="x" data-act="delhab" data-arg="' + x.id + '" aria-label="احذف">×</button></span></div>' + bar + '<div class="muted num" style="font-size:13px">' + info + '</div><div class="muted num" style="font-size:12px;margin-top:2px">أطول فترة ورا بعض ' + P.habBest(x) + " يوم · آخر 30 يوم " + P.hab30(x) + " يوم</div>" + lvs + "</div>";
    }).join("");
    return h;
  }
  return { habsActive, habsPage, habitsPage0, habitsPage, habsxView };
}

// src/screens/habitslock.ts
var HL_KEY = "yawmi.hlock";
var HL_ITER = 2e5;
var HL_MIN = 4;
var HL_TRIES = 5;
var HL_COOL_MS = 3e4;
function hlB64(u) {
  var s = "", i;
  for (i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}
function hlUnb64(s) {
  var r = atob(s), u = new Uint8Array(r.length), i;
  for (i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
  return u;
}
function habitsLock() {
  var open = false, md = "", msg = "", tries = 0, cool = 0, back = null;
  var change = [];
  function notify() {
    change.forEach(function(f) {
      try {
        f();
      } catch (e) {
      }
    });
  }
  function rec() {
    try {
      var r = JSON.parse(localStorage.getItem(HL_KEY) || "null");
      if (r && r.v === 1 && typeof r.s === "string" && typeof r.h === "string" && typeof r.it === "number") {
        r.u = typeof r.u === "number" && isFinite(r.u) ? r.u : 0;
        return r;
      }
    } catch (e) {
    }
    return null;
  }
  function adopt(r) {
    try {
      if (r) localStorage.setItem(HL_KEY, JSON.stringify({ v: 1, s: r.s, h: r.h, it: r.it, u: typeof r.u === "number" ? r.u : 0 }));
      else localStorage.removeItem(HL_KEY);
    } catch (e) {
    }
    if (!r) {
      open = true;
      msg = "";
      md = "";
      tries = 0;
      cool = 0;
    }
  }
  function has() {
    return !!rec();
  }
  function can() {
    return !!(window.crypto && window.crypto.subtle);
  }
  function hash(pw, salt, it) {
    var sub = window.crypto.subtle;
    return sub.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]).then(function(km) {
      return sub.deriveBits({ name: "PBKDF2", salt, iterations: it, hash: "SHA-256" }, km, 256);
    }).then(function(bits) {
      return hlB64(new Uint8Array(bits));
    });
  }
  function set(pw) {
    if (!can()) return Promise.resolve(false);
    var salt = window.crypto.getRandomValues(new Uint8Array(16));
    return hash(pw, salt, HL_ITER).then(function(h) {
      try {
        localStorage.setItem(HL_KEY, JSON.stringify({ v: 1, s: hlB64(salt), h, it: HL_ITER, u: Date.now() }));
      } catch (e) {
        return false;
      }
      open = true;
      msg = "";
      tries = 0;
      cool = 0;
      md = "";
      notify();
      return true;
    });
  }
  function check(pw) {
    var r = rec();
    if (!r) {
      open = true;
      return Promise.resolve(true);
    }
    if (!can()) {
      msg = "المتصفح ده مش بيدعم القفل";
      return Promise.resolve(false);
    }
    if (Date.now() < cool) {
      msg = "استنى شوية قبل ما تجرب تاني";
      return Promise.resolve(false);
    }
    return hash(pw, hlUnb64(r.s), r.it).then(function(h) {
      if (h === r.h) {
        open = true;
        tries = 0;
        cool = 0;
        msg = "";
        return true;
      }
      tries++;
      if (tries >= HL_TRIES) {
        tries = 0;
        cool = Date.now() + HL_COOL_MS;
        msg = "باسورد غلط كتير. استنى ٣٠ ثانية.";
      } else msg = "الباسورد غلط.";
      return false;
    }).catch(function() {
      msg = "مقدرتش أتحقق، جرب تاني";
      return false;
    });
  }
  function lockNow() {
    open = false;
    msg = "";
    md = "";
  }
  function forget() {
    try {
      localStorage.removeItem(HL_KEY);
    } catch (e) {
    }
    open = false;
    msg = "";
    md = "";
    tries = 0;
    cool = 0;
    notify();
  }
  function onReturn(fn) {
    back = fn;
    function gone() {
      if (open) lockNow();
    }
    function came() {
      if (back) try {
        back();
      } catch (e) {
      }
    }
    document.addEventListener("visibilitychange", function() {
      if (document.hidden) gone();
      else came();
    });
    window.addEventListener("blur", gone);
    window.addEventListener("pagehide", gone);
  }
  function head() {
    return '<div class="pgh"><b style="color:var(--camp)">العادات</b></div>';
  }
  function noteHtml(esc) {
    return msg ? '<div class="muted" style="font-size:13px;margin-top:10px;color:var(--danger)">' + esc(msg) + "</div>" : "";
  }
  function unlockForm(esc) {
    return '<div class="card"><h2>العادات مقفولة 🔒</h2><div class="muted" style="font-size:13px;margin-top:6px">اكتب الباسورد عشان تفتح التاب.</div><label class="field-label" for="hlPw" style="margin-top:14px;display:block">الباسورد</label><input type="password" id="hlPw" autocomplete="current-password" data-enter="hlunlock" aria-label="الباسورد">' + noteHtml(esc) + '<div class="row" style="margin-top:14px"><button class="btn primary" data-act="hlunlock">افتح</button></div></div>';
  }
  function setupForm(esc) {
    return '<div class="card"><h2>قفل العادات بباسورد</h2><div class="muted" style="font-size:13px;margin-top:6px">هيتطلب كل ما تفتح تاب العادات. الباسورد بيتزامن مع حسابك، فأي جهاز تدخل بيه بيطلب نفس الباسورد. ' + HL_MIN + ' حروف أو أرقام على الأقل.</div><label class="field-label" for="hlPw" style="margin-top:14px;display:block">الباسورد</label><input type="password" id="hlPw" autocomplete="new-password" aria-label="الباسورد"><label class="field-label" for="hlPw2" style="margin-top:12px;display:block">تأكيد الباسورد</label><input type="password" id="hlPw2" autocomplete="new-password" data-enter="hlset" aria-label="تأكيد الباسورد">' + noteHtml(esc) + '<div class="row" style="margin-top:14px"><button class="btn primary" data-act="hlset">احفظ الباسورد</button><button class="btn" data-act="hlcancel">إلغاء</button></div><p class="muted" style="font-size:12px;margin:12px 0 0">القفل بيتزامن مع حسابك، ومفيش استرجاع للباسورد. لو نسيته: الإعدادات ← مسح بيانات الجهاز (بيمسح القفل من حسابك كمان).</p></div>';
  }
  function changeForm(esc) {
    return '<div class="card"><h2>تغيير باسورد العادات</h2><label class="field-label" for="hlPw" style="margin-top:14px;display:block">الباسورد الحالي</label><input type="password" id="hlPw" autocomplete="current-password" aria-label="الباسورد الحالي"><label class="field-label" for="hlPw2" style="margin-top:12px;display:block">الباسورد الجديد</label><input type="password" id="hlPw2" autocomplete="new-password" aria-label="الباسورد الجديد"><label class="field-label" for="hlPw3" style="margin-top:12px;display:block">تأكيد الجديد</label><input type="password" id="hlPw3" autocomplete="new-password" data-enter="hlsetnew" aria-label="تأكيد الباسورد الجديد">' + noteHtml(esc) + '<div class="row" style="margin-top:14px"><button class="btn primary" data-act="hlsetnew">احفظ</button><button class="btn" data-act="hlcancel">إلغاء</button></div></div>';
  }
  function gateBody(esc) {
    if (has() && !open) return md === "change" ? changeForm(esc) : unlockForm(esc);
    if (md === "setup") return setupForm(esc);
    if (md === "change") return changeForm(esc);
    return "";
  }
  function gate(esc) {
    var b = gateBody(esc);
    return b ? head() + b : "";
  }
  function strip(esc) {
    if (!has()) return '<div class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:10px"><b>🔒 قفل العادات</b><button class="btn sm" data-act="hlstart">حط باسورد</button></div><div class="muted" style="font-size:12.5px;margin-top:6px">يقفل تاب العادات بباسورد، وبيتزامن مع حسابك.</div></div>';
    return '<div class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:10px"><b>🔒 العادات مقفولة بباسورد</b><span style="display:flex;gap:8px"><button class="btn sm" data-act="hlchange">غيّر</button><button class="btn sm" data-act="hllock">اقفل دلوقتي</button></span></div><div class="muted" style="font-size:12.5px;margin-top:6px">نفس الباسورد على كل جهاز داخل بحسابك.</div></div>';
  }
  return {
    has,
    locked: function() {
      return has() && !open;
    },
    gate,
    gateBody,
    strip,
    mode: function() {
      return md;
    },
    setMode: function(m) {
      md = m;
    },
    note: function() {
      return msg;
    },
    setNote: function(m) {
      msg = m;
    },
    set,
    check,
    lockNow,
    forget,
    onReturn,
    rec,
    adopt,
    onChange: function(fn) {
      change.push(fn);
    }
  };
}
var HABLOCK = habitsLock();

// src/data/hlock.ts
function hlOk(r) {
  if (r && r.v === 1 && typeof r.s === "string" && typeof r.h === "string" && typeof r.it === "number") return r;
  return null;
}
function hlU(r) {
  return r && typeof r.u === "number" && isFinite(r.u) ? r.u : 0;
}
function hlWinner(local, remote) {
  var L = hlOk(local), R = hlOk(remote);
  if (!L && !R) return "none";
  if (!L) return "remote";
  if (!R) return "local";
  if (hlU(R) > hlU(L)) return "remote";
  if (hlU(L) > hlU(R)) return "local";
  return L.h === R.h && L.s === R.s && L.it === R.it ? "none" : "remote";
}
var HL_DOC = "hlock";
var HL_PEND = "yawmi.hlock.push";
function hlockSync(D) {
  var doc = null, timer = null, tries = 0, busy = false, again = false;
  function pend(v) {
    try {
      if (v) D.localStorage.setItem(HL_PEND, v);
      else D.localStorage.removeItem(HL_PEND);
    } catch (e) {
    }
  }
  function pending() {
    try {
      return D.localStorage.getItem(HL_PEND) || "";
    } catch (e) {
      return "";
    }
  }
  function body(r) {
    return { v: 1, s: r.s, h: r.h, it: r.it, u: hlU(r) };
  }
  function later() {
    clearTimeout(timer);
    if (tries > 6) return;
    var ms = Math.min(12e4, 4e3 * Math.pow(2, Math.min(tries, 5)));
    timer = setTimeout(function() {
      push();
    }, ms);
  }
  function push() {
    var r = D.rec();
    if (!doc) {
      pend(r ? "set" : "del");
      return Promise.resolve(false);
    }
    if (busy) {
      again = true;
      return Promise.resolve(false);
    }
    if (r && !hlU(r)) {
      r = { v: 1, s: r.s, h: r.h, it: r.it, u: Date.now() };
      D.adopt(r);
    }
    pend("");
    var p = r ? doc.set(body(r)) : doc.delete();
    busy = true;
    return Promise.resolve(p).then(function() {
      busy = false;
      tries = 0;
      pend("");
      if (again) {
        again = false;
        push();
      }
      return true;
    }, function() {
      busy = false;
      tries++;
      pend(r ? "set" : "del");
      later();
      if (again) {
        again = false;
        push();
      }
      return false;
    });
  }
  function merge(snap) {
    var remote = snap && snap.exists ? snap.data() : null;
    var win = hlWinner(D.rec(), remote);
    if (win === "remote") {
      D.adopt(remote);
      D.render();
      return;
    }
    if (win === "local") {
      push();
      return;
    }
    if (pending()) push();
  }
  function init(col) {
    if (!col) return;
    if (!doc) doc = col.doc(HL_DOC);
    try {
      doc.onSnapshot(merge, function() {
      });
    } catch (e) {
    }
  }
  return { init, push, ready: function() {
    return !!doc;
  } };
}

// src/screens/actions-habitslock.ts
function habLockActions(D) {
  function wipe(id) {
    var el = D.gid(id);
    if (el) {
      el.value = "";
      try {
        el.focus();
      } catch (e) {
      }
    }
  }
  return {
    hlstart: function() {
      D.lock.setMode("setup");
      D.lock.setNote("");
      D.render();
    },
    hlcancel: function() {
      D.lock.setMode("");
      D.lock.setNote("");
      D.render();
    },
    hllock: function() {
      D.lock.lockNow();
      D.render();
    },
    hlchange: function() {
      D.lock.setMode("change");
      D.lock.setNote("");
      D.render();
    },
    hlunlock: function() {
      var pw = D.val("hlPw");
      if (!pw) {
        D.lock.setNote("اكتب الباسورد");
        D.render();
        wipe("hlPw");
        return;
      }
      D.lock.check(pw).then(function(ok) {
        D.render();
        wipe("hlPw");
        if (ok) D.toast("اتفتح");
      }).catch(function() {
        D.lock.setNote("حصلت مشكلة، جرب تاني");
        D.render();
      });
    },
    hlset: function() {
      var a = D.val("hlPw"), b = D.val("hlPw2");
      if (a.length < 4) {
        D.lock.setNote("الباسورد لازم ٤ حروف على الأقل");
        D.render();
        return;
      }
      if (a !== b) {
        D.lock.setNote("التأكيد مش زي الباسورد");
        D.render();
        wipe("hlPw2");
        return;
      }
      D.lock.set(a).then(function(saved) {
        if (!saved) {
          D.lock.setNote("مش قادر أحفظ الباسورد هنا");
          D.render();
          return;
        }
        D.toast("العادات اتقفلت بباسورد");
        D.render();
      });
    },
    hlsetnew: function() {
      var cur = D.val("hlPw"), a = D.val("hlPw2"), b = D.val("hlPw3");
      if (a.length < 4) {
        D.lock.setNote("الباسورد الجديد لازم ٤ حروف على الأقل");
        D.render();
        return;
      }
      if (a !== b) {
        D.lock.setNote("تأكيد الباسورد الجديد مش زي بعضه");
        D.render();
        wipe("hlPw3");
        return;
      }
      D.lock.check(cur).then(function(ok) {
        if (!ok) {
          D.render();
          wipe("hlPw");
          return;
        }
        D.lock.set(a).then(function(saved) {
          if (saved) D.toast("الباسورد اتغيّر");
          else D.lock.setNote("مش قادر أحفظ الباسورد هنا");
          D.render();
        });
      });
    }
  };
}

// src/screens/usageview.ts
function usageView(P) {
  function bridge() {
    return P.window.YawmiUsage || null;
  }
  function dur(ms) {
    var m = Math.round((+ms || 0) / 6e4);
    if (m < 1) return "أقل من دقيقة";
    var h = Math.floor(m / 60), r = m % 60;
    if (!h) return r + " د";
    return h + " س" + (r ? " " + r + " د" : "");
  }
  function when(ms) {
    try {
      return (/* @__PURE__ */ new Date(+ms)).toLocaleString("ar-EG-u-nu-latn", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch (e) {
      return "";
    }
  }
  function usageBody(st) {
    var h = "";
    if (st.mode === "loading") return '<div class="muted" style="font-size:13px">بجيب البيانات…</div>';
    if (st.mode === "web") {
      return '<div style="font-size:14px;line-height:1.8">سجل استخدام التطبيقات بيجي من أندرويد نفسه، فالشاشة دي بتشتغل في تطبيق الإدارة على الموبايل بس. على الموقع مفيش وصول للسجل ده.</div>';
    }
    if (st.mode === "need") {
      return '<div style="font-size:14px;line-height:1.8">عشان تشوف قعدت قد إيه على كل تطبيق، أندرويد لازم يسمح للإدارة بـ«الوصول للاستخدام». الإذن ده مش بيتاخد من جوه التطبيق ومفيش رسالة بتوافق عليها — بتفتح إعدادات أندرويد وتفعّله بنفسك.</div><div class="muted" style="font-size:12.5px;line-height:1.7;margin-top:10px">الإعدادات › التطبيقات › الوصول الخاص › الوصول للاستخدام › الإدارة › فعّلها.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn primary" data-act="usageopen">افتح إعدادات الصلاحية</button><button class="btn" data-act="usagerefresh">فعّلتها، حدّث</button></div>';
    }
    if (st.mode === "err") {
      return '<div style="font-size:14px;line-height:1.8">مش قادر أقرا سجل الاستخدام دلوقتي' + (st.err ? ": " + P.esc(st.err) : ".") + '</div><div style="margin-top:14px"><button class="btn" data-act="usagerefresh">جرّب تاني</button></div>';
    }
    var apps = st.apps || [], max = 0, i;
    for (i = 0; i < apps.length; i++) if (+apps[i].ms > max) max = +apps[i].ms;
    h += '<div class="muted num" style="font-size:12px">' + P.esc(when(st.from)) + " ← " + P.esc(when(st.to)) + " · " + (st.days > 1 ? "آخر " + st.days + " يوم" : "آخر ٢٤ ساعة") + "</div>";
    if (!apps.length) {
      h += '<div class="muted" style="font-size:14px;line-height:1.8;margin-top:10px">مفيش تطبيق ظاهر في الفترة دي. لو لسه مفعّلتش الصلاحية من شوية، استنى دقايق وجرّب تحدّث.</div>';
    } else {
      h += '<ul class="list uselist" style="margin-top:8px">' + apps.map(function(a) {
        var pct = max ? Math.max(2, Math.round(+a.ms / max * 100)) : 0;
        return '<li><div style="flex:1;min-width:0"><div style="display:flex;justify-content:space-between;gap:10px"><b style="font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + P.esc(a.label) + '</b><span class="num" style="font-size:13px;color:var(--ink2);flex:none">' + dur(a.ms) + '</span></div><div class="track" style="height:6px;margin-top:6px"><span style="width:' + pct + '%;background:var(--accent)"></span></div></div></li>';
      }).join("") + "</ul>";
    }
    h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="usagerefresh">حدّث</button><button class="btn" data-act="usageopen">إعدادات الصلاحية</button></div>';
    return h;
  }
  function usageView2() {
    return '<div class="pgh"><b>استخدام التطبيقات</b></div><div class="card"><div id="useBody">' + usageBody({ mode: "loading" }) + "</div></div>";
  }
  function paint() {
    var b = P.gid("useBody");
    if (!b) return;
    var B = bridge();
    if (!B) {
      b.innerHTML = usageBody({ mode: "web" });
      return;
    }
    b.innerHTML = usageBody({ mode: "loading" });
    B.status().then(function(s) {
      if (!s || !s.granted) {
        b.innerHTML = usageBody({ mode: "need" });
        return;
      }
      return B.stats(1).then(function(r) {
        var el = P.gid("useBody");
        if (!el) return;
        if (!r || !r.granted) {
          el.innerHTML = usageBody({ mode: "need" });
          return;
        }
        el.innerHTML = usageBody({ mode: "ok", apps: r.apps || [], from: r.from, to: r.to, days: r.days || 1 });
      });
    }).catch(function(e) {
      var el = P.gid("useBody");
      if (!el) return;
      el.innerHTML = usageBody({ mode: "err", err: e && (e.message || e) || "" });
    });
  }
  if (P.window.document && P.window.document.addEventListener) {
    P.window.document.addEventListener("visibilitychange", function() {
      if (!P.window.document.hidden && P.gid("useBody")) paint();
    });
  }
  function openSettings() {
    var B = bridge();
    if (!B) {
      P.toast("الشاشة دي بتشتغل في تطبيق الأندرويد بس");
      return;
    }
    B.openSettings();
  }
  return { usageView: usageView2, paint, usageBody, openSettings, dur };
}

// src/screens/goalsview.ts
function goalsViewFactory(D) {
  function goalsTop() {
    var mode = D.ui.gMode, pk = D.pKey(mode, D.ui.gAnchor), R = D.gRes(mode, pk), v = Object.assign({}, R.v);
    v.taskRate = Math.min(100, v.taskRate);
    v.pray = Math.min(5, v.pray);
    var wk = mode === "week", per = wk ? "الأسبوع" : mode === "month" ? "الشهر" : "السنة";
    var title = D.gLbl(mode, pk), isCur = pk === D.pKey(mode, D.todayKey());
    var note = R.own ? "" : R.explicit ? "موروثة من " + D.gLbl(mode, R.from) : wk ? "" : "محسوبة تلقائي";
    var h = '<div class="card"><h2>أهداف الصلاة والمهام</h2><div class="row" style="justify-content:space-between;margin-bottom:14px"><div class="seg" role="group" aria-label="نوع الهدف">' + ["week", "month", "year"].map(function(m) {
      return '<button data-act="gmode" data-arg="' + m + '" aria-pressed="' + (mode === m) + '">' + (m === "week" ? "أسبوعي" : m === "month" ? "شهري" : "سنوي") + "</button>";
    }).join("") + "</div>" + (isCur ? "" : '<button class="btn sm" data-act="gnow">' + per + " ده</button>") + '</div><div class="datenav"><button class="icon-btn" data-act="gprev" aria-label="الفترة اللي قبلها">›</button><div class="t"><b class="num">' + title + "</b><span>" + (isCur ? "الفترة الحالية" : "فترة تانية") + '</span></div><button class="icon-btn" data-act="gnext" aria-label="الفترة اللي بعدها">‹</button></div><div class="goalgrid" style="margin-top:14px"><div><label class="field-label" for="gTask">إنجاز المهام (%)</label><input type="text" id="gTask" data-goal="taskRate" value="' + v.taskRate + '" inputmode="numeric" autocomplete="off"></div><div><label class="field-label" for="gPray">الصلوات في اليوم (من 5)</label><input type="text" id="gPray" data-goal="pray" value="' + v.pray + '" inputmode="numeric" autocomplete="off"></div></div>' + (note ? '<p class="muted" style="font-size:13px;margin:12px 0 0">' + note + "</p>" : "") + "</div>";
    return h;
  }
  function goalPct(x) {
    var st = x.st || [];
    if (!st.length) return D.glowC(x) ? 100 : 0;
    return Math.round(st.filter(function(y) {
      return y.d;
    }).length / st.length * 100);
  }
  function goalTime(x) {
    if (!x.dl) return null;
    var tk = D.todayKey(), s0 = x.s || tk, tot = Math.max(1, Math.round((D.parse(x.dl) - D.parse(s0)) / 864e5)), el = Math.round((D.parse(tk) - D.parse(s0)) / 864e5);
    return { left: Math.round((D.parse(x.dl) - D.parse(tk)) / 864e5), pct: Math.max(0, Math.min(100, Math.round(el / tot * 100))) };
  }
  function goalStat(x) {
    var t = goalTime(x);
    if (!t || D.glowC(x)) return "";
    var p = goalPct(x);
    if (t.left < 0) return "عدّى الميعاد بـ " + -t.left + " يوم";
    return "فاضل " + t.left + " يوم" + (p < t.pct - 15 ? " · متأخر عن الخطة" : " · ماشي كويس");
  }
  function hzTag(x) {
    return x.hz === "m" ? '<span class="gtag">هدف الشهر</span>' : x.hz === "y" ? '<span class="gtag">هدف السنة</span>' : "";
  }
  function wkRev(w) {
    return D.goals.wr && D.goals.wr[w] || null;
  }
  function weekPage(k) {
    if (k !== D.todayKey()) return '<div class="card"><h2>مراجعة الأسبوع</h2><div class="empty">مراجعة الأسبوع بتتلخّص في يوم النهارده. ارجع للنهارده تشوفها.</div><div style="margin-top:10px"><button class="btn sm" data-act="dtoday">ارجع للنهارده</button></div></div>';
    return weekCard(k);
  }
  function weekCard(k) {
    if (D.ui.page) return "";
    var tk = D.todayKey(), ws = D.weekStart(tk), keys = [], i;
    for (i = 0; i < 7; i++) keys.push(D.addDays(ws, i));
    var el = keys.filter(function(x) {
      return x <= tk;
    }), pws = D.addDays(ws, -7), pel = [];
    for (i = 0; i < el.length; i++) pel.push(D.addDays(pws, i));
    var A = D.agg(el), P = D.agg(pel), tr = [];
    el.forEach(function(x) {
      var m = D.dayM(x);
      if (m.tracked) tr.push({ k: x, s: m.score });
    });
    var h = '<div class="card wk"><h2>الأسبوع ده <small class="num">' + D.rangeLabel(ws, D.addDays(ws, 6)) + "</small></h2>";
    if (!A.tracked) {
      h += '<div class="muted" style="font-size:14px;margin:6px 0">لسه مفيش تسجيل الأسبوع ده. أول مهمة أو صلاة هتبدأ الملخص.</div>';
    } else {
      var av = Math.round(A.scoreSum / A.tracked), dl = "";
      if (P.tracked) {
        var d = av - Math.round(P.scoreSum / P.tracked);
        dl = d === 0 ? '<div class="muted" style="font-size:13px">زي نفس الفترة الأسبوع اللي فات</div>' : '<div style="font-size:13px;color:var(' + (d > 0 ? "--good" : "--danger") + ')">' + (d > 0 ? "▲ أحسن" : "▼ أقل") + " بـ " + Math.abs(d) + " نقطة من نفس الفترة الأسبوع اللي فات</div>";
      }
      h += '<div class="score-head"><div class="big num">' + av + '<small>%</small></div><div><div class="D.lvl">' + D.lvl(av) + '</div><div class="muted" style="font-size:13px;margin-top:2px">متوسط درجة اليوم (مهام + صلاة) · ' + A.tracked + " من " + el.length + " يوم</div>" + dl + "</div></div>";
      if (tr.length >= 2) {
        var b = tr.slice().sort(function(a, c) {
          return c.s - a.s;
        })[0], w = tr.slice().sort(function(a, c) {
          return a.s - c.s;
        })[0];
        if (b.k !== w.k && Math.round(b.s) !== Math.round(w.s)) h += '<div class="rw"><span>أحسن يوم</span><b>' + WD[D.wIdx(b.k)] + ' · <span class="num">' + Math.round(b.s) + '%</span></b></div><div class="rw"><span>أضعف يوم</span><b>' + WD[D.wIdx(w.k)] + ' · <span class="num">' + Math.round(w.s) + "%</span></b></div>";
      }
      h += '<div class="rw"><span>الصلاة</span><b class="num">' + A.pray + " من " + (D.elapsedN(el) || 1) * 5 + '</b></div><div class="rw"><span>المهام</span><b class="num">' + A.done + " من " + A.total + "</b></div>";
    }
    var cn = D.carryList().length;
    if (cn) h += '<div class="rw"><span>مهام متراكمة</span><b class="num">' + cn + "</b></div>";
    var gs = (D.goals.g || []).filter(function(x) {
      return !D.glowC(x) && (x.hz || x.dl || x.st && x.st.length);
    }).sort(function(a, c) {
      return (a.dl || "9") < (c.dl || "9") ? -1 : 1;
    }).slice(0, 3);
    gs.forEach(function(x) {
      var p = goalPct(x), st = goalStat(x);
      h += '<div class="gl"><div style="display:flex;justify-content:space-between;gap:8px"><span>' + D.esc(x.t) + hzTag(x) + '</span><b class="num">' + p + '%</b></div><div class="track"><span style="width:' + p + '%;background:var(--glow)"></span></div>' + (st ? '<div class="muted" style="font-size:12px;margin-top:4px">' + st + "</div>" : "") + "</div>";
    });
    var pr = wkRev(pws);
    if (pr && pr.n) h += '<div class="nudge">قرّرت الأسبوع اللي فات: «' + D.esc(pr.n) + "»</div>";
    var cr = wkRev(ws), isFri = D.parse(tk).getDay() === 5;
    if (D.ui.wrOpen) {
      h += '<label class="field-label" for="wrW">إيه اللي نجح الأسبوع ده؟</label><textarea id="wrW" maxlength="400">' + D.esc(D.ui.wrW !== void 0 ? D.ui.wrW : cr && cr.w || "") + '</textarea><label class="field-label" for="wrN">إيه اللي هغيّره الأسبوع الجاي؟</label><textarea id="wrN" maxlength="400">' + D.esc(D.ui.wrN !== void 0 ? D.ui.wrN : cr && cr.n || "") + '</textarea><div style="display:flex;gap:8px"><button class="btn primary" data-act="wrsave">حفظ المراجعة</button><button class="btn" data-act="wrcancel">إلغاء</button></div>';
    } else {
      if (cr && (cr.w || cr.n)) h += '<div class="rw" style="display:block">' + (cr.w ? '<div><span class="muted">نجح: </span>' + D.esc(cr.w) + "</div>" : "") + (cr.n ? '<div style="margin-top:4px"><span class="muted">هغيّر: </span>' + D.esc(cr.n) + "</div>" : "") + "</div>";
      else if (isFri) h += '<div class="nudge">النهارده آخر يوم في الأسبوع. خد دقيقتين وراجعه.</div>';
      h += '<div style="margin-top:10px"><button class="btn' + (isFri && !cr ? " primary" : "") + '" data-act="wropen">' + (cr ? "عدّل مراجعة الأسبوع" : "مراجعة الأسبوع") + "</button></div>";
    }
    return h + "</div>";
  }
  function wrCard(ws) {
    var r = wkRev(ws);
    if (!r || !r.w && !r.n) return "";
    return '<div class="card"><h2>مراجعة الأسبوع</h2>' + (r.w ? '<div style="margin-top:6px"><span class="muted">نجح: </span>' + D.esc(r.w) + "</div>" : "") + (r.n ? '<div style="margin-top:6px"><span class="muted">قرّرت تغيّر: </span>' + D.esc(r.n) + "</div>" : "") + "</div>";
  }
  function glowProg(x, on) {
    var st = x.st || [];
    if (!st.length && !x.dl) return "";
    var p = goalPct(x), h = "";
    if (st.length) h += '<span class="track" style="display:block;margin-top:8px;height:6px"><span style="width:' + p + '%;background:var(--glow)"></span></span><small class="muted num" style="display:block;margin-top:3px">' + st.filter(function(y) {
      return y.d;
    }).length + " من " + st.length + " خطوات · " + p + "%</small>";
    var sx = goalStat(x);
    if (sx && !on) h += '<small class="muted" style="display:block;margin-top:2px">' + sx + "</small>";
    if (st.length && !on) h += st.map(function(y) {
      return '<button class="stp' + (y.d ? " on" : "") + '" data-act="togglestep" data-arg="' + x.id + "|" + y.id + '">' + (y.d ? "☑ " : "☐ ") + D.esc(y.t) + "</button>";
    }).join("");
    return h;
  }
  function glowView() {
    var g = D.goals.g || [], pend = g.filter(function(x) {
      return !D.glowC(x);
    }), dn = g.filter(function(x) {
      return D.glowC(x);
    }).sort(function(a, b) {
      return D.glowC(a) < D.glowC(b) ? 1 : -1;
    });
    function li(x, on) {
      return '<li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="toggleglow" data-arg="' + x.id + '" aria-label="تم">' + (on ? "✓" : "") + '</button><span class="tx"' + (on ? ' style="color:var(--ink2)"' : "") + ">" + D.esc(x.t) + hzTag(x) + (x.ls ? '<br><small class="muted">آخر خطوة: ' + D.esc(x.ls) + "</small>" : "") + (x.nx && !on ? '<br><small class="muted">الجاية: ' + D.esc(x.nx) + "</small>" : "") + glowProg(x, on) + "</span>" + (on ? '<span class="meta num">' + D.shortD(D.glowC(x)) + "</span>" : x.r ? '<span class="meta num">⏰ ' + D.esc(x.r) + "</span>" : "") + '<button class="x ed" data-act="edit" data-arg="glow:' + x.id + '" aria-label="تعديل">✎</button><button class="x" data-act="delglow" data-arg="' + x.id + '" aria-label="احذف">×</button></li>';
    }
    var h = '<div class="pg" style="--pc:var(--glow)"><div class="card"><h2>Glow up ✨ <small class="num">' + (g.length ? dn.length + " من " + g.length + " اتحقق" : "") + '</small></h2><div class="addmini"><input type="text" id="glTx" placeholder="اكتب هدف جديد" aria-label="الهدف" data-enter="addglow" autocomplete="off"><input type="time" id="glRm" aria-label="وقت التنبيه" title="تنبيه يومي (اختياري)"><button class="btn primary" data-act="addglow">أضف</button></div></div>';
    if (!g.length) return h + '<div class="card"><div class="empty">مفيش أهداف لسه.</div></div></div>';
    h += '<div class="dh">لسه مستنية <span class="num">' + pend.length + "</span></div>" + (pend.length ? '<div class="card"><ul class="list prl">' + pend.map(function(x) {
      return li(x, false);
    }).join("") + "</ul></div>" : '<div class="card"><div class="empty">خلّصت كل أهدافك.</div></div>');
    if (dn.length) h += '<div class="dh">اتحققت <span class="num">' + dn.length + '</span></div><div class="card"><ul class="list prl">' + dn.map(function(x) {
      return li(x, true);
    }).join("") + "</ul></div>";
    return h + "</div>";
  }
  function syncView() {
    var h = '<div class="pgh"><b>الحفظ والمزامنة</b></div>';
    h += '<div class="card"><h2>الحفظ والمزامنة</h2><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="exportdata">تصدير نسخة احتياطية</button><button class="btn" data-act="importdata">استيراد نسخة</button><button class="btn" data-act="logout">تسجيل خروج / تبديل الحساب</button></div><input type="file" id="impF" accept=".json,application/json" hidden></div>';
    return h;
  }
  function connView() {
    var h = '<div class="pgh"><b>حالة الاتصال</b></div>';
    h += '<div class="card"><h2>حالة الاتصال</h2><div id="cnBody">' + D.connBody() + '</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="retrynow">إعادة المحاولة الآن</button></div></div>';
    return h;
  }
  function settingsView() {
    var n = D.pending();
    var h = '<div class="pgh"><b>الإعدادات</b></div>';
    h += '<div class="card"><h2>حالة الاتصال</h2><div id="cnBody">' + D.connBody() + '</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="btn" data-act="retrynow">إعادة المحاولة الآن</button></div></div>';
    h += '<div class="card"><h2>الإشعارات</h2><div class="muted" style="font-size:13px;margin-top:8px">تذكيرات الأوراد والمهام والمواعيد بتتجدول على الموبايل نفسه، وبتشتغل والتطبيق مقفول.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn primary" data-act="notif">تفعيل الإشعارات</button><button class="btn" data-act="notifstatus">حالة الإشعارات</button></div></div>';
    if (window.yawmiAlarmState) {
      h += '<div class="card"><h2>منبه المواعيد</h2><div id="alarmBody" class="muted" style="font-size:13px;margin-top:8px">جارٍ الفحص…</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="alarmtest">جرّب التنبيه دلوقتي</button><button class="btn" data-act="alarmset">إعدادات الشاشة الكاملة</button></div></div>';
    }
    h += '<div class="card"><h2>الحفظ والمزامنة</h2><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="exportdata">تصدير نسخة احتياطية</button><button class="btn" data-act="importdata">استيراد نسخة</button></div><input type="file" id="impF" accept=".json,application/json" hidden><div class="muted" style="font-size:13px;margin-top:10px">' + (n ? "مستني يرفع: " + n + " تعديل. سيب التطبيق مفتوح على النت لحد ما يخلص." : "كل حاجة متزامنة مع حسابك.") + "</div></div>";
    h += '<div class="card"><h2>مشاركة البيانات</h2><div class="muted" style="font-size:13px;margin-top:8px">اختار كل البيانات أو أقسام معينة، وابعتها لأي مكان بنفسك.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="shareopen">مشاركة البيانات</button></div></div>';
    h += '<div class="card"><h2>استخدام التطبيقات</h2><div class="muted" style="font-size:13px;margin-top:8px">قد إيه قعدت على كل تطبيق في آخر ٢٤ ساعة، من سجل أندرويد نفسه. محتاج صلاحية «الوصول للاستخدام».</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="tab" data-arg="usage">افتح سجل الاستخدام</button></div></div>';
    var appearance = window.__yawmiTheme();
    h += '<div class="card appearance"><h2>المظهر</h2><label class="field-label" for="themeL">الثيم</label><select id="themeL">' + [["night", "ليل سينمائي"], ["dawn", "فجر دافي"], ["forest", "غابة هادية"], ["dusk", "بنفسج الغروب"]].map(function(option) {
      return '<option value="' + option[0] + '"' + (appearance === option[0] ? " selected" : "") + ">" + option[1] + "</option>";
    }).join("") + "</select></div>";
    h += '<div class="card"><h2>الحساب</h2><div class="muted" style="font-size:13px;margin-top:8px">الخروج بيرجّعك لشاشة الدخول. بياناتك بتفضل على الجهاز زي ما هي، ومفيش حاجة بتتمسح.</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn" data-act="logout">تسجيل الخروج</button></div><div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><button class="btn" data-act="wipelocal" style="color:var(--danger)">مسح بيانات الجهاز</button><div class="muted" style="font-size:12px;margin-top:6px">ده بيمسح اللي محفوظ على الموبايل بس، واللي متزامن بيرجع لما تدخل تاني.</div></div></div>';
    return h;
  }
  function goalsView() {
    return glowView();
  }
  function dr() {
    return D.ui.cmDraft || (D.ui.cmDraft = { n: "", d: "", t: "", r: "", gs: [] });
  }
  function cmSave() {
    var C = dr();
    C.n = D.val("cmN");
    C.d = D.val("cmD");
    C.t = D.val("cmT");
    C.r = D.val("cmR");
  }
  function cmDraftGoals() {
    var g = dr().gs;
    return '<div class="field-label" style="margin-top:10px;display:block">أهداف المعسكر</div>' + (g.length ? '<ul class="list tk">' + g.map(function(x, i) {
      return '<li><span class="tx">' + D.esc(x) + '</span><button class="x" data-act="cmgdel" data-arg="' + i + '" aria-label="احذف">×</button></li>';
    }).join("") + "</ul>" : "") + '<div class="addmini"><input type="text" id="cmGn0" placeholder="اكتب هدف واضغط أضف" aria-label="هدف المعسكر" data-enter="cmgadd" autocomplete="off"><button class="btn primary" data-act="cmgadd">أضف</button></div>';
  }
  function cgPage(k, d) {
    var c = D.goals.camp, g = (c && c.gs || []).filter(function(x) {
      return !x.s || x.s <= k;
    }), n = Math.round((D.parse(k) - D.parse(c.s)) / 864e5) + 1, done = g.filter(function(x) {
      return d.cg && d.cg[x.id];
    }).length;
    var h = '<div class="card"><h2>أهداف المعسكر <small class="num">يوم ' + n + " من " + c.d + (g.length ? " · " + done + " من " + g.length : "") + "</small></h2>";
    if (!g.length) return h + '<div class="empty">مفيش أهداف لسه. ضيفها من تاب المعسكر (☰).</div></div>';
    return h + '<ul class="list tk">' + g.map(function(x) {
      var on = !!(d.cg && d.cg[x.id]);
      return '<li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="cgt" data-arg="' + x.id + '" aria-label="تم">' + (on ? "✓" : "") + '</button><span class="tx">' + D.esc(x.t) + "</span></li>";
    }).join("") + "</ul></div>";
  }
  function rvPage(k, d) {
    var r = d.rv || {}, rid = "rvL" + k.replace(/-/g, "");
    var h = '<div class="card"><h2>مراجعة اليوم</h2>';
    [["e", "الطاقة"], ["m", "المزاج"], ["f", "التركيز"]].forEach(function(x) {
      h += '<div class="field-label" style="margin-top:12px">' + x[1] + '</div><div class="row" style="gap:6px">' + [1, 2, 3, 4, 5].map(function(n) {
        return '<button class="chip num" data-act="rvset" data-arg="' + x[0] + ":" + n + '" aria-pressed="' + (r[x[0]] === n) + '">' + n + "</button>";
      }).join("") + "</div>";
    });
    return h + '<label class="field-label" for="' + rid + '" style="margin-top:14px;display:block">أهم درس النهارده</label><textarea id="' + rid + '" rows="3" style="width:100%" placeholder="اكتب أهم حاجة اتعلمتها" aria-label="الدرس">' + D.esc(r.l || "") + '</textarea><div style="margin-top:12px"><button class="btn primary" data-act="rvsave">احفظ</button></div></div>';
  }
  function hfCap() {
    D.ui.hf = D.ui.hf || { perm: true, n: 30, lv: false, t: "", lvs: [], q: false };
    var t = D.gid("hbTx");
    if (t) D.ui.hf.t = t.value;
    var n = D.gid("hbN");
    if (n) {
      var v = parseInt(D.digits(n.value), 10);
      if (v > 0) D.ui.hf.n = v;
    }
    var rr = D.gid("hbR");
    if (rr) D.ui.hf.r = rr.value;
    if (D.ui.hf.lvs) D.ui.hf.lvs.forEach(function(l, i) {
      var a = D.gid("hbLn" + i), b = D.gid("hbLd" + i);
      if (a) l.n = a.value;
      if (b) {
        var d = parseInt(D.digits(b.value), 10);
        l.d = d > 0 ? d : "";
      }
    });
  }
  function taskIcon(t) {
    for (var i = 0; i < D.TICONS.length; i++) if (D.TICONS[i][0].test(t)) return D.TICONS[i][1];
    return "📝";
  }
  return { goalsTop, goalPct, goalTime, goalStat, hzTag, wkRev, weekPage, weekCard, wrCard, glowProg, glowView, syncView, connView, settingsView, goalsView, dr, cmSave, cmDraftGoals, cgPage, rvPage, hfCap, taskIcon };
}

// src/data/imgstore.ts
function imgStore(D) {
  function readImg(file, cb) {
    var fr = new FileReader();
    fr.onerror = function() {
      cb(null);
    };
    fr.onload = function() {
      var im = new Image();
      im.onerror = function() {
        cb(null);
      };
      im.onload = function() {
        try {
          var u = null, tries = [[800, 0.6], [800, 0.45], [600, 0.45], [480, 0.4]];
          for (var ti = 0; ti < tries.length; ti++) {
            var sc = Math.min(1, tries[ti][0] / Math.max(im.width, im.height)), c = document.createElement("canvas");
            c.width = Math.max(1, Math.round(im.width * sc));
            c.height = Math.max(1, Math.round(im.height * sc));
            var x = c.getContext("2d");
            x.fillStyle = "#fff";
            x.fillRect(0, 0, c.width, c.height);
            x.drawImage(im, 0, 0, c.width, c.height);
            u = c.toDataURL("image/jpeg", tries[ti][1]);
            if (u.length <= 18e4) break;
          }
          cb(u);
        } catch (e) {
          cb(null);
        }
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  function idb() {
    if (!D.idbP) D.idbP = new Promise(function(ok, no) {
      try {
        var r = indexedDB.open("yawmi-img", 2);
        r.onupgradeneeded = function() {
          var d = r.result;
          if (!d.objectStoreNames.contains("f")) d.createObjectStore("f");
        };
        r.onsuccess = function() {
          ok(r.result);
        };
        r.onerror = function() {
          no(r.error);
        };
      } catch (e) {
        no(e);
      }
    });
    return D.idbP;
  }
  function idbDo(mode, fn) {
    return idb().then(function(db) {
      return new Promise(function(ok, no) {
        var tx = db.transaction("f", mode), q = fn(tx.objectStore("f"));
        tx.oncomplete = function() {
          ok(q && q.result);
        };
        tx.onerror = tx.onabort = function() {
          no(tx.error);
        };
      });
    });
  }
  function imgPut(id, u) {
    return idbDo("readwrite", function(s) {
      return s.put(u, id);
    });
  }
  function imgGet(id) {
    return idbDo("readonly", function(s) {
      return s.get(id);
    }).catch(function() {
      return null;
    });
  }
  function imgDel(id) {
    return idbDo("readwrite", function(s) {
      return s.delete(id);
    }).catch(function() {
    });
  }
  function scaleImg(src, max, q, cb) {
    var im = new Image();
    im.onerror = function() {
      cb(null);
    };
    im.onload = function() {
      try {
        var sc = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(im.width * sc));
        c.height = Math.max(1, Math.round(im.height * sc));
        var x = c.getContext("2d");
        x.fillStyle = "#fff";
        x.fillRect(0, 0, c.width, c.height);
        x.drawImage(im, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", q));
      } catch (e) {
        cb(null);
      }
    };
    im.src = src;
  }
  function readImg2(file, cb) {
    var fr = new FileReader();
    fr.onerror = function() {
      cb(null);
    };
    fr.onload = function() {
      scaleImg(fr.result, 1600, 0.8, function(full) {
        if (!full) return cb(null);
        scaleImg(full, 360, 0.6, function(t) {
          cb(t ? { t, f: full } : null);
        });
      });
    };
    fr.readAsDataURL(file);
  }
  function assetsNs() {
    if (!D.astP) D.astP = Promise.resolve(window.claude && window.claude.use ? window.claude.use("assets") : null).catch(function() {
      return null;
    });
    return D.astP;
  }
  function delAsset(a) {
    assetsNs().then(function(as) {
      if (as) return as.delete(a);
    }).catch(function() {
    });
  }
  function dataBlob(u) {
    var p = u.split(","), b = atob(p[1]), a = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return new Blob([a], { type: "image/jpeg" });
  }
  function packFull(full, cb) {
    scaleImg(full, 1280, 0.7, function(u) {
      if (u && u.length > 34e4) return scaleImg(full, 1e3, 0.6, function(v) {
        cb(v || u);
      });
      cb(u);
    });
  }
  function pumpUp() {
    if (D.upBusy || !D.upQ.length) return;
    D.upBusy = true;
    var id = D.upQ.shift(), done = function() {
      D.upBusy = false;
      setTimeout(pumpUp, 300);
    };
    assetsNs().then(function(as) {
      var m = D.moms[id];
      if (!as || !m || m.aid || !m.img) return;
      var th = m.img;
      return imgGet(id).then(function(full) {
        if (!full) return;
        return new Promise(function(ok) {
          packFull(full, ok);
        }).then(function(u) {
          if (!u) return;
          var blob = dataBlob(u);
          return as.list().then(function(l) {
            var q = l.usage;
            if (q.files >= q.maxFiles || q.bytes + blob.size > q.maxBytes * 0.9) {
              if (!D.upWarned) {
                D.upWarned = true;
                D.toast("مساحة الصور قربت تخلص");
              }
              D.upQ.length = 0;
              return;
            }
            return as.upload(blob).then(function(r) {
              var cur = D.moms[id];
              if (!cur || cur.img !== th || cur.aid) {
                as.delete(r.id).catch(function() {
                });
                return;
              }
              cur.aid = r.id;
              cur.u = Date.now();
              commitMom(id);
            });
          });
        });
      });
    }).catch(function(e) {
      if (e && e.code === "rate_limited") D.upQ.length = 0;
    }).then(done);
  }
  function backfill() {
    Object.keys(D.moms).forEach(function(i) {
      var m = D.moms[i];
      if (m.img && !m.aid && D.upQ.indexOf(i) < 0) D.upQ.push(i);
    });
    pumpUp();
  }
  function blobData(b) {
    return new Promise(function(ok, no) {
      var fr = new FileReader();
      fr.onload = function() {
        ok(fr.result);
      };
      fr.onerror = no;
      fr.readAsDataURL(b);
    });
  }
  function fullPhoto(m) {
    return imgGet(m.id).then(function(u) {
      if (u) return u;
      if (!m.aid) return null;
      return fetch("/_blob/" + m.aid).then(function(r) {
        if (!r.ok) throw 0;
        return r.blob();
      }).then(blobData);
    }).catch(function() {
      return null;
    });
  }
  function collectPhotos() {
    var ids = Object.keys(D.moms).filter(function(i) {
      return D.moms[i].img;
    }), p = {}, bad = 0, n = 0;
    return new Promise(function(done) {
      (function next() {
        if (n >= ids.length) return done({ p, bad });
        var batch = ids.slice(n, n + 4);
        n += 4;
        Promise.all(batch.map(function(i) {
          return fullPhoto(D.moms[i]).then(function(u) {
            if (u) p[i] = u;
            else bad++;
          });
        })).then(next);
      })();
    });
  }
  function migrateImgs() {
    Object.keys(D.moms).forEach(function(id) {
      var m = D.moms[id], old = m.img;
      if (!old || old.length < 6e4 || D.migrating[id]) return;
      D.migrating[id] = 1;
      imgPut(id, old).then(function() {
        scaleImg(old, 360, 0.6, function(t) {
          if (t && D.moms[id] && D.moms[id].img === old) {
            D.moms[id].img = t;
            D.moms[id].u = Date.now();
            commitMom(id);
            D.upQ.push(id);
            pumpUp();
          }
          D.migrating[id] = 0;
        });
      }).catch(function() {
        D.migrating[id] = 0;
      });
    });
  }
  function commitMom(id) {
    var k = "m:" + id;
    D.ver[k] = (D.ver[k] || 0) + 1;
    D.dirty[k] = true;
    D.saveLocal();
    D.queue(k);
    D.render();
  }
  return { readImg, idb, idbDo, imgPut, imgGet, imgDel, scaleImg, readImg2, assetsNs, delAsset, dataBlob, packFull, pumpUp, backfill, blobData, fullPhoto, collectPhotos, migrateImgs, commitMom };
}

// src/data/sync.ts
function sync(D) {
  function remItems() {
    return D.buildReminders(D.days, D.goals, /* @__PURE__ */ new Date(), {
      key: D.key,
      addDays: D.addDays,
      parse: D.parse,
      getDay: D.getDay,
      WRD: D.WRD,
      glowC: D.glowC,
      habEnd: D.habEnd,
      remPad: D.remPad,
      remMins: D.remMins
    });
  }
  function syncRem() {
    clearTimeout(D.remT);
    D.remT = setTimeout(function() {
      var items = remItems();
      try {
        var ssn = D.window.__ssnAlarm;
        if (ssn && ssn.ms) items = items.concat([ssn]);
      } catch (e) {
      }
      try {
        if (D.window.YawmiNative && YawmiNative.setTasks) YawmiNative.setTasks(items);
      } catch (e) {
      }
      var w = D.window.YAWMI && YAWMI.worker;
      if (!w || /PASTE/.test(w)) return;
      var sig = JSON.stringify(items);
      if (sig === D.localStorage.getItem("yawmi_rsig")) return;
      var cu = null;
      try {
        cu = D.firebase.auth().currentUser;
      } catch (e) {
      }
      if (!cu) return;
      cu.getIdToken().then(function(tk) {
        return D.fetch(w + "/sync", { method: "POST", headers: { Authorization: "Bearer " + tk }, body: JSON.stringify({ items }) }).then(function(r) {
          if (r.ok) D.localStorage.setItem("yawmi_rsig", sig);
        });
      }).catch(function() {
      });
    }, 1500);
  }
  function commit(k) {
    var now = Date.now();
    if (k === "state") D.st.u = now;
    else if (k === "goals") D.goals.u = now;
    else if (D.days[k]) D.days[k].u = now;
    D.saveLocal();
    queue(k);
    D.render();
    if (/^\d{4}-/.test(k) || k === "goals") syncRem();
  }
  function queue(k) {
    D.dirty[k] = true;
    D.ver[k] = (D.ver[k] || 0) + 1;
    D.saveOutbox();
    clearTimeout(D.timers[k]);
    D.timers[k] = setTimeout(function() {
      flush(k);
    }, 400);
    D.showStatus();
  }
  function remoteOf(k) {
    if (k === "goals") return { id: "goals", body: Object.assign({}, D.goals) };
    if (k === "state") return { id: "state", body: { rideStart: D.st.rideStart || null, rideEnd: D.st.rideEnd || null, seed1: !!D.st.seed1, u: D.st.u } };
    if (k.indexOf("m:") === 0) {
      var m = D.moms[k.slice(2)];
      return { id: "m-" + k.slice(2), del: !m, body: m && JSON.parse(JSON.stringify(m)) };
    }
    return { id: "d-" + k, body: Object.assign({}, D.norm(D.days[k])) };
  }
  function flush(k) {
    if (!D.col || !D.dirty[k]) return;
    var v = D.ver[k], r = remoteOf(k);
    var body = r.body;
    try {
      body = JSON.parse(JSON.stringify(r.body));
    } catch (e) {
      body = r.body;
    }
    D.chain[k] = (D.chain[k] || Promise.resolve()).then(function() {
      return r.del ? D.col.doc(r.id).delete() : D.col.doc(r.id).set(body);
    }).then(function() {
      if (D.ver[k] === v) {
        delete D.dirty[k];
        D.saveOutbox();
      }
      D.lastOk = Date.now();
      D.conn.lastUp = D.lastOk;
      D.retry.n = 0;
      D.showStatus();
    }).catch(function() {
      backoff(k);
    });
  }
  function backoff(k) {
    D.retry.n++;
    var ms = Math.min(3e5, 2e3 * Math.pow(2, Math.min(D.retry.n, 8))) * (0.7 + Math.random() * 0.6);
    clearTimeout(D.timers[k]);
    D.timers[k] = setTimeout(function() {
      flush(k);
    }, ms);
    D.setStatus("err", "فشل الرفع، هيعيد المحاولة (" + D.pending() + ")");
  }
  function flushAll() {
    D.retry.n = 0;
    Object.keys(D.dirty).forEach(function(k) {
      clearTimeout(D.timers[k]);
      flush(k);
    });
    D.showStatus();
  }
  function applySnapshot(snap) {
    try {
      applySnapshot2(snap);
      D.migrateImgs();
    } catch (e) {
      D.setStatus("err", "مشكلة في قراءة البيانات");
    }
  }
  function applySnapshot2(snap) {
    var before = JSON.stringify([D.days, D.goals, D.st, D.moms]), wasSynced = D.synced, fromCache = snap.metadata && snap.metadata.fromCache;
    var seen = {}, behind = {};
    snap.docs.forEach(function(doc) {
      var id = doc.id, data = JSON.parse(JSON.stringify(doc.data() || {})), u = typeof data.u === "number" ? data.u : 0, k, cur, apply, mid;
      if (id === "goals") {
        k = "goals";
        cur = D.goals.u || 0;
        apply = function() {
          D.goals = Object.assign({ pray: 5, taskRate: 80 }, data);
        };
      } else if (id === "state") {
        k = "state";
        cur = D.st.u || 0;
        apply = function() {
          D.st = { rideStart: typeof data.rideStart === "number" ? data.rideStart : null, rideEnd: typeof data.rideEnd === "number" ? data.rideEnd : null, seed1: !!data.seed1, u };
        };
      } else if (id.indexOf("m-") === 0) {
        mid = id.slice(2);
        k = "m:" + mid;
        seen[k] = 1;
        if (D.gone[mid]) return;
        cur = D.moms[mid] ? D.moms[mid].u || 0 : -1;
        apply = function() {
          D.moms[mid] = D.normMom(data, mid);
        };
      } else if (id.indexOf("d-") === 0) {
        k = id.slice(2);
        cur = D.days[k] ? D.days[k].u || 0 : -1;
        apply = function() {
          D.days[k] = D.norm(data);
        };
      } else return;
      seen[k] = 1;
      if (D.dirty[k]) return;
      if (u >= cur) apply();
      else behind[k] = 1;
    });
    if (!fromCache) {
      if (!D.synced) {
        Object.keys(D.days).forEach(function(k) {
          if (!seen[k] || behind[k]) queue(k);
        });
        if ((!seen.goals || behind.goals) && D.goals.u) queue("goals");
        if ((!seen.state || behind.state) && D.st.u) queue("state");
        Object.keys(D.moms).forEach(function(i) {
          var mk = "m:" + i;
          if (!seen[mk] || behind[mk]) queue(mk);
        });
        if (!D.st.seed1) {
          D.st.seed1 = true;
          D.st.u = Date.now();
          queue("state");
        }
      } else if (snap.docs.length) Object.keys(D.moms).forEach(function(i) {
        if (!seen["m:" + i] && !D.dirty["m:" + i] && Date.now() - (D.moms[i].u || 0) > 6e4) delete D.moms[i];
      });
      Object.keys(D.gone).forEach(function(i) {
        if (!seen["m:" + i] && !D.dirty["m:" + i]) delete D.gone[i];
      });
      D.synced = true;
      D.lastOk = Date.now();
      clearTimeout(D.loadTimer);
      D.saveOutbox();
      flushAll();
    }
    D.saveLocal();
    if (!D.snapShown || JSON.stringify([D.days, D.goals, D.st, D.moms]) !== before) {
      D.snapShown = true;
      D.render();
    }
  }
  function initStore() {
    var c = D.window.claude;
    if (!c || !c.use) {
      D.setStatus("err", "على الجهاز بس");
      return;
    }
    D.loadTimer = setTimeout(function() {
      if (!D.synced) D.setStatus("err", "مش قادر يتصل، بيانات الجهاز بس");
    }, 1e4);
    Promise.all([c.use("db"), c.use("user")]).then(function(r) {
      var db = r[0], user = r[1];
      if (!db || !user) {
        D.setStatus("err", "على الجهاز بس");
        clearTimeout(D.loadTimer);
        return;
      }
      return user.id().then(function(id) {
        if (!id) {
          D.setStatus("err", "سجّل دخول عشان المزامنة");
          clearTimeout(D.loadTimer);
          if (!D.authHooked) {
            D.authHooked = true;
            try {
              D.firebase.auth().onAuthStateChanged(function(u) {
                if (u) initStore();
              });
            } catch (e) {
            }
          }
          return;
        }
        D.col = db.collection("data/users/" + id);
        try {
          if (D.hlock) D.hlock.init(D.col);
        } catch (e) {
        }
        D.col.onSnapshot(applySnapshot, function() {
          D.setStatus("err", "فشل الاتصال، بيانات الجهاز بس");
        });
      });
    }).catch(function() {
      D.setStatus("err", "على الجهاز بس");
      clearTimeout(D.loadTimer);
    });
  }
  return { remItems, syncRem, commit, queue, remoteOf, flush, backoff, flushAll, applySnapshot, applySnapshot2, initStore };
}

// src/screens/cmdbar.ts
function cmdBar(D) {
  function cmdChipAdd(p) {
    D.CMDHITN++;
    D.CMDHITS["h" + D.CMDHITN] = p;
    return "h" + D.CMDHITN;
  }
  function cmdRunPlan(p, lbl) {
    if (p && p.p && p.label !== void 0) {
      lbl = p.label;
      p = p.p;
    }
    D.CMDPEND = null;
    var label = lbl || p && p.label || "تمام";
    D.cmdLogAdd({ w: "u", t: label });
    var res;
    try {
      res = D.cmdDo(p);
    } catch (e) {
      res = { say: "مش قدرت أنفذ." };
    }
    cmdDone(label, res);
  }
  function cmdClear() {
    if (typeof confirm === "function" && !confirm("تمسح المحادثة كلها؟")) return;
    D.CMDGEN++;
    D.CMDLOG = [];
    D.CMDBATCH = null;
    D.CMDPEND = null;
    D.CMDLAST = null;
    D.CMDCTX = [];
    D.CMDUNDO = {};
    D.CMDSEQ = 0;
    D.CMDSLEARN = null;
    D.CMDNOTE = null;
    D.CMDAMB = null;
    D.CMDSENT = "";
    D.CMDASK = null;
    D.CMDHITS = {};
    D.CMDHITN = 0;
    try {
      localStorage.removeItem("yawmi.cmd");
      localStorage.removeItem("yawmi.ctx");
      localStorage.removeItem("yawmi.last");
    } catch (e) {
    }
    D.cmdDrawLog();
    D.toast("مسحت المحادثة.");
  }
  let unwatchChatViewport = null;
  function cmdClose() {
    if (unwatchChatViewport) {
      unwatchChatViewport();
      unwatchChatViewport = null;
    }
    var b = D.gid("cmdPage");
    if (b && b.parentNode) b.parentNode.removeChild(b);
  }
  function watchChatViewport(box, field) {
    const thread = box.querySelector("#cmdThread");
    const viewport = window.visualViewport;
    let frame2 = 0;
    function update() {
      if (frame2) return;
      frame2 = requestAnimationFrame(() => {
        frame2 = 0;
        if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
        if (viewport) {
          const top = Math.max(0, viewport.offsetTop);
          const bottom = Math.max(0, document.documentElement.clientHeight - viewport.height - top);
          box.style.top = top ? top + "px" : "";
          box.style.bottom = bottom ? bottom + "px" : "";
        }
        thread.scrollTop = thread.scrollHeight;
      });
    }
    field.addEventListener("focus", update);
    window.addEventListener("resize", update);
    viewport == null ? void 0 : viewport.addEventListener("resize", update);
    viewport == null ? void 0 : viewport.addEventListener("scroll", update);
    update();
    return () => {
      if (frame2) cancelAnimationFrame(frame2);
      field.removeEventListener("focus", update);
      window.removeEventListener("resize", update);
      viewport == null ? void 0 : viewport.removeEventListener("resize", update);
      viewport == null ? void 0 : viewport.removeEventListener("scroll", update);
    };
  }
  function cmdOpen() {
    cmdClose();
    var lineIcon = (shape) => '<svg class="chat-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shape + "</svg>";
    var mic = D.cmdVoiceReady() ? '<button class="btn" id="cmdMic" data-act="cmdvoice" aria-label="اتكلم بدل ما تكتب" style="min-width:48px;font-size:18px">' + lineIcon('<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6"/>') + "</button>" : "";
    var box = document.createElement("div");
    box.id = "cmdPage";
    box.className = "chatpg";
    box.setAttribute("dir", "rtl");
    box.innerHTML = '<div class="chathead"><button class="ic" data-act="cmdclose" aria-label="اقفل">' + lineIcon('<path d="m6 6 12 12M18 6 6 18"/>') + '</button><div class="tt">الإدارة</div><button class="ic" data-act="cmdclear" aria-label="امسح المحادثة">' + lineIcon('<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>') + '</button></div><div class="thread" id="cmdThread"></div><div class="chatbar"><div class="row"><textarea id="cmdIn" rows="1" placeholder="اكتب أو قول أمرك" enterkeyhint="enter" autocomplete="off"></textarea><button class="btn primary" data-act="cmdsend">نفّذ</button>' + mic + "</div></div>";
    document.body.appendChild(box);
    const field = box.querySelector("#cmdIn");
    const thread = box.querySelector("#cmdThread");
    field.addEventListener("input", () => {
      const pinned = thread.scrollHeight - thread.clientHeight - thread.scrollTop <= 2;
      field.style.height = "";
      if (field.value) field.style.height = field.scrollHeight + 2 + "px";
      if (pinned) thread.scrollTop = thread.scrollHeight;
    });
    unwatchChatViewport = watchChatViewport(box, field);
    D.cmdDrawLog();
    setTimeout(() => {
      if (box.isConnected) {
        field.focus();
        field.setSelectionRange(field.value.length, field.value.length);
      }
    }, 80);
  }
  function cmdWaitClear() {
    for (var i = D.CMDLOG.length - 1; i >= 0; i--) if (D.CMDLOG[i] && D.CMDLOG[i].wait) D.CMDLOG.splice(i, 1);
  }
  function cmdDone(raw, res) {
    try {
      D.cmdCtxAdd(raw, res && res.say || "");
    } catch (e) {
    }
    cmdFinish(res);
  }
  function cmdFinish(res) {
    cmdWaitClear();
    var say = String(res.say || "");
    var m = { w: "a", t: say };
    if (res.list && res.list.length > 1) {
      m.list = res.list.slice();
      m.head = res.head || "";
      m.t = "";
    }
    var opts = D.cmdOptsFor();
    if (opts) m.opts = opts;
    D.cmdLogAdd(m);
    if (res.undo) D.CMDUNDO[m.id] = res.undo;
    if (D.CMDSLEARN) {
      D.cmdLogAdd({ w: "a", t: "حفظت الجملة دي — المرة الجاية هنفذها على طول.", sys: 1 });
      D.CMDSLEARN = null;
    }
    if (D.CMDNOTE) {
      D.cmdLogAdd({ w: "a", t: D.CMDNOTE.t, sys: 1, act: D.CMDNOTE.act });
      D.CMDNOTE = null;
    }
    try {
      localStorage.setItem("yawmi.last", JSON.stringify(D.CMDLAST));
    } catch (e) {
    }
    D.cmdDrawLog();
    if (res.close) {
      cmdClose();
      D.toast(say || "تمام");
      return;
    }
    try {
      D.hap(12);
    } catch (e) {
    }
  }
  function cmdAiReady() {
    try {
      return localStorage.getItem("yawmi.ai") !== "0" && !!cmdAiUrl();
    } catch (e) {
      return false;
    }
  }
  function cmdAiUrl() {
    try {
      var u = localStorage.getItem("yawmi.ai.url");
      if (u) return u;
      var w = window.YAWMI && window.YAWMI.worker || "";
      return w ? w.replace(/\/+$/, "") + "/ai" : "";
    } catch (e) {
      return "";
    }
  }
  return { cmdChipAdd, cmdRunPlan, cmdClear, cmdClose, cmdOpen, cmdWaitClear, cmdDone, cmdFinish, cmdAiReady, cmdAiUrl };
}

// src/screens/render.ts
function renderer(D) {
  function movePill() {
    var ap = D.gid("app");
    if (ap) ap.classList.toggle("sub", !!D.ui.page);
    if (ap) ap.classList.toggle("sec", D.ui.tab === "review" || D.ui.tab === "goals" || D.ui.tab === "admin" || D.ui.tab === "where" || D.ui.tab === "camp" || D.ui.tab === "conn" || D.ui.tab === "sync" || D.ui.tab === "habsx" || D.ui.tab === "spend" || D.ui.tab === "moments" || D.ui.tab === "fun" || D.ui.tab === "cal" || D.ui.tab === "settings" || D.ui.tab === "usage" || D.ui.tab === "session" || D.ui.tab === "search" || D.ui.tab === "exams");
    var b = document.querySelector('.tabs button[aria-selected="true"]'), p = D.gid("pill");
    if (p) p.style.opacity = b ? 1 : 0;
    Array.prototype.forEach.call(document.querySelectorAll("#menuP button"), function(x) {
      x.setAttribute("aria-current", String(x.getAttribute("data-arg") === D.ui.tab || x.getAttribute("data-act") === "go" + D.ui.tab));
    });
    if (!b || !p) return;
    if (!D.pillInit) {
      p.style.transition = "none";
      p.style.left = b.offsetLeft + "px";
      p.style.width = b.offsetWidth + "px";
      void p.offsetWidth;
      p.style.transition = "";
      D.pillInit = true;
    } else {
      p.style.left = b.offsetLeft + "px";
      p.style.width = b.offsetWidth + "px";
    }
  }
  function render() {
    try {
      if (window.yawmiWidgetPush) window.yawmiWidgetPush();
    } catch (e) {
    }
    navTrack();
    D.view.classList.remove("swap");
    var keep = [];
    Array.prototype.forEach.call(D.view.querySelectorAll("input[id],textarea[id],select[id]"), function(el) {
      if (el.type === "file") return;
      keep.push({ id: el.id, v: el.value, f: document.activeElement === el, s: el.selectionStart, e: el.selectionEnd });
    });
    var scrollY = window.scrollY;
    var html = D.ui.page === "wird" ? D.wirdPage() : D.ui.page === "feeds" ? D.feedsView() : D.ui.tab === "day" ? D.dayView() : D.ui.tab === "month" ? D.monthView() : D.ui.tab === "review" ? D.reviewView() : D.ui.tab === "where" ? D.whereView() : D.ui.tab === "camp" ? D.campView() : D.ui.tab === "conn" ? D.connView() : D.ui.tab === "sync" ? D.syncView() : D.ui.tab === "habsx" ? D.habsxView() : D.ui.tab === "spend" || D.ui.tab === "moments" || D.ui.tab === "fun" ? D.dayView() : D.ui.tab === "cal" ? D.calView() : D.ui.tab === "search" ? D.searchView() : D.ui.tab === "usage" ? D.usageView() : D.ui.tab === "settings" ? D.settingsView() : D.ui.tab === "exams" ? D.examsView() : D.ui.tab === "study" ? D.studyView() : D.ui.tab === "session" ? D.sessionView() : D.goalsView();
    if (D.ui.tab === "admin") html = D.adminView();
    D.view.innerHTML = html;
    try {
      D.view.setAttribute("data-tab", D.ui.tab);
    } catch (e) {
    }
    keep.forEach(function(o) {
      var el = D.gid(o.id);
      if (!el) return;
      if (el.type !== "checkbox" && !el.hasAttribute("data-goal")) el.value = o.v;
      if (el.hasAttribute("data-goal") && o.f) el.value = o.v;
      if (o.f) {
        el.focus();
        try {
          el.setSelectionRange(o.s, o.e);
        } catch (e) {
        }
      }
    });
    if (window.scrollY !== scrollY) window.scrollTo(0, scrollY);
    Array.prototype.forEach.call(document.querySelectorAll(".tabs button"), function(b) {
      b.setAttribute("aria-selected", b.getAttribute("data-arg") === D.ui.tab);
    });
    movePill();
    try {
      D.initScrollers();
    } catch (e) {
    }
    try {
      if (window.YawmiMap) YawmiMap.autoMount();
    } catch (e) {
    }
    if (D.ui.tab === "settings") setTimeout(function() {
      try {
        D.alarmPaint();
      } catch (e) {
      }
    }, 60);
    if (D.ui.tab === "usage") setTimeout(function() {
      try {
        D.usagePaint();
      } catch (e) {
      }
    }, 60);
    if (D.ui.tab === "where") setTimeout(function() {
      try {
        D.mapPaint();
      } catch (e) {
      }
    }, 40);
    try {
      if (D.habLeft) D.habLeft(D.ui.tab === "habsx" || D.ui.tab === "admin" || D.ui.tab === "day" && (D.ui.dsub || "pray") === "habits" && !D.ui.page);
    } catch (e) {
    }
  }
  function fadeIn(ms, dir) {
    if (!D.view.animate || window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    if (D.viewAnim) D.viewAnim.cancel();
    var rtl = true;
    try {
      rtl = getComputedStyle(document.body).direction === "rtl";
    } catch (e) {
    }
    var s = (dir < 0 ? -1 : 1) * (rtl ? -1 : 1) * 18;
    D.viewAnim = D.view.animate([{ opacity: 0, transform: "translateX(" + s + "px)" }, { opacity: 1, transform: "none" }], { duration: ms, easing: "cubic-bezier(.2,.7,.2,1)" });
  }
  function swap() {
    fadeIn(260, 1);
  }
  function swapBack() {
    fadeIn(220, -1);
  }
  function swapLite() {
    fadeIn(200, 1);
  }
  function soft() {
    D.view.classList.add("soft");
    clearTimeout(D.softT);
    D.softT = setTimeout(function() {
      D.view.classList.remove("soft");
    }, 260);
  }
  function setTab(t) {
    D.ui.tab = t;
    D.ui.page = null;
    D.ui.eMom = false;
    D.ui.momBig = null;
    try {
      if (location.hash !== "#" + t) history.replaceState(history.state, "", "#" + t);
    } catch (e) {
    }
    var mp = D.gid("menuP");
    if (mp) {
      mp.hidden = true;
      D.gid("menuB").setAttribute("aria-expanded", "false");
    }
    render();
    window.scrollTo(0, 0);
    swap();
  }
  function navSnap() {
    return { t: D.ui.tab, p: D.ui.page || null, s: D.ui.dsub || null, k: D.ui.dayKey };
  }
  function navSig(o) {
    return [o.t, o.p || "", o.s || "", o.k || ""].join("|");
  }
  function navTrack() {
    var cur = navSnap(), sig = navSig(cur);
    if (D.navCur === null) {
      D.navCur = cur;
      D.navCurSig = sig;
      return;
    }
    if (sig !== D.navCurSig) {
      D.navHist.push(D.navCur);
      if (D.navHist.length > 60) D.navHist.shift();
      D.navCur = cur;
      D.navCurSig = sig;
    }
  }
  function navRestore() {
    if (!D.navHist.length) return false;
    var prev = D.navHist.pop();
    D.ui.tab = prev.t;
    D.ui.page = prev.p;
    D.ui.dsub = prev.s;
    D.ui.dayKey = prev.k;
    D.navCur = prev;
    D.navCurSig = navSig(prev);
    try {
      if (location.hash !== "#" + prev.t) history.replaceState(history.state, "", "#" + prev.t);
    } catch (e) {
    }
    render();
    window.scrollTo(0, 0);
    swapBack();
    return true;
  }
  function closeMenu() {
    var mp = D.gid("menuP");
    if (!mp || mp.hidden) return false;
    mp.hidden = true;
    var mb = D.gid("menuB");
    if (mb) mb.setAttribute("aria-expanded", "false");
    return true;
  }
  function alarmTxt(t) {
    if (!t) return "";
    var d = new Date(t), n = /* @__PURE__ */ new Date(), h = d.getHours(), m = d.getMinutes();
    var tm = (h % 12 || 12) + ":" + (m < 10 ? "0" + m : m) + (h < 12 ? " ص" : " م");
    var sameDay = d.toDateString() === n.toDateString();
    if (sameDay) return tm;
    var y = new Date(n.getTime() - 864e5);
    if (d.toDateString() === y.toDateString()) return "امبارح " + tm;
    return d.getDate() + "/" + (d.getMonth() + 1) + " " + tm;
  }
  return { movePill, render, fadeIn, swap, swapBack, swapLite, soft, setTab, navSnap, navSig, navTrack, navRestore, closeMenu, alarmTxt };
}

// src/screens/moments.ts
function normMom(D, d, id) {
  d = d || {};
  return {
    id: String(d.id || id || D.uid()),
    k: String(d.k || ""),
    t: String(d.t || ""),
    at: String(d.at || ""),
    img: typeof d.img === "string" && d.img.indexOf("data:image/") === 0 ? d.img : null,
    aid: typeof d.aid === "string" && /^[0-9a-f]{32}$/.test(d.aid) ? d.aid : null,
    u: typeof d.u === "number" ? d.u : 0
  };
}
function momsIn(D, keys) {
  const set = {};
  keys.forEach((x) => {
    set[x] = 1;
  });
  return Object.keys(D.moms).map((i) => D.moms[i]).filter((m) => set[m.k]).sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : a.at < b.at ? -1 : a.at > b.at ? 1 : a.u - b.u);
}
function momItem(D, m, del) {
  return '<li class="ni"><span class="notetime num">' + D.esc(m.at) + '</span><span class="tx">' + (m.t ? '<span class="momtx">' + D.esc(m.t) + "</span>" : "") + (m.img ? '<img class="momimg" src="' + m.img + '" alt="صورة اللحظة" data-act="mombig" data-arg="' + m.id + '">' : "") + "</span>" + (del ? '<span class="mact"><button class="x" data-act="editmom" data-arg="' + m.id + '" aria-label="تعديل">✎</button><button class="x" data-act="delmom" data-arg="' + m.id + '" aria-label="احذف">×</button></span>' : "") + "</li>";
}
function momBox(D) {
  const ui = D.ui;
  const m = ui.momBig && D.moms[ui.momBig];
  if (!m || !m.img) return "";
  const lbc = ui.lbSeen ? "" : " lbin";
  ui.lbSeen = true;
  return '<div class="lightbox' + lbc + '" data-act="momclose" role="dialog" aria-label="الصورة"><img src="' + (ui.momBigFor === m.id && ui.momBigSrc || m.img) + '" alt="صورة اللحظة"></div>';
}
function momPage(D, k) {
  const ui = D.ui;
  const list = momsIn(D, [k]);
  const ed = ui.momEdit && D.moms[ui.momEdit];
  let h = '<div class="card">';
  if (!ui.momForm && !ed) {
    h += '<button class="btn primary sm" data-act="momnew">+ أضف الجديد</button>';
  } else {
    D.raf(D.growMom);
    h += "<h2>" + (ed ? "تعديل اللحظة" : "لحظة جديدة") + '</h2><textarea id="momTx" rows="1" placeholder="اكتب اللحظة" aria-label="اللحظة">' + (ed ? D.esc(ed.t) : "") + '</textarea><div class="row" style="margin-top:8px"><label class="icon-btn" for="momCam" role="button" aria-label="كاميرا" title="كاميرا"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg></label><label class="icon-btn" for="momImg" role="button" aria-label="المعرض" title="المعرض"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5.5-5.5 4 4 2.5-2.5L21 18"/></svg></label><input type="file" id="momCam" accept="image/*" capture="environment" class="vh"><input type="file" id="momImg" accept="image/*" class="vh">' + (ui.momImg ? '<button class="icon-btn" data-act="momrmimg" aria-label="شيل الصورة" title="شيل الصورة">✕</button>' : "") + "</div>" + (ui.momImg ? '<img class="momprev" src="' + ui.momImg + '" alt="الصورة المختارة">' : "") + '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="momsave">حفظ</button><button class="btn" data-act="momcancel">إلغاء</button></div>';
  }
  h += '</div><div class="dh">لحظات اليوم <span class="num">' + (list.length || "") + "</span></div>";
  h += list.length ? list.map((m) => '<div class="card ic mm"><ul class="list nt">' + momItem(D, m, true) + "</ul></div>").join("") : '<div class="card"><div class="empty">مفيش لحظات مسجلة في اليوم ده.</div></div>';
  return h + momBox(D);
}
function momsReview(D, keys, title) {
  const all = momsIn(D, keys);
  let h = '<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="btn sm" data-act="emback">› رجوع</button><div style="text-align:end"><b style="font-size:19px">لحظات مثيرة</b><div class="muted num" style="font-size:13px">' + title + " · " + all.length + " لحظة</div></div></div></div>";
  if (!all.length) return h + '<div class="card"><div class="empty">مفيش لحظات مسجلة في الفترة دي.</div></div>';
  keys.forEach((dk) => {
    const l = all.filter((m) => m.k === dk);
    if (!l.length) return;
    h += '<div class="dh">' + D.longDate(dk) + ' <span class="num">' + l.length + "</span></div>" + l.map((m) => '<div class="card ic mm"><ul class="list nt">' + momItem(D, m, false) + "</ul></div>").join("");
  });
  return h + momBox(D);
}

// src/data/calc.ts
var SPC = [["transport", "مواصلات"], ["tea", "شاي"], ["gum", "لبان"], ["tissue", "مناديل"], ["water", "مياه"], ["other", "أخرى"]];
function calcSpName(D, c) {
  var n = "أخرى";
  SPC.forEach(function(x) {
    if (x[0] === c) n = x[1];
  });
  return n;
}
function calcSpTotal(D, d) {
  var t = 0;
  (d && d.expenses || []).forEach(function(x) {
    t += +x.a || 0;
  });
  return D.r2(t);
}
function calcSpGroups(D, ex) {
  var g = [], idx = {};
  ex.forEach(function(x) {
    var n = x.c === "other" ? String(x.n || "").trim() : "", key2 = x.c + "|" + n;
    if (idx[key2] === void 0) {
      idx[key2] = g.length;
      g.push({ c: x.c, n, items: [], t: 0 });
    }
    var o = g[idx[key2]];
    o.items.push(x);
    o.t = D.r2(o.t + (+x.a || 0));
  });
  return g.map(function(o) {
    var one = o.items.length === 1, x0 = o.items[0];
    var E = "تعديل";
    function acts(x) {
      return '<span class="mact"><button class="x" data-act="edit" data-arg="spend:' + D.esc(x.id) + '" aria-label="' + E + '">✎</button><button class="x" data-act="delspend" data-arg="' + D.esc(x.id) + '" aria-label="احذف">×</button></span>';
    }
    var head = '<li><span class="tx">' + calcSpName(D, o.c) + (o.n ? "<small>" + D.esc(o.n) + "</small>" : "") + '</span><span class="meta num" style="font-size:15px;font-weight:500;color:var(--ink)">' + D.num(o.t) + ' جنيه</span><span class="notetime num">' + (one ? D.esc(x0.at || "") : "×" + o.items.length) + "</span>" + (one ? acts(x0) : "") + "</li>";
    var subs = one ? "" : o.items.map(function(x) {
      return '<li style="min-height:40px;padding-block:6px"><span class="tx"></span><span class="meta num" style="font-size:14px">' + D.num(+x.a || 0) + ' جنيه</span><span class="notetime num">' + D.esc(x.at || "") + "</span>" + acts(x) + "</li>";
    }).join("");
    return '<div class="card ic"><ul class="list nt sl">' + head + subs + "</ul></div>";
  }).join("");
}
var WRD = [["quran", "ورد القرآن"], ["am", "أذكار الصباح"], ["pm", "أذكار المساء"], ["sl", "أذكار النوم"]];
var ADH_ME = [
{t:"(أعوذ بالله من الشيطان الرجيم) ﴿اللّهُ لاَ إِلَـهَ إِلاَّ هُوَ الْحَيُّ الْقَيُّومُ لاَ تَأْخُذُهُ سِنَةٌ وَلاَ نَوْمٌ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الأَرْضِ مَن ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلاَّ بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلاَ يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلاَّ بِمَا شَاء وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالأَرْضَ وَلاَ يَؤُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ﴾",s:"رواه الحاكم (١/٥٦٢)، وصحّحه الألباني في صحيح الترغيب والترهيب (١/٢٧٣) — الآية: البقرة ٢:٢٥٥"},
{t:"بسم الله الرحمن الرحيم { قُلْ هُوَ اللَّهُ أَحَدٌ * اللَّهُ الصَّمَدُ * لَمْ يَلِدْ وَلَمْ يُولَدْ * لَمْ يَكُن لَّهُ كُفُواً أَحَدٌ }\nبسم الله الرحمن الرحيم { قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ * مِن شَرِّ مَا خَلَقَ * وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ * وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ * وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ }\nبسم الله الرحمن الرحيم { قُلْ أَعُوذُ بِرَبِّ النَّاسِ * مَلِكِ النَّاسِ * إِلَهِ النَّاسِ * مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ * الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ * مِنَ الْجِنَّةِ وَالنَّاسِ } (ثلاث مرات)",s:"رواه أبو داود (٤/٣٢٢) والترمذي (٥/٥٦٧)، وصحّحه الألباني — الإخلاص والفلق والناس"},
{t:"أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لاَ إِلَهَ إلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي القَـبْر.",s:"رواه مسلم (٤/٢٠٨٨)"},
{t:"اللّهُـمَّ بِكَ أَصْـبَحْنا وَبِكَ أَمْسَـينا وَبِكَ نَحْـيا وَبِكَ نَمـوتُ وَإِلَـيْكَ النِّـشور",s:"رواه الترمذي، وصحّحه الألباني (صحيح الترمذي ٣/١٤٢)"},
{t:"اللّهـمَّ أَنْتَ رَبِّـي لا إلهَ إلاّ أَنْتَ خَلَقْتَنـي وَأَنا عَبْـدُك وَأَنا عَلـى عَهْـدِكَ وَوَعْـدِكَ ما اسْتَـطَعْـت أَعـوذُ بِكَ مِنْ شَـرِّ ما صَنَـعْت أَبـوءُ لَـكَ بِنِعْـمَتِـكَ عَلَـيَّ وَأَبـوءُ بِذَنْـبي فَاغْفـِرْ لي فَإِنَّـهُ لا يَغْـفِرُ الذُّنـوبَ إِلاّ أَنْتَ",s:"رواه البخاري (٧/١٥٠)"},
{t:"اللّهُـمَّ إِنِّـي أَصْبَـحْتُ أَُشْـهِدُك ، وَأُشْـهِدُ حَمَلَـةَ عَـرْشِـك ، وَمَلائِكَتِك ، وَجَمـيعَ خَلْـقِك ، أَنَّـكَ أَنْـتَ اللهُ لا إلهَ إلاّ أَنْـتَ وَحْـدَكَ لا شَريكَ لَـك ، وَأَنَّ ُ مُحَمّـداً عَبْـدُكَ وَرَسـولُـك . (أربع مرات حينَ يصْبِح أوْ يمسي)",s:"رواه أبو داود (٤/٣١٧)"},
{t:"اللّهُـمَّ ما أَصْبَـَحَ بي مِـنْ نِعْـمَةٍ أَو بِأَحَـدٍ مِـنْ خَلْـقِك ، فَمِـنْكَ وَحْـدَكَ لا شريكَ لَـك ، فَلَـكَ الْحَمْـدُ وَلَـكَ الشُّكْـر",s:"رواه أبو داود (٤/٣١٨) والنسائي في عمل اليوم والليلة وابن السني"},
{t:"اللّهُـمَّ عافِـني في بَدَنـي، اللّهُـمَّ عافِـني في سَمْـعي، اللّهُـمَّ عافِـني في بَصَـري، لا إلهَ إلاّ اللّه أَنْـتَ. اللّهُـمَّ إِنّـي أَعـوذُبِكَ مِنَ الْكُـفر، وَالفَـقْر، وَأَعـوذُ بِكَ مِنْ عَذابِ القَـبْر، لا إلهَ إلاّ أَنْـتَ. (ثلاث مرات)",s:"رواه أبو داود (٤/٣٢٤) وأحمد (٥/٤٢) والنسائي في عمل اليوم والليلة وابن السني"},
{t:"حَسْبِـيَ اللّهُ لا إلهَ إلاّ هُوَ عَلَـيهِ تَوَكَّـلتُ وَهُوَ رَبُّ العَرْشِ العَظـيم.(سبع مرات)",s:"رواه أبو داود (٤/٣٢١) وابن السني، وإسناده صحيح"},
{t:"اللّهُـمَّ إِنِّـي أسْـأَلُـكَ العَـفْوَ وَالعـافِـيةَ في الدُّنْـيا وَالآخِـرَة ، اللّهُـمَّ إِنِّـي أسْـأَلُـكَ العَـفْوَ وَالعـافِـيةَ في ديني وَدُنْـيايَ وَأهْـلي وَمالـي ، اللّهُـمَّ اسْتُـرْ عـوْراتي وَآمِـنْ رَوْعاتـي ، اللّهُـمَّ احْفَظْـني مِن بَـينِ يَدَيَّ وَمِن خَلْفـي وَعَن يَمـيني وَعَن شِمـالي ، وَمِن فَوْقـي ، وَأَعـوذُ بِعَظَمَـتِكَ أَن أُغْـتالَ مِن تَحْتـي",s:"رواه ابن ماجه (٢/٣٣٢) وأبو داود"},
{t:"اللّهُـمَّ عالِـمَ الغَـيْبِ وَالشّـهادَةِ فاطِـرَ السّماواتِ وَالأرْضِ رَبَّ كـلِّ شَـيءٍ وَمَليـكَه ، أَشْهَـدُ أَنْ لا إِلـهَ إِلاّ أَنْت ، أَعـوذُ بِكَ مِن شَـرِّ نَفْسـي وَمِن شَـرِّ الشَّيْـطانِ وَشِـرْكِه ، وَأَنْ أَقْتَـرِفَ عَلـى نَفْسـي سوءاً أَوْ أَجُـرَّهُ إِلـى مُسْـلِم",s:"رواه الترمذي (٣/١٤٢) وأبو داود، وصحّحه الألباني"},
{t:"بِسـمِ اللهِ الذي لا يَضُـرُّ مَعَ اسمِـهِ شَيءٌ في الأرْضِ وَلا في السّمـاءِ وَهـوَ السّمـيعُ العَلـيم . (ثلاث مرات)",s:"رواه أبو داود (٤/٣٢٣) والترمذي (٥/٤٦٥) وابن ماجه (٢/٣٣٢) وأحمد"},
{t:"رَضيـتُ بِاللهِ رَبَّـاً وَبِالإسْلامِ ديـناً وَبِمُحَـمَّدٍ نَبِيّـاً . (ثلاث مرات)",s:"رواه أحمد (٤/٣٣٧) والنسائي في عمل اليوم والليلة والترمذي (٥/٤٦٥)"},
{t:"يا حَـيُّ يا قَيّـومُ بِـرَحْمَـتِكِ أَسْتَـغـيث ، أَصْلِـحْ لي شَـأْنـي كُلَّـه ، وَلا تَكِلـني إِلى نَفْـسي طَـرْفَةَ عَـين",s:"رواه الحاكم (١/٥٤٥) وصحّح إسناده، وصحّحه الألباني في صحيح الترغيب (١/٢٧٣)"},
{t:"أَصْبَـحْـنا وَأَصْبَـحْ المُـلكُ للهِ رَبِّ العـالَمـين ، اللّهُـمَّ إِنِّـي أسْـأَلُـكَ خَـيْرَ هـذا الـيَوْم ، فَـتْحَهُ ، وَنَصْـرَهُ ، وَنـورَهُ وَبَـرَكَتَـهُ ، وَهُـداهُ ، وَأَعـوذُ بِـكَ مِـنْ شَـرِّ ما فـيهِ وَشَـرِّ ما بَعْـدَه",s:"رواه أبو داود (٤/٣٢٢)"},
{t:"أَصْـبَحْنا[أَمْسَـينا] علـى فِطْـرَةِ الإسْلام، وَعَلـى كَلِـمَةِ الإخْـلاص، وَعلـى دينِ نَبِـيِّنا مُحَـمَّدٍ وَعَلـى مِلَّـةِ أبينـا إِبْـراهيـمَ حَنيـفاً مُسْلِـماً وَمـا كـانَ مِنَ المُشـرِكيـن",s:"رواه أحمد (٣/٤٠٦) والنسائي في عمل اليوم والليلة والترمذي (٤/٢٠٩)"},
{t:"سُبْحـانَ اللهِ وَبِحَمْـدِهِ . (مائة مرة)",s:"رواه البخاري (٤/٢٠٧١)"},
{t:"لا إلهَ إلاّ اللّهُ وحْـدَهُ لا شَـريكَ لهُ، لهُ المُـلْكُ ولهُ الحَمْـد، وهُوَ على كُلّ شَيءٍ قَدير . (عشر مرات أَوْ مرَّةً واحدةً عندَ الكَسَلِ)",s:"رواه النسائي في عمل اليوم والليلة وأبو داود (٤/٣١٩) وابن ماجه (٢/٣٣١)، وصحّحه الألباني"},
{t:"لا إلهَ إلاّ اللّهُ وحْـدَهُ لا شَـريكَ لهُ، لهُ المُـلْكُ ولهُ الحَمْـد، وهُوَ على كُلّ شَيءٍ قَدير . (مائة مرة إذا أصبح)",s:"رواه البخاري (٤/٩٥) ومسلم (٤/٢٠٧١)"},
{t:"سُبْحـانَ اللهِ وَبِحَمْـدِهِ عَدَدَ خَلْـقِه ، وَرِضـا نَفْسِـه ، وَزِنَـةَ عَـرْشِـه ، وَمِـدادَ كَلِمـاتِـه . (ثلاث مرات إذا أصبح)",s:"رواه مسلم (٤/٢٠٩٠)"},
{t:"اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْماً نَافِعاً، وَرِزْقاً طَيِّباً، وَعَمَلاً مُتَقَبَّلاً (إذا أصبحَ)",s:"رواه ابن ماجه (٩٢٥) وابن السني، وحسّن إسناده"},
{t:"أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ (مِائَةَ مَرَّةٍ فِي الْيَوْمِ)",s:"رواه البخاري (١١/١٠١) ومسلم (٤/٢٠٧٥)"},
{t:"أَعـوذُ بِكَلِمـاتِ اللّهِ التّـامّـاتِ مِنْ شَـرِّ ما خَلَـق (ثلاث مرات إِذا أمسى)",s:"رواه أحمد (٢/٢٩٠) والنسائي في عمل اليوم والليلة والترمذي (٣/١٨٧)"},
{t:"اللَّهُمَّ صَلِّ وَ سَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ (عشر مرات)",s:"انظر مجمع الزوائد (١٠/١٢٠)، وصحّحه الألباني في صحيح الترغيب (١/٢٧٣)"}
];
var ADH_SL = [
{t:"بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ {قُلْ هُوَ اللَّهُ أَحَدٌ * اللَّهُ الصَّمَدُ* لَمْ يَلِدْ وَلَمْ يُولَدْ* وَلَمْ يَكُن لَّهُ كُفُواً أَحَدٌ}.\nبِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ {قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ* مِن شَرِّ مَا خَلَقَ* وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ* وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ* وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ}.\nبِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ {قُلْ أَعُوذُ بِرَبِّ النَّاسِ* مَلِكِ النَّاسِ* إِلَهِ النَّاسِ* مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ* الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ* مِنَ الْجِنَّةِ وَالنَّاسِ}\n(يفعلُ ذلك ثلاثَ مرَّاتٍ)",s:"رواه البخاري (٩/٦٢) ومسلم (٤/١٧٢٣)"},
{t:"((اللَّهُ لاَ إِلَهَ إِلاَّ هُوَ الْحَيُّ الْقَيُّومُ لاَ تَأْخُذُهُ سِنَةٌ وَلاَ نَوْمٌ لَّهُ مَا فِي السَّمَوَاتِ وَمَا فِي الأَرْضِ مَن ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلاَّ بِإِذْنِهِ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ وَلاَ يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلاَّ بِمَا شَاء وَسِعَ كُرْسِيُّهُ السَّمَوَاتِ وَالأَرْضَ وَلاَ يَؤُودُهُ حِفْظُهُمَا وَهُوَ الْعَلِيُّ الْعَظِيمُ))",s:"رواه البخاري (٤/٤٨٧) — الآية: البقرة ٢:٢٥٥"},
{t:"((ءامَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ كُلٌّ ءامَنَ بِاللهِ وَمَلآئِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لاَ نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ وَقَالُواْ سَمِعْنَا وَأَطَعْنَا غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ {285} لاَ يُكَلِّفُ اللهُ نَفْسًا إِلاَّ وُسْعَهَا لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ رَبَّنَا لاَ تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا رَبَّنَا وَلاَ تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا رَبَّنَا وَلاَ تُحَمِّلْنَا مَا لاَ طَاقَةَ لَنَا بِهِ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَآ أَنتَ مَوْلاَنَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ {286}))",s:"رواه البخاري (٩/٩٤) ومسلم (١/٥٥٤) — البقرة ٢:٢٨٥-٢٨٦"},
{t:"بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِن أَمْسَكْتَ نَفْسِي فارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ",s:"رواه البخاري (١١/١٢٦) ومسلم (٤/٢٠٨٤)"},
{t:"اللَّهُمَّ إِنَّكَ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا، لَكَ مَمَاتُهَا وَمَحْياهَا، إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا، وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا. اللَّهُمَّ إِنِّي أَسْأَلُكَ العَافِيَةَ",s:"رواه مسلم (٤/٢٠٨٣) وأحمد (٢/٧٩)"},
{t:"اللّهُـمَّ قِنـي عَذابَـكَ يَـوْمَ تَبْـعَثُ عِبـادَك .",s:"رواه أبو داود (٤/٣١١)، وصحّحه الألباني"},
{t:"بِاسْـمِكَ اللّهُـمَّ أَمـوتُ وَأَحْـيا",s:"رواه البخاري (١١/١١٣) ومسلم (٤/٢٠٨٣)"},
{t:"سُبْحَانَ اللَّهِ (ثلاثاً وثلاثين) وَالْحَمْدُ لِلَّهِ (ثلاثاً وثلاثين) وَاللَّهُ أَكْبَرُ (أربعاً وثلاثينَ)",s:"رواه البخاري (٧/٧١) ومسلم (٤/٢٠٩١)"},
{t:"اللّهُـمَّ رَبَّ السّمـواتِ السَّبْـعِ وَرَبَّ العَـرْشِ العَظـيم رَبَّنـا وَرَبَّ كُـلِّ شَـيء فالِـقَ الحَـبِّ وَالنَّـوى وَمُـنَزِّلَ التَّـوْراةِ وَالإنْجـيل والفُـرْقان أَعـوذُ بِـكَ مِن شَـرِّ كُـلِّ شَـيءٍ أَنْـتَ آخِـذٌ بِنـاصِـيَتِه اللّهُـمَّ أَنْـتَ الأوَّلُ فَلَـيسَ قَبْـلَكَ شَيء وَأَنْـتَ الآخِـرُ فَلَـيسَ بَعْـدَكَ شَيء وَأَنْـتَ الظّـاهِـرُ فَلَـيْسَ فَـوْقَـكَ شَيء وَأَنْـتَ الْبـاطِـنُ فَلَـيْسَ دونَـكَ شَيء اقـْضِ عَنّـا الـدَّيْـنَ وَأَغْـنِنـا مِنَ الفَـقْر",s:"رواه مسلم (٤/٢٠٨٤)"},
{t:"الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا، وَكَفَانَا، وَآوَانَا، فَكَمْ مِمَّنْ لاَ كَافِيَ لَهُ وَلاَ مُؤْوِيَ",s:"رواه مسلم (٤/٢٠٨٥)"}
];
var ADH_DEF = { am: ADH_ME, pm: ADH_ME, sl: ADH_SL, quran: [] };

function calcWdN(D, d) {
  var n = 0;
  WRD.forEach(function(w) {
    if (d.wd && d.wd[w[0]]) n++;
  });
  return n;
}
function calcFxm(D, a, b) {
  a = a - b * Math.floor(a / b);
  return a < 0 ? a + b : a;
}
var PT_C = {};
function calcPtimes(D, k) {
  if (PT_C[k]) return PT_C[k];
  var p = k.split("-"), Y = +p[0], M = +p[1], DD = +p[2], la = 28.4167, lo = 30.7833, R = Math.PI / 180;
  var tz = -new Date(Y, M - 1, DD, 12).getTimezoneOffset() / 60, jd = Date.UTC(Y, M - 1, DD) / 864e5 + 24405875e-1 - lo / 360;
  function sp(t) {
    var d = jd + t - 2451545, g = calcFxm(D, 357.529 + 0.98560028 * d, 360), q = calcFxm(D, 280.459 + 0.98564736 * d, 360), L = calcFxm(D, q + 1.915 * Math.sin(g * R) + 0.02 * Math.sin(2 * g * R), 360), e = 23.439 - 36e-8 * d, ra = calcFxm(D, Math.atan2(Math.cos(e * R) * Math.sin(L * R), Math.cos(L * R)) / R / 15, 24);
    return { dec: Math.asin(Math.sin(e * R) * Math.sin(L * R)) / R, eq: q / 15 - ra };
  }
  function md(t) {
    return calcFxm(D, 12 - sp(t).eq, 24);
  }
  function sa(a, t, ccw) {
    var dc = sp(t).dec, v = Math.acos((-Math.sin(a * R) - Math.sin(dc * R) * Math.sin(la * R)) / (Math.cos(dc * R) * Math.cos(la * R))) / R / 15;
    return md(t) + (ccw ? -v : v);
  }
  function as(t) {
    var dc = sp(t).dec;
    return sa(-Math.atan(1 / (1 + Math.tan(Math.abs(la - dc) * R))) / R, t);
  }
  var o = tz - lo / 15;
  return PT_C[k] = { fajr: sa(19.5, 5 / 24, true) + o, dhuhr: md(0.5) + o, asr: as(13 / 24) + o, maghrib: sa(0.833, 0.75) + o, isha: sa(17.5, 0.75) + o };
}
function calcPf(D, h) {
  h = calcFxm(D, h + 0.5 / 60, 24);
  var H = Math.floor(h), m = Math.floor((h - H) * 60);
  return (H % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + (H < 12 ? " ص" : " م");
}
function calcNextP(D, k, T) {
  if (k !== D.todayKey()) return "";
  var nw = /* @__PURE__ */ new Date(), hn = nw.getHours() + nw.getMinutes() / 60, nm = "", t = 0;
  for (var i = 0; i < 5; i++) {
    if (T[PR[i][0]] > hn) {
      nm = PR[i][1];
      t = T[PR[i][0]];
      break;
    }
  }
  if (!nm) {
    nm = PR[0][1];
    t = calcPtimes(D, D.addDays(k, 1)).fajr + 24;
  }
  var m = Math.max(0, Math.round((t - hn) * 60)), x = m >= 60 ? Math.floor(m / 60) + " س " + m % 60 + " د" : m + " د";
  return '<div id="nxP" class="muted num" style="font-size:13px;margin:6px 0 10px">الجاية: ' + nm + " " + calcPf(D, t) + " · بعد " + x + " · توقيت مطاي</div>";
}
function calcDsc(D, k) {
  var d = D.days[k];
  if (!d) return 0;
  var a = [calcPrayN(D, d) / 5, calcWdN(D, d) / WRD.length], hb = D.habsActive(k);
  if (hb.length) a.push(hb.filter(function(x) {
    return d.hb && d.hb[x.id];
  }).length / hb.length);
  return a.reduce(function(s, x) {
    return s + x;
  }, 0) / a.length;
}
var PR = [["fajr", "الفجر"], ["dhuhr", "الظهر"], ["asr", "العصر"], ["maghrib", "المغرب"], ["isha", "العشاء"]];
function calcPrayN(D, d) {
  var n = 0;
  PR.forEach(function(p) {
    if (d.pray && d.pray[p[0]]) n++;
  });
  return n;
}

// src/data/camp.ts
var EVT = [["sleep", "نوم"], ["wake", "صحيت"], ["eat", "أكل"], ["water", "مية"], ["work", "شغل"], ["study", "مذاكرة"], ["gym", "رياضة"], ["read", "قراءة"], ["rest", "راحة"], ["out", "خروج"]];
function campEnd(D, c) {
  return D.addDays(c.s, (+c.d || 1) - 1);
}
function cgIn(D, k) {
  var ci = campInfo(D);
  return !!(ci && k >= ci.c.s && k <= campEnd(D, ci.c));
}
function campGStat(D, c, g) {
  var st = g.s && g.s > c.s ? g.s : c.s, en = campEnd(D, c), tk = D.todayKey(), n = 0, t = 0;
  if (en > tk) en = tk;
  for (var k = st; k <= en; k = D.addDays(k, 1)) {
    n++;
    if (D.days[k] && D.days[k].cg && D.days[k].cg[g.id]) t++;
  }
  return { n, t };
}
function campProg(D, c) {
  var g = c && c.gs || [];
  if (g.length) {
    var n = 0, t = 0;
    g.forEach(function(x) {
      var q = campGStat(D, c, x);
      n += q.n;
      t += q.t;
    });
    return n ? Math.round(t / n * 100) : 0;
  }
  return Math.max(0, Math.min(100, +(c && c.p) || 0));
}
function campKeysFor(D, s, len) {
  var a = [];
  for (var i = 0; i < len; i++) a.push(D.addDays(s, i));
  return a;
}
function campSum(D, c, len) {
  var ks = campKeysFor(D, c.s, len), S = D.campStats(ks), A = D.agg(ks), tr = 0, best = null, worst = null;
  A.per.forEach(function(p) {
    if (p.m.tracked) {
      tr++;
      if (!best || p.m.score > best.sc) best = { k: p.k, sc: p.m.score };
      if (!worst || p.m.score < worst.sc) worst = { k: p.k, sc: p.m.score };
    }
  });
  var g = (c.gs || []).map(function(x) {
    var q = campGStat(D, c, x);
    return { t: x.t, x: q.t, n: q.n };
  });
  return { tr, avg: A.avg == null ? null : Math.round(A.avg), done: A.done, total: A.total, pray: A.pray, spend: A.spend, bikeKm: A.bikeKm, e: D.avgA(S.e), m: D.avgA(S.m), f: D.avgA(S.f), hp: S.hp, ev: S.ev, gp: campProg(D, c), g, best: best && best.k, worst: worst && worst.k };
}
function campSumLine(D, z, len) {
  if (!z) return "";
  var a = ["مسجّل " + z.tr + " من " + len + " يوم"];
  if (z.avg != null) a.push("درجة اليوم " + z.avg + "%");
  if (z.g && z.g.length) a.push("أهداف " + z.gp + "%");
  if (z.total) a.push("مهام " + z.done + "/" + z.total);
  a.push("صلوات " + (z.pray || 0));
  if (z.e != null) a.push("طاقة " + z.e);
  if (z.m != null) a.push("مزاج " + z.m);
  if (z.f != null) a.push("تركيز " + z.f);
  if (z.hp != null) a.push("عادات " + z.hp + "%");
  return a.join(" · ");
}
function campInfo(D) {
  var c = D.goals.camp;
  if (!c || !c.s || !(+c.d > 0)) return null;
  var n = Math.round((D.parse(D.todayKey()) - D.parse(c.s)) / 864e5) + 1;
  n = Math.max(1, n);
  return { c, n, left: Math.max(0, +c.d - n) };
}
function carryList(D) {
  var tk = D.todayKey(), out = [];
  Object.keys(D.days).sort().forEach(function(k) {
    if (k >= tk) return;
    (D.days[k] && D.days[k].tasks || []).forEach(function(t) {
      if (!t.d && !t.mv) out.push({ k, t });
    });
  });
  return out;
}
function evName(D, c) {
  for (var i = 0; i < EVT.length; i++) if (EVT[i][0] === c) return EVT[i][1];
  return c;
}
function hl(D, h) {
  return (h % 12 || 12) + " " + (h >= 12 ? "م" : "ص");
}

// src/data/ics.ts
function icsText(t) {
  return String(t == null ? "" : t).replace(/\r\n/g, "\n").replace(/\r/g, "\n").replace(/\n[ \t]/g, "");
}
function icsUn(s) {
  return String(s == null ? "" : s).replace(/\\[nN]/g, "\n").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}
function icsDate(v) {
  v = String(v == null ? "" : v).trim();
  var m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (m) return { t: new Date(+m[1], +m[2] - 1, +m[3], 0, 0, 0, 0).getTime(), allDay: true };
  m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(v);
  if (!m) return null;
  if (m[7] === "Z") return { t: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]), allDay: false };
  return { t: new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6], 0).getTime(), allDay: false };
}
function icsProp(b, name) {
  var re = new RegExp("^" + name + "[;:]([^\\n]*)$", "m"), m = re.exec(b);
  if (!m) return "";
  var line = m[0], i = line.indexOf(":");
  return i < 0 ? "" : line.slice(i + 1);
}
function icsRepeat(ev, out) {
  var R = {}, i;
  String(ev.rr || "").split(";").forEach(function(p) {
    var a = p.split("=");
    if (a[0]) R[a[0].toUpperCase()] = a[1] || "";
  });
  var freq = String(R.FREQ || "").toUpperCase();
  if (freq !== "DAILY" && freq !== "WEEKLY" && freq !== "MONTHLY" && freq !== "YEARLY") return;
  var step = Math.max(1, +R.INTERVAL || 1), count = Math.min(200, +R.COUNT || 60), until = 0, u = icsDate(R.UNTIL);
  if (u) until = u.t;
  var dur = (+ev.e || ev.s) - (+ev.s || 0), d = new Date(ev.s), lim = ev.s + 400 * 864e5, k = 1;
  while (k < count) {
    if (freq === "DAILY") d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step, d.getHours(), d.getMinutes(), 0, 0);
    else if (freq === "WEEKLY") d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * step, d.getHours(), d.getMinutes(), 0, 0);
    else if (freq === "MONTHLY") d = new Date(d.getFullYear(), d.getMonth() + step, d.getDate(), d.getHours(), d.getMinutes(), 0, 0);
    else d = new Date(d.getFullYear() + step, d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), 0, 0);
    var ms = d.getTime();
    if (ms > lim || until && ms > until) break;
    out.push({ uid: ev.uid, sum: ev.sum, s: ms, e: ms + dur, allDay: ev.allDay, loc: ev.loc, desc: ev.desc, cat: ev.cat, rr: "" });
    k++;
  }
}
function icsParse(text) {
  var t = icsText(text), out = [], i = 0;
  while (i < t.length) {
    var a = t.indexOf("BEGIN:VEVENT", i);
    if (a < 0) break;
    var b = t.indexOf("END:VEVENT", a);
    if (b < 0) break;
    var blk = t.slice(a, b);
    var ds = icsDate(icsProp(blk, "DTSTART")), de = icsDate(icsProp(blk, "DTEND"));
    if (ds) {
      var ev = {
        uid: icsUn(icsProp(blk, "UID")).trim(),
        sum: icsUn(icsProp(blk, "SUMMARY")).replace(/\s+/g, " ").trim() || "موعد",
        s: ds.t,
        e: de ? de.t : ds.t,
        allDay: ds.allDay,
        loc: icsUn(icsProp(blk, "LOCATION")).trim(),
        desc: icsUn(icsProp(blk, "DESCRIPTION")).trim(),
        cat: icsUn(icsProp(blk, "CATEGORIES")).trim(),
        rr: icsProp(blk, "RRULE").trim()
      };
      out.push(ev);
      if (ev.rr) icsRepeat(ev, out);
    }
    i = b + 9;
  }
  return out;
}

// src/data/feeds.ts
function h32(s) {
  var h = 5381, i = 0;
  s = String(s == null ? "" : s);
  for (i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
function feedEvId(fid, uid, start) {
  return "ics-" + fid + "-" + h32(String(uid || "") + "@" + start);
}
function feedHost(url) {
  var m = /^https?:\/\/([^\/?#]+)/i.exec(String(url || ""));
  return m ? m[1] : "تقويم مستورد";
}
function feedMoodleFix(url) {
  var u = String(url || "");
  if (!/[?&]preset_/.test(u)) return u;
  return u.replace(/([?&])preset_what=[^&]*/, "$1preset_what=all").replace(/([?&])preset_time=[^&]*/, "$1preset_time=recentupcoming");
}
function feedErr(e) {
  var m = e && (e.message || e.name) || String(e || "");
  if (/Failed to fetch|NetworkError|Load failed|CORS|TypeError/i.test(m)) return "المتصفح مش بيسمح بقراءة الرابط من برّه — نزّل الملف والزقه، أو استخدم التطبيق";
  return m || "مقدرتش أجيبه";
}
function feedFetch(url) {
  var w = window;
  if (w.YawmiFeed && w.YawmiFeed.fetch) return w.YawmiFeed.fetch(url);
  if (!/^https?:\/\//i.test(url)) return Promise.reject(new Error("الرابط لازم يبدأ بـ http"));
  if (!w.fetch) return Promise.reject(new Error("المتصفح ده مش بيعرف يقرا الروابط"));
  return w.fetch(url, { cache: "no-store" }).then(function(r) {
    if (!r.ok) throw new Error("السيرفر رد " + r.status);
    return r.text();
  });
}
function feedStore(P) {
  function feedApply(fid, list) {
    var f = P.feedById(fid);
    if (!f) return 0;
    var seen = {}, touched = {}, n = 0;
    (list || []).forEach(function(x) {
      if (!x || !x.s) return;
      var id = P.feedEvId(fid, x.uid, x.s);
      if (seen[id]) return;
      seen[id] = 1;
      var k = P.key(new Date(x.s)), d = P.editDay(k), hit = false;
      d.evs = d.evs || [];
      var rec = { id, t: x.sum, s: x.s, e: x.e == null ? x.s : x.e, loc: x.loc || "", cal: "", w: "ics", feed: fid, uid: x.uid || "", cat: x.cat || "" };
      d.evs.forEach(function(y, i) {
        if (y && y.id === id) {
          d.evs[i] = rec;
          hit = true;
        }
      });
      if (!hit) d.evs.push(rec);
      touched[k] = 1;
      n++;
    });
    Object.keys(P.days).forEach(function(k) {
      var evs = P.days[k] && P.days[k].evs || [], keep = [], cut = false;
      evs.forEach(function(y) {
        if (y && y.feed === fid && !seen[y.id]) {
          cut = true;
          return;
        }
        keep.push(y);
      });
      if (cut) {
        P.days[k].evs = keep;
        touched[k] = 1;
      }
    });
    f.n = n;
    f.at = Date.now();
    f.empty = n === 0;
    Object.keys(touched).forEach(function(k) {
      P.commit(k);
    });
    P.commit("goals");
    return n;
  }
  function feedDrop(fid) {
    var touched = {};
    Object.keys(P.days).forEach(function(k) {
      var evs = P.days[k] && P.days[k].evs || [];
      if (!evs.some(function(y) {
        return y && y.feed === fid;
      })) return;
      P.days[k].evs = evs.filter(function(y) {
        return !(y && y.feed === fid);
      });
      touched[k] = 1;
    });
    P.goals.feeds = P.feeds().filter(function(f) {
      return f && f.id !== fid;
    });
    Object.keys(touched).forEach(function(k) {
      P.commit(k);
    });
    P.commit("goals");
  }
  function feedNew(url, name) {
    var id = "f" + h32(String(url || name || "") + Date.now());
    P.feeds().push({ id, name: name || P.feedHost(url), url: url || "", at: 0, n: 0, err: "", empty: false });
    P.commit("goals");
    return id;
  }
  function feedRefresh(fid, manual) {
    var f = P.feedById(fid);
    if (!f) return Promise.resolve();
    if (!f.url) {
      if (manual) P.toast("التقويم ده اتضاف من ملف، مفيش رابط يتحدّث منه");
      return Promise.resolve();
    }
    if (manual) {
      f.err = "";
      P.render();
    }
    var url = f.url;
    return P.feedFetch(url).then(function(txt) {
      var list = P.icsParse(txt);
      if (!list.length && /[?&]preset_/.test(url)) {
        var alt = P.feedMoodleFix(url);
        if (alt !== url) return P.feedFetch(alt).then(function(t2) {
          var l2 = P.icsParse(t2);
          if (l2.length) {
            f.url = alt;
            return { list: l2, fixed: true };
          }
          return { list: [], fixed: false };
        });
      }
      return { list, fixed: false };
    }).then(function(r) {
      var n = feedApply(fid, r.list);
      if (r.fixed) P.toast("الرابط ده كان بيرجع فاضي — ظبطته على «كل المواعيد»");
      else if (!n) P.toast("الرابط رجع من غير ولا موعد. جرّب تصدير «كل المواعيد» من Moodle.");
      else P.toast(n === 1 ? "اتستورد موعد واحد" : n + " موعد اتستوردوا");
      if (manual || P.ui.page === "feeds") P.render();
    }).catch(function(e) {
      f.err = P.feedErr(e);
      f.at = Date.now();
      P.commit("goals");
      if (manual || P.ui.page === "feeds") {
        P.render();
        P.toast("مقدرتش أجيب التقويم: " + f.err);
      }
    });
  }
  function feedAddFromUrl(url) {
    url = String(url || "").trim();
    if (!/^https?:\/\//i.test(url)) {
      P.toast("الصق رابط بيبدأ بـ http");
      return;
    }
    var fid = feedNew(url);
    P.render();
    feedRefresh(fid, false);
  }
  function feedAddFromText(txt, name) {
    var list = P.icsParse(txt);
    if (!list.length) {
      P.toast("مفيش مواعيد في المحتوى ده");
      return;
    }
    var fid = feedNew("", name || "ملف مستورد");
    feedApply(fid, list);
    P.render();
    P.toast(list.length === 1 ? "اتستورد موعد واحد" : list.length + " موعد اتستوردوا");
  }
  function feedAuto() {
    if (!window.YawmiFeed) return;
    P.feeds().forEach(function(f) {
      if (!f || !f.url) return;
      if (Date.now() - (+f.at || 0) < 6e5) return;
      feedRefresh(f.id, false);
    });
  }
  return { feedApply, feedDrop, feedNew, feedRefresh, feedAddFromUrl, feedAddFromText, feedAuto };
}

// src/data/exams.ts
var EXAM_DUR = 72e5;
function xSplit(sum) {
  var t = String(sum == null ? "" : sum).replace(/\s+/g, " ").trim();
  var n = t, c = "";
  var i = t.lastIndexOf(" - ");
  if (i > 0) {
    n = t.slice(0, i).trim();
    c = t.slice(i + 3).trim();
  }
  n = n.replace(/^امتحان\s+/, "").trim();
  if (!n) n = t;
  return { n, c };
}
function xId(uid, sum, s) {
  var k = String(uid == null ? "" : uid).trim() || String(sum == null ? "" : sum).trim() + "@" + s;
  return "x" + h32(k);
}
function xNorm(list) {
  var out = [];
  (Array.isArray(list) ? list : []).forEach(function(x) {
    if (!x) return;
    var s = +x.s || 0;
    if (!s) return;
    var e = +x.e || 0;
    if (e <= s) e = s + EXAM_DUR;
    var n = String(x.n == null ? "" : x.n).replace(/\s+/g, " ").trim();
    out.push({
      id: String(x.id || xId(x.uid, n, s)),
      n: n || "امتحان",
      c: String(x.c == null ? "" : x.c).trim(),
      s,
      e,
      loc: String(x.loc == null ? "" : x.loc).trim(),
      uid: String(x.uid == null ? "" : x.uid),
      url: String(x.url == null ? "" : x.url),
      at: +x.at || 0
    });
  });
  return out;
}
function xSort(list) {
  return xNorm(list).sort(function(a, b) {
    return a.s - b.s || a.n.localeCompare(b.n);
  });
}
function xFromIcs(items, url) {
  var out = [], seen = {};
  (Array.isArray(items) ? items : []).forEach(function(it) {
    if (!it || !it.s) return;
    var sp = xSplit(it.sum);
    var n = sp.n || "امتحان";
    var id = xId(it.uid, String(it.sum == null ? "" : it.sum), it.s);
    if (seen[id]) return;
    seen[id] = 1;
    var s = +it.s, e = +it.e > s ? +it.e : s + EXAM_DUR;
    out.push({
      id,
      n,
      c: sp.c,
      s,
      e,
      loc: String(it.loc == null ? "" : it.loc).trim(),
      uid: String(it.uid == null ? "" : it.uid),
      url: String(url || ""),
      at: Date.now()
    });
  });
  return out;
}
function xMerge(cur, fresh, url, gone) {
  var g = {};
  (Array.isArray(gone) ? gone : []).forEach(function(id) {
    if (id) g[String(id)] = 1;
  });
  var keep = xNorm(cur).filter(function(x) {
    return !(url && x.url === url);
  });
  var add = xNorm(fresh).filter(function(x) {
    return !g[x.id];
  });
  return xSort(keep.concat(add));
}
function xNext(list, now) {
  var up = xSort(list).filter(function(x) {
    return x.e > now;
  });
  return up.length ? up[0] : null;
}
function xDays(from, to) {
  var a = String(from || "").split("-"), b = String(to || "").split("-");
  if (a.length < 3 || b.length < 3) return 0;
  return Math.round((Date.UTC(+b[0], +b[1] - 1, +b[2]) - Date.UTC(+a[0], +a[1] - 1, +a[2])) / 864e5);
}
function examsStore(P) {
  function list() {
    if (!Array.isArray(P.goals.exams)) P.goals.exams = [];
    return P.goals.exams;
  }
  function gone() {
    if (!Array.isArray(P.goals.examsGone)) P.goals.examsGone = [];
    return P.goals.examsGone;
  }
  function link() {
    return String(P.goals.examsUrl || "");
  }
  function at() {
    return +P.goals.examsAt || 0;
  }
  function err() {
    return String(P.goals.examsErr || "");
  }
  function sync2() {
    var want = {}, touched = {};
    list().forEach(function(x) {
      var k = P.key(/* @__PURE__ */ new Date(+x.s)), id = "ex-" + x.id;
      want[k + "|" + id] = { k, rec: { id, t: x.n + (x.c ? " · " + x.c : ""), s: +x.s, e: +x.e, loc: x.loc || "", cal: "", w: "exam", x: 1 } };
    });
    Object.keys(P.days || {}).forEach(function(k) {
      var evs = P.days[k] && P.days[k].evs || [], keep = [], cut = false;
      evs.forEach(function(y) {
        if (y && y.w === "exam" && !want[k + "|" + y.id]) {
          cut = true;
          return;
        }
        keep.push(y);
      });
      if (cut) {
        P.days[k].evs = keep;
        touched[k] = 1;
      }
    });
    Object.keys(want).forEach(function(sig) {
      var w = want[sig], d = P.editDay(w.k);
      d.evs = d.evs || [];
      var hit = false;
      d.evs.forEach(function(y, i) {
        if (!y || y.id !== w.rec.id) return;
        hit = true;
        if (y.t !== w.rec.t || +y.s !== w.rec.s || +y.e !== w.rec.e || (y.loc || "") !== w.rec.loc || y.w !== "exam" || y.del) {
          d.evs[i] = w.rec;
          touched[w.k] = 1;
        }
      });
      if (!hit) {
        d.evs.push(w.rec);
        touched[w.k] = 1;
      }
    });
    var keys = Object.keys(touched);
    keys.forEach(function(k) {
      P.commit(k);
    });
    return keys.length;
  }
  function saveOne(rec) {
    var r = xNorm([rec])[0];
    if (!r) return null;
    var arr = list().slice(), hit = false;
    arr.forEach(function(x, i) {
      if (x.id === r.id) {
        arr[i] = r;
        hit = true;
      }
    });
    if (!hit) arr.push(r);
    P.goals.exams = xSort(arr);
    sync2();
    P.commit("goals");
    return r;
  }
  function del(id) {
    var sid = String(id || "");
    var was = list().filter(function(x) {
      return x.id === sid;
    })[0];
    P.goals.exams = list().filter(function(x) {
      return x.id !== sid;
    });
    if (was && was.url) {
      var g = gone();
      if (g.indexOf(sid) < 0) g.push(sid);
      P.goals.examsGone = g;
    }
    sync2();
    P.commit("goals");
  }
  function applyText(txt, url) {
    var fresh = xFromIcs(P.icsParse(txt), url);
    P.goals.examsAt = Date.now();
    if (!fresh.length) {
      P.goals.examsErr = "الرابط رجع من غير ولا امتحان";
      P.commit("goals");
      return 0;
    }
    P.goals.exams = xMerge(list(), fresh, url, gone());
    P.goals.examsUrl = url;
    P.goals.examsName = P.feedHost(url);
    P.goals.examsErr = "";
    sync2();
    P.commit("goals");
    return fresh.length;
  }
  function pull(url, manual) {
    return P.feedFetch(url).then(function(txt) {
      var n = applyText(txt, url);
      if (n) P.toast(n === 1 ? "امتحان واحد اتستورد" : n + " امتحانات اتستوردوا");
      if (manual || P.ui.tab === "exams") P.render();
      return n;
    }).catch(function(e) {
      P.goals.examsErr = P.feedErr(e);
      P.goals.examsAt = Date.now();
      P.commit("goals");
      if (manual || P.ui.tab === "exams") {
        P.render();
        P.toast("مقدرتش أجيب الجدول: " + P.goals.examsErr);
      }
      return 0;
    });
  }
  function importUrl(u) {
    var url = String(u == null ? "" : u).trim();
    if (!/^https?:\/\//i.test(url)) {
      P.toast("الصق رابط بيبدأ بـ http");
      return Promise.resolve(0);
    }
    var dup = (P.feeds ? P.feeds() : []).filter(function(f) {
      return f && f.url === url;
    })[0];
    if (dup) {
      P.feedDrop(dup.id);
      P.toast("شلت استيراد الرابط القديم من التقويم عشان ميبقاش مكرر");
    }
    return pull(url, true);
  }
  function importFile(name, txt) {
    var nm = String(name == null ? "" : name).replace(/\\/g, "/").split("/").pop();
    nm = nm.replace(/\.ics$/i, "").trim() || "ملف مستورد";
    var key2 = "file:" + nm;
    var body = String(txt == null ? "" : txt);
    P.goals.examsAt = Date.now();
    if (body.indexOf("BEGIN:VCALENDAR") < 0) {
      P.goals.examsErr = "الملف مش تقويم .ics — اختار ملف التقويم اللي نزّلته من Moodle";
      P.commit("goals");
      return 0;
    }
    var fresh = xFromIcs(P.icsParse(body), key2);
    if (!fresh.length) {
      P.goals.examsErr = "الملف مفيهوش ولا امتحان";
      P.commit("goals");
      return 0;
    }
    P.goals.exams = xMerge(list(), fresh, key2, gone());
    P.goals.examsUrl = key2;
    P.goals.examsName = nm;
    P.goals.examsErr = "";
    sync2();
    P.commit("goals");
    return fresh.length;
  }
  function refresh(manual) {
    var url = link();
    if (!url) {
      if (manual) P.toast("مفيش جدول مربوط برابط");
      return Promise.resolve(0);
    }
    if (url.indexOf("file:") === 0) {
      if (manual) P.toast("الجدول ده من ملف — استورد الملف تاني لو اتغيّر");
      return Promise.resolve(0);
    }
    if (!manual && Date.now() - at() < 6e5) return Promise.resolve(0);
    return pull(url, manual);
  }
  function auto() {
    if (link()) refresh(false);
  }
  function drop() {
    var url = link();
    P.goals.exams = list().filter(function(x) {
      return !(url && x.url === url);
    });
    P.goals.examsUrl = "";
    P.goals.examsAt = 0;
    P.goals.examsErr = "";
    P.goals.examsGone = [];
    sync2();
    P.commit("goals");
  }
  return { list, gone, link, at, err, sync: sync2, saveOne, del, importUrl, importFile, refresh, auto, drop };
}

// src/data/calgrid.ts
function calGrid(P) {
  function calMs(k, hh, mm) {
    var d = P.parse(k);
    d.setHours(hh || 0, mm || 0, 0, 0);
    return d.getTime();
  }
  function calCells() {
    var out = [], w = P.monthWeeks(P.ui.cY, P.ui.cM);
    w.forEach(function(s) {
      for (var i = 0; i < 7; i++) out.push(P.addDays(s, i));
    });
    return out;
  }
  function calSpan(e) {
    var out = [], k, end, g = 0;
    if (e.allDay && e.d0) {
      k = e.d0;
      end = e.d1 || e.d0;
    } else {
      k = P.key(/* @__PURE__ */ new Date(+e.begin));
      end = P.key(new Date(Math.max(+e.begin, +e.end - 1)));
    }
    while (k <= end && g < 40) {
      out.push(k);
      k = P.addDays(k, 1);
      g++;
    }
    return out;
  }
  function calFor(k) {
    var out = [];
    P.CAL.ev.forEach(function(e) {
      if (calSpan(e).indexOf(k) >= 0) out.push(e);
    });
    return out;
  }
  function calTime(e) {
    if (e.allDay) return "طوال اليوم";
    var d = /* @__PURE__ */ new Date(+e.begin);
    return P.hm(P.p2(d.getHours()) + ":" + P.p2(d.getMinutes()));
  }
  function calSub(e) {
    var out = [calTime(e)], nm = String(e.calName || "").trim();
    if (nm && nm.indexOf("@") < 0) out.push(P.esc(nm));
    if (e.loc) out.push(P.esc(e.loc));
    return out.join(" · ");
  }
  function calMeta(e) {
    var out = [], nm = String(e.calName || "").trim();
    if (nm && nm.indexOf("@") < 0) out.push(P.esc(nm));
    if (e.cat) out.push(P.esc(e.cat));
    if (e.feed) out.push("من " + P.esc(P.feedLabel(e.feed) || "تقويم مستورد"));
    if (e.loc) out.push(P.esc(e.loc));
    return out.join(" · ");
  }
  function calIsShared(c) {
    return !!(c && c.owner && c.account && String(c.owner).toLowerCase() !== String(c.account).toLowerCase());
  }
  function calLabel(c) {
    if (!c) return "";
    var nm = String(c.name || "").trim() || "تقويم", bits = [];
    if (calIsShared(c)) bits.push("مشترك");
    else if (nm.indexOf("@") >= 0) bits.push("حسابك");
    else if (/^Holidays in /i.test(nm) || /^Birthday calendar$/i.test(nm)) bits.push("جاهز من جوجل");
    bits.push(nm);
    if (!c.writable) bits.push("للقراءة بس");
    return bits.join(" · ");
  }
  return { calMs, calCells, calSpan, calFor, calTime, calSub, calMeta, calIsShared, calLabel };
}

// src/data/appts.ts
function appointments(P) {
  function evRec(k, id) {
    return (P.days[k] && P.days[k].evs || []).filter(function(x) {
      return x.id === id;
    })[0] || null;
  }
  function evKey(x) {
    return P.key(/* @__PURE__ */ new Date(+x.s));
  }
  function ownEvs(k) {
    return (P.days[k] && P.days[k].evs || []).filter(function(x) {
      return !x.del && evKey(x) === k;
    });
  }
  function evMarkDel(k, id) {
    var d = P.days[k];
    if (!d || !d.evs) return;
    d.evs.forEach(function(x) {
      if (x.id === id) {
        x.del = true;
        x.w = "web";
      }
    });
    P.commit(k);
  }
  function evReconcile() {
    if (!P.calNative() || !P.CAL.granted || !window.YawmiCal) return;
    var jobs = [];
    Object.keys(P.days).forEach(function(k) {
      (P.days[k] && P.days[k].evs || []).forEach(function(x) {
        if (x.pid && (x.del || x.w === "web")) jobs.push({ k, x });
      });
    });
    if (!jobs.length) return;
    var work = jobs.slice(0, 20).map(function(j) {
      var x = j.x;
      if (x.del) {
        return window.YawmiCal.del({ eventId: x.pid }).then(function() {
          evDrop(j.k, x.id);
        }).catch(function() {
        });
      }
      return window.YawmiCal.update({ eventId: x.pid, title: x.t, begin: +x.s, end: +x.e }).then(function() {
        var d = P.editDay(j.k);
        (d.evs || []).forEach(function(y) {
          if (y.id === x.id) y.w = "app";
        });
        P.commit(j.k);
      }).catch(function() {
      });
    });
    Promise.all(work).then(function() {
      P.CAL.loadedFor = "";
      if (P.ui.tab === "cal") P.render();
    });
  }
  function evSave(k, rec) {
    var d = P.editDay(k);
    d.evs = d.evs || [];
    var hit = false;
    d.evs.forEach(function(x, i) {
      if (x.id === rec.id) {
        d.evs[i] = rec;
        hit = true;
      }
    });
    if (!hit) d.evs.push(rec);
    P.commit(k);
  }
  function evDrop(k, id) {
    if (!P.days[k] || !P.days[k].evs) return;
    P.days[k].evs = P.days[k].evs.filter(function(x) {
      return x.id !== id;
    });
    P.commit(k);
  }
  function apptNotify() {
    if (!window.YawmiNotify) return;
    var first = false;
    try {
      first = !localStorage.getItem("yawmi.appt.asked");
    } catch (e) {
    }
    window.YawmiNotify.ensure().then(function(s) {
      s = s || {};
      if (first) {
        try {
          localStorage.setItem("yawmi.appt.asked", "1");
        } catch (e) {
        }
      }
      if (s.notif === false) {
        P.toast("الإشعارات مقفولة للإدارة — الموعد مش هينبّهك. الإعدادات › التطبيقات › الإدارة › الإشعارات");
        return;
      }
      if (s.exact === false) {
        if (first && confirm("عشان التنبيه يجي في ميعاد الموعد بالظبط، لازم تسمح للإدارة بـ«المنبهات والتذكيرات». أفتحلك الإعدادات؟"))
          window.YawmiNotify.openSettings();
        else if (!first) P.toast("المنبّه الدقيق مقفول — التنبيه ممكن يتأخر شوية");
      }
    }).catch(function() {
    });
  }
  function evOpenById(id) {
    if (!id) return false;
    var k = "", rec = null;
    Object.keys(P.days).forEach(function(x) {
      (P.days[x] && P.days[x].evs || []).forEach(function(y) {
        if (y && y.id === id && !y.del) {
          rec = y;
          k = x;
        }
      });
    });
    if (!rec) return false;
    P.ui.cY = +k.slice(0, 4);
    P.ui.cM = +k.slice(5, 7) - 1;
    P.ui.cSel = k;
    P.CAL.add = false;
    P.setTab("cal");
    P.calEvOpen("|" + +rec.s + "|" + rec.id + "|" + k);
    return true;
  }
  return { evRec, evKey, ownEvs, evMarkDel, evReconcile, evSave, evDrop, apptNotify, evOpenById };
}

// src/data/phonecal.ts
function phoneCal(P) {
  function calTarget() {
    var pick = P.CAL.pick || "";
    var c = (P.CAL.cals || []).filter(function(x) {
      return String(x.id) === String(pick);
    })[0];
    if (!c || !c.writable) c = (P.CAL.cals || []).filter(function(x) {
      return x.writable && x.primary;
    })[0] || (P.CAL.cals || []).filter(function(x) {
      return x.writable;
    })[0];
    return c || null;
  }
  function calEnsure() {
    if (!P.calNative()) {
      P.CAL.granted = false;
      return;
    }
    var tag = P.ui.cY + "-" + P.ui.cM;
    if (P.CAL.busy || P.CAL.loadedFor === tag) return;
    P.CAL.busy = true;
    P.CAL.loadedFor = tag;
    P.CAL.err = "";
    window.YawmiCal.status().then(function(s) {
      P.CAL.granted = !!(s && s.granted);
      P.CAL.canWrite = !!(s && s.write);
      if (!P.CAL.granted) return null;
      return window.YawmiCal.calendars().then(function(r) {
        P.CAL.cals = r && r.calendars || [];
        P.CAL.primary = r && r.primary || "";
        var ks = P.calCells();
        return window.YawmiCal.events(P.calMs(ks[0]), P.calMs(ks[ks.length - 1]) + 864e5).then(function(ev) {
          P.CAL.ev = ev && ev.events || [];
          P.CAL.err = ev && ev.err || "";
          try {
            P.evReconcile();
          } catch (e) {
          }
        });
      });
    }).catch(function(e) {
      P.CAL.err = String(e && (e.message || e) || "");
    }).then(function() {
      P.CAL.busy = false;
      var retry = P.CAL.granted && (P.CAL.err || !P.CAL.ev.length);
      if (retry && (P.CAL.tries = (P.CAL.tries || 0) + 1) < 3) P.CAL.loadedFor = "";
      else P.CAL.tries = 0;
      if (P.ui.tab === "cal") P.render();
      calUpStart();
    });
  }
  function calAsk() {
    if (!P.calNative()) return;
    P.CAL.asked = true;
    P.CAL.busy = true;
    window.YawmiCal.request().then(function(s) {
      P.CAL.granted = !!(s && s.granted);
      P.CAL.canWrite = !!(s && s.write);
    }).catch(function() {
    }).then(function() {
      P.CAL.busy = false;
      P.CAL.loadedFor = "";
      if (P.ui.tab === "cal") P.render();
    });
  }
  function calUpStart() {
    if (!P.calNative()) {
      P.CAL.wState = "off";
      calUpPush();
      return;
    }
    var now = Date.now();
    window.YawmiCal.status().then(function(s) {
      P.CAL.granted = !!(s && s.granted);
      P.CAL.canWrite = !!(s && s.write);
      if (!P.CAL.granted) {
        P.CAL.wState = "perm";
        return null;
      }
      return window.YawmiCal.events(now, now + 14 * 864e5).then(function(ev) {
        P.CAL.wEv = ev && ev.events || [];
        P.CAL.err = ev && ev.err || "";
        P.CAL.wState = P.CAL.err ? "err" : "ok";
      });
    }).catch(function(e) {
      P.CAL.err = String(e && (e.message || e) || "");
      P.CAL.wState = "err";
    }).then(function() {
      P.CAL.wAt = Date.now();
      calUpPush();
    });
  }
  function calUpPush() {
    if (!P.CAL.wState || P.CAL.wState === "wait") return;
    try {
      if (window.yawmiWidgetPush) window.yawmiWidgetPush(true);
    } catch (e) {
    }
  }
  function calOwnTimes(k) {
    var PT = P.ptimes(k), wr = P.goals.wr && typeof P.goals.wr === "object" ? P.goals.wr : {}, out = [];
    P.PR.forEach(function(p) {
      out.push({ t: PT[p[0]], n: p[1] });
    });
    P.WRD.forEach(function(w) {
      var v = wr[w[0]];
      if (!v || !/^\d{1,2}:\d{2}$/.test(v)) return;
      var a = String(v).split(":");
      out.push({ t: +a[0] + +a[1] / 60, n: w[1] });
    });
    out.sort(function(a, b) {
      return a.t - b.t;
    });
    return out;
  }
  return { calTarget, calEnsure, calAsk, calUpStart, calUpPush, calOwnTimes };
}

// src/data/metrics.ts
var M_DEF = { pray: 5, taskRate: 80 };
function mGBase(D) {
  return { pray: Math.min(5, D.goals.pray || M_DEF.pray), taskRate: Math.min(100, D.goals.taskRate || M_DEF.taskRate) };
}
function mPick(D, map, k) {
  var b = null;
  Object.keys(map || {}).forEach(function(x) {
    if (x <= k && (b === null || x > b)) b = x;
  });
  return b;
}
function mGw(D, k) {
  var b = mPick(D, D.goals.w, D.weekStart(k || D.todayKey()));
  var o = Object.assign(mGBase(D), b ? D.goals.w[b] : {});
  o.taskRate = Math.min(100, o.taskRate);
  o.pray = Math.min(5, o.pray);
  return o;
}
function mPKey(D, mode, a) {
  return mode === "week" ? D.weekStart(a) : mode === "month" ? a.slice(0, 7) : a.slice(0, 4);
}
function mNextKey(D, mode, pk) {
  if (mode === "week") return D.addDays(pk, 7);
  if (mode === "month") {
    var y = +pk.slice(0, 4), m = +pk.slice(5, 7);
    return m === 12 ? y + 1 + "-01" : y + "-" + D.p2(m + 1);
  }
  return String(+pk + 1);
}
function mPeriodKeys(D, mode, a) {
  var o = [], y = +a.slice(0, 4);
  if (mode === "week") {
    var st = D.weekStart(a);
    for (var i = 0; i < 7; i++) o.push(D.addDays(st, i));
    return o;
  }
  if (mode === "month") {
    var m = +a.slice(5, 7) - 1;
    for (var j = 1; j <= D.daysIn(y, m); j++) o.push(y + "-" + D.p2(m + 1) + "-" + D.p2(j));
    return o;
  }
  for (var mm = 0; mm < 12; mm++) for (var dd = 1; dd <= D.daysIn(y, mm); dd++) o.push(y + "-" + D.p2(mm + 1) + "-" + D.p2(dd));
  return o;
}
function mGRes(D, mode, pk) {
  var bag = mode === "week" ? D.goals.w : mode === "month" ? D.goals.m : D.goals.y, b = mPick(D, bag, pk);
  if (mode === "week") return { v: Object.assign(mGBase(D), b ? bag[b] : {}), explicit: !!b, own: b === pk, from: b };
  var g = mGw(D, mode === "month" ? pk + "-15" : pk + "-07-01"), n = mode === "month" ? D.daysIn(+pk.slice(0, 4), +pk.slice(5, 7) - 1) : 365;
  var d = { pray: g.pray, taskRate: g.taskRate };
  return { v: Object.assign(d, b ? bag[b] : {}), explicit: !!b, own: b === pk, from: b };
}
function mHrs(D, min) {
  if (!min) return "0 س";
  if (min < 60) return Math.round(min) + " د";
  var h = Math.round(min / 6) / 10;
  return String(h).replace(/\.0$/, "") + " س";
}
function mNum(D, n) {
  return String(Math.round(n * 10) / 10).replace(/\.0$/, "");
}
function mDayM(D, k) {
  var d = D.days[k];
  if (!d) return { tracked: false };
  var pn = D.prayN(d), hasTasks = d.tasks.length > 0;
  if (!hasTasks && !pn) return { tracked: false };
  var g = mGw(D, k), done = d.tasks.filter(function(t) {
    return t.d;
  }).length;
  var tasks = hasTasks ? Math.min(1, done / d.tasks.length / (g.taskRate / 100)) : null;
  var pray2 = Math.min(1, pn / g.pray);
  var parts = [pray2];
  if (tasks != null) parts.push(tasks);
  var score = parts.reduce(function(a, b) {
    return a + b;
  }, 0) / parts.length * 100;
  return { tracked: true, score, pray: pray2, tasks, done, total: d.tasks.length, prayN: pn };
}
function mPrayProg(D, A, keys, g) {
  var el = D.elapsedN(keys), want = g * el;
  return { txt: A.pray + " صلاة (هدفك " + mNum(D, g) + " في اليوم)", pct: want ? Math.min(100, A.pray / want * 100) : 0 };
}
function mGlowC(D, x) {
  if (x.c !== void 0) return x.c;
  var b = null;
  Object.keys(D.days).forEach(function(k) {
    var d = D.days[k];
    if (d && d.glow && d.glow[x.id] && (b === null || k > b)) b = k;
  });
  return b;
}
function mGlowIn(D, keys) {
  var set = {};
  keys.forEach(function(k) {
    set[k] = 1;
  });
  return (D.goals.g || []).filter(function(x) {
    var c = mGlowC(D, x);
    return c && set[c];
  }).sort(function(a, b) {
    return mGlowC(D, a) < mGlowC(D, b) ? -1 : 1;
  });
}
function mShortD(D, k) {
  var d = D.parse(k);
  return d.getDate() + " " + D.MONTHS[d.getMonth()];
}
function mLvl(D, s) {
  return s >= 90 ? "ممتاز" : s >= 70 ? "كويس" : s >= 50 ? "مقبول" : "محتاج شغل";
}
function mBikeStats(D, d) {
  var a = d && d.bike || [], km = 0, mn = 0, kt = 0;
  a.forEach(function(b) {
    km += +b.km || 0;
    mn += +b.m || 0;
    if (+b.m > 0) kt += +b.km || 0;
  });
  return { km: D.r2(km), m: mn, n: a.length, kt: D.r2(kt) };
}
function mHm(D, t) {
  var a = String(t).split(":"), h = +a[0];
  return (h % 12 || 12) + ":" + a[1] + " " + (h >= 12 ? "م" : "ص");
}
function mSpeed(D, km, mn) {
  return mn > 0 ? mNum(D, km / (mn / 60)) : "—";
}

// src/data/trip.ts
function tNative(D) {
  return !!(window.YawmiTrip && window.YawmiTrip.start);
}
function tDiag(D) {
  return D.TRIP.diag || {};
}
function tApply(D, r) {
  if (!r) return;
  if (typeof r.distM === "number") D.TRIP.dist = r.distM;
  if (r.points) D.TRIP.pts = r.points;
  if (r.lastFixAt) D.TRIP.fixAt = r.lastFixAt;
  if (r.accuracy != null) D.TRIP.acc = r.accuracy;
  if (r.path && window.YawmiMap && r.path !== D.TRIP.npath) {
    D.TRIP.npath = r.path;
    try {
      var q = window.YawmiMap.dec(r.path);
      if (q && q.length >= (D.TRIP.path || []).length) D.TRIP.path = q;
    } catch (e) {
    }
  }
  D.TRIP.diag = r;
  tReadDiag(D);
}
function tStatus(D, cb) {
  if (!tNative(D) || !window.YawmiTrip.status) {
    if (cb) cb(null);
    return;
  }
  try {
    window.YawmiTrip.status().then(function(s) {
      D.TRIP.diag = s || null;
      tReadDiag(D);
      if (cb) cb(s);
    }).catch(function() {
      if (cb) cb(null);
    });
  } catch (e) {
    if (cb) cb(null);
  }
}
function tReadDiag(D) {
  var s = tDiag(D), w = "", hint = "";
  if (s.fine === false && s.coarse === true) w = "الإدارة مسموح له بالموقع التقريبي بس — خليه «دقيق» من إعدادات الموقع.";
  else if (s.fine === false && s.coarse === false) w = "الإدارة مش مسموح له بالموقع — من إعدادات التطبيقات › الإدارة › الأذونات › الموقع.";
  else if (s.gpsOn === false && s.netOn === false) w = "الموقع مقفول من إعدادات الفون — مفيش قياس خالص.";
  else if (s.running && s.subs === 0 && !(s.startedAt && Date.now() - s.startedAt < 6e3)) w = "الفون مقالش للقياس يبدأ (" + (s.provErr || "مفيش اشتراك") + ").";
  if (!w) {
    if (s.bg === false) hint = "لو الشاشة قفلت القياس ممكن يقف — من إعدادات الموقع اختار «السماح دائماً» للإدارة.";
    else if (s.batteryOk === false) hint = "لو الفون بيوفّر بطارية جامد ممكن يوقف القياس — خلي الإدارة «بدون قيود».";
  }
  D.TRIP.warn = w;
  D.TRIP.hint = hint;
}
function tZeroWhy(D) {
  var s = tDiag(D);
  var fixes = +s.fixes || 0, rej = +s.rej || 0, best = +s.best || 0;
  if (!fixes && !s.running && !s.subs) return "القياس مقامش أصلاً.";
  if (!fixes && !s.subs) return "الفون مقالش للقياس يبدأ" + (s.provErr ? " (" + s.provErr + ")" : "") + ".";
  if (!fixes) return "مفيش ولا إشارة GPS وصلت — اتأكد إن الموقع مفتوح وإن الإدارة مسموح له بيه.";
  if (rej >= fixes) return "الإشارة كانت ضعيفة: " + fixes + " إشارة وكلها مرفوضة" + (best ? " (أحسن دقة " + Math.round(best) + " م)" : "") + ".";
  return "وصلت " + fixes + " إشارة بس المسافة فضلت صفر.";
}
function tEnd(D, cb) {
  D.TRIP.on = false;
  if (D.TRIP.web != null) {
    try {
      navigator.geolocation.clearWatch(D.TRIP.web);
    } catch (e) {
    }
    D.TRIP.web = null;
  }
  if (tNative(D) && window.YawmiTrip.stop) {
    try {
      window.YawmiTrip.stop().then(function(r) {
        tApply(D, r);
        return window.YawmiTrip.status ? window.YawmiTrip.status() : null;
      }).then(function(s) {
        if (s) {
          D.TRIP.diag = s;
          tReadDiag(D);
        }
        D.TRIP.endWhy = tZeroWhy(D);
        if (cb) cb();
      }).catch(function() {
        D.TRIP.endWhy = tZeroWhy(D);
        if (cb) cb();
      });
      return;
    } catch (e) {
    }
  }
  D.TRIP.endWhy = tZeroWhy(D);
  if (cb) cb();
}
function tKm(D) {
  return Math.max(0, D.TRIP.dist) / 1e3;
}
function tElapsed(D) {
  return D.st().rideStart ? Math.max(0, (D.st().rideEnd || Date.now()) - D.st().rideStart) : 0;
}
function tAvg(D) {
  var s = tElapsed(D);
  return s > 3e3 && D.TRIP.dist > 5 ? D.TRIP.dist / 1e3 / (s / 36e5) : null;
}
function tRad(D, x) {
  return x * Math.PI / 180;
}
function tM(D, a, b) {
  var R = 6371e3, dLat = tRad(D, b.lat - a.lat), dLon = tRad(D, b.lon - a.lon);
  var q = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(tRad(D, a.lat)) * Math.cos(tRad(D, b.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(q)));
}
function tSave(D) {
  try {
    localStorage.setItem(D.TRIP_KEY, JSON.stringify({ d: D.TRIP.dist, l: D.TRIP.last, p: D.TRIP.pts, a: D.TRIP.acc, f: D.TRIP.fixAt, s: D.st().rideStart, pt: D.TRIP.path && D.TRIP.path.length > 1 && window.YawmiMap ? window.YawmiMap.enc(D.TRIP.path) : "" }));
  } catch (e) {
  }
}
function tLoad(D) {
  try {
    var o = JSON.parse(localStorage.getItem(D.TRIP_KEY) || "null");
    if (o && o.s && o.s === D.st().rideStart) {
      D.TRIP.dist = +o.d || 0;
      D.TRIP.last = o.l || null;
      D.TRIP.pts = +o.p || 0;
      D.TRIP.acc = o.a == null ? null : +o.a;
      D.TRIP.fixAt = +o.f || 0;
      if (o.pt && window.YawmiMap) {
        try {
          D.TRIP.path = window.YawmiMap.dec(o.pt);
        } catch (e) {
        }
      }
      if (!D.TRIP.path) D.TRIP.path = [];
    }
  } catch (e) {
  }
}
function tPathAdd(D, lat, lon) {
  if (!D.TRIP.path) D.TRIP.path = [];
  var p = D.TRIP.path[D.TRIP.path.length - 1];
  if (p && tM(D, { lat: p[0], lon: p[1] }, { lat, lon }) < 12) return;
  D.TRIP.path.push([Math.round(lat * 1e5) / 1e5, Math.round(lon * 1e5) / 1e5]);
  if (D.TRIP.path.length > 2500) {
    var k = [], i = 0;
    for (; i < D.TRIP.path.length; i += 2) k.push(D.TRIP.path[i]);
    k.push(D.TRIP.path[D.TRIP.path.length - 1]);
    D.TRIP.path = k;
  }
}
function tFix(D, lat, lon, acc, ts) {
  acc = +acc;
  ts = +ts || Date.now();
  if (!(acc > 0) || acc > 25) {
    D.TRIP.acc = acc || D.TRIP.acc;
    return;
  }
  D.TRIP.acc = acc;
  D.TRIP.fixAt = ts;
  if (!D.TRIP.last) {
    D.TRIP.last = { lat, lon, t: ts };
    tPathAdd(D, lat, lon);
    tSave(D);
    return;
  }
  var d = tM(D, D.TRIP.last, { lat, lon }), dt = ts - D.TRIP.last.t;
  if (dt > 0 && dt < 3e3 && d > 60) return;
  if (dt > 0 && d / dt > 45) return;
  if (d < 5) return;
  D.TRIP.dist += d;
  D.TRIP.pts++;
  D.TRIP.last = { lat, lon, t: ts };
  tPathAdd(D, lat, lon);
  tSave(D);
}
function tNote(D) {
  if (D.TRIP.err) return D.TRIP.err;
  if (D.TRIP.warn) return "⚠️ " + D.TRIP.warn;
  var s = tDiag(D);
  if (tNative(D) && s.running) {
    var bits = [];
    if (+s.fixes) bits.push("📡 " + s.fixes + " إشارة");
    else bits.push("📡 مفيش إشارة لسه");
    if (+s.rej) bits.push(s.rej + " مرفوضة");
    if (+s.best) bits.push("أحسن دقة " + Math.round(s.best) + " م");
    if (+s.retries) bits.push("جرّبت تاني " + s.retries + " مرة");
    if (s.bg !== false) bits.push("وبيكمل والشاشة مقفولة");
    return bits.join(" · ");
  }
  if (!D.TRIP.fixAt) return "بنستنى إشارة GPS… سيب الموبايل في إيدك أو في جيبك بره";
  var t = "📡 القياس شغال" + (D.TRIP.acc ? " · دقة " + Math.round(D.TRIP.acc) + " م" : "");
  if (tNative(D)) return t + " · بيكمل والشاشة مقفولة";
  return t + " · لو قفلت الشاشة أو خرجت من المتصفح القياس بيقف";
}
function tStop(D) {
  D.TRIP.on = false;
  if (D.TRIP.web != null) {
    try {
      navigator.geolocation.clearWatch(D.TRIP.web);
    } catch (e) {
    }
    D.TRIP.web = null;
  }
  if (tNative(D) && window.YawmiTrip.stop) {
    try {
      window.YawmiTrip.stop();
    } catch (e) {
    }
  }
}
function tPull(D) {
  if (!tNative(D) || !window.YawmiTrip.stats) return;
  try {
    window.YawmiTrip.stats().then(function(r) {
      if (!r) return;
      tApply(D, r);
      if (r.running === false && D.TRIP.on) D.TRIP.on = false;
    }).catch(function() {
    });
  } catch (e) {
  }
}
function tWatch(D, fresh) {
  D.TRIP.err = "";
  if (tNative(D)) {
    D.TRIP.src = "native";
    try {
      window.YawmiTrip.start(fresh !== false).then(function(r) {
        D.TRIP.on = true;
        tApply(D, r);
        tPull(D);
        setTimeout(function() {
          tStatus(D, function(s) {
            if (D.TRIP.warn) D.toast(D.TRIP.warn);
            else if (D.TRIP.hint && fresh !== false) D.toast(D.TRIP.hint);
            if (D.ui().tab === "fun") D.render();
          });
        }, 1200);
      }).catch(function(e) {
        D.TRIP.on = false;
        D.TRIP.err = "القياس مش شغال — " + (e && e.message ? e.message : "مفيش إذن للموقع") + ". اكتب المسافة بإيدك.";
        if (D.ui().tab === "fun") D.render();
      });
    } catch (e) {
      D.TRIP.err = "مفيش إذن للموقع — اكتب المسافة بإيدك";
    }
    return;
  }
  if (!navigator.geolocation) {
    D.TRIP.err = "الجهاز ده مش بيدّي موقع";
    return;
  }
  D.TRIP.src = "web";
  try {
    D.TRIP.web = navigator.geolocation.watchPosition(function(p) {
      D.TRIP.on = true;
      D.TRIP.err = "";
      tFix(D, p.coords.latitude, p.coords.longitude, p.coords.accuracy, p.timestamp);
    }, function(e) {
      D.TRIP.on = false;
      D.TRIP.err = e && e.code === 1 ? "مفيش إذن للموقع. اكتب المسافة بإيدك." : "مش قادر أقرا الـ GPS دلوقتي";
      if (D.ui().tab === "fun") D.render();
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 15e3 });
  } catch (e) {
    D.TRIP.err = "مش قادر أشغّل الـ GPS";
  }
}
function tLive(D) {
  var e = D.gid("rideDur");
  if (!e || !D.st().rideStart || D.st().rideEnd) return;
  e.textContent = D.dur(Date.now() - D.st().rideStart);
  var k = D.gid("rideKm");
  if (k) k.textContent = D.num(tKm(D));
  var v = D.gid("rideSpd");
  if (v) {
    var a = tAvg(D);
    v.textContent = a != null ? D.num(a) : "—";
  }
  var n = D.gid("rideNote");
  if (n) {
    var t = tNote(D);
    if (n.textContent !== t) n.textContent = t;
  }
}
function tRideBox(D) {
  var h = '<div class="ridebox">';
  if (D.st().rideStart && D.st().rideEnd) {
    var mk = tKm(D), ma = tAvg(D);
    h += '<div class="muted" style="font-size:13px">' + (D.TRIP.dist > 5 ? "القياس سجّل" : "اكتب المسافة") + '</div><div class="rt num">' + D.dur(D.st().rideEnd - D.st().rideStart) + '</div><div class="muted num" style="font-size:13px;margin-bottom:8px">من ' + D.clock(D.st().rideStart) + " إلى " + D.clock(D.st().rideEnd) + (D.TRIP.dist > 5 ? " · " + D.num(mk) + " كم" + (ma != null ? " · " + D.num(ma) + " كم/س" : "") : "") + "</div>" + (D.TRIP.path && D.TRIP.path.length > 1 && window.YawmiMap ? '<div class="rmap-inline" data-rmap="' + D.esc(window.YawmiMap.enc(D.TRIP.path)) + '" data-h="190" style="height:190px"></div>' : "") + '<div class="row" style="justify-content:center;align-items:flex-end"><div style="flex:0 1 130px;text-align:start"><label class="field-label" for="rdKm">المسافة (كم)</label><input type="text" id="rdKm" inputmode="decimal" placeholder="12.5" data-enter="saveride" autocomplete="off" value="' + (D.TRIP.dist > 5 ? D.num(mk) : "") + '"></div><button class="btn primary" data-act="saveride">احفظ الرحلة</button></div><div class="muted" style="font-size:12px;margin-top:6px">' + (D.TRIP.dist > 5 ? "الأرقام دي من الـ GPS. لو عايز تعدّلها اكتب في الخانة." : (D.TRIP.endWhy || tZeroWhy(D)) + " اكتب المسافة بإيدك.") + "</div>" + (D.TRIP.dist > 5 ? "" : '<div style="margin-top:6px"><button class="btn ghost sm" data-act="openloc">إعدادات الموقع</button></div>') + '<div style="margin-top:10px"><button class="btn ghost sm" data-act="cancelride">إلغاء الرحلة</button></div>';
  } else if (D.st().rideStart) {
    h += '<div class="muted" style="font-size:13px">الرحلة شغالة من <span class="num">' + D.clock(D.st().rideStart) + '</span></div><div class="odo num" style="margin:8px 0"><div><b id="rideKm">' + D.num(tKm(D)) + '</b><span>كم</span></div><div><b id="rideDur">' + D.dur(Date.now() - D.st().rideStart) + '</b><span>الوقت</span></div><div><b id="rideSpd">' + (tAvg(D) != null ? D.num(tAvg(D)) : "—") + '</b><span>كم/س</span></div></div><div class="muted" id="rideNote" style="font-size:12px;margin-bottom:10px">' + tNote(D) + '</div><button class="btn stop" data-act="endride">■ أنهي الرحلة</button><div style="margin-top:6px"><button class="btn ghost sm" data-act="cancelride">ضغطت ابدأ بالغلط</button></div>';
  } else {
    h += '<button class="btn primary" data-act="startride">▶ ابدأ الرحلة</button><div class="muted" style="font-size:12px;margin-top:8px">' + (tNative(D) ? "المسافة والوقت والسرعة بيتقاسوا لوحدهم من الـ GPS، وبيكمّل والشاشة مقفولة" : "المسافة والوقت بيتقاسوا لوحدهم من الـ GPS طول ما الشاشة مفتوحة") + "</div>";
  }
  return h + "</div>";
}
function tFinishRide(D, km) {
  var s = D.st().rideStart, e = D.st().rideEnd || Date.now(), sd = new Date(s), ed = new Date(e), tk = D.key(sd);
  var mins = Math.max(1, Math.min(Math.round((e - s) / 6e4), 1440));
  var bad = D.rideCheck(km, mins);
  if (bad) {
    D.toast(bad);
    D.commit("state");
    return;
  }
  var rec = { id: D.uid(), km: D.r2(Math.min(km, 1e3)), m: mins, s: D.p2(sd.getHours()) + ":" + D.p2(sd.getMinutes()), e: D.p2(ed.getHours()) + ":" + D.p2(ed.getMinutes()) };
  if (D.TRIP.path && D.TRIP.path.length > 1 && window.YawmiMap) {
    try {
      rec.p = window.YawmiMap.enc(D.TRIP.path);
    } catch (e2) {
    }
  }
  D.editDay(tk).bike.push(rec);
  D.st().rideStart = null;
  D.st().rideEnd = null;
  D.TRIP.path = [];
  ["bkKm", "rdKm", "bkH", "bkM", "bkS", "bkE"].forEach(function(i) {
    var el = D.gid(i);
    if (el) el.value = "";
  });
  D.commit(tk);
  D.commit("state");
}

// src/data/learn.ts
function cmdNorm(s) {
  s = String(s == null ? "" : s);
  s = s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "");
  s = s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
  s = s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776));
  s = s.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ة/g, "ه");
  s = s.replace(/(^|\s)لل/g, "$1ال");
  s = s.replace(/[،,؛;!؟?"«»]/g, " ").replace(/\s+/g, " ").trim();
  return s;
}
function cmdLearnGet(D, s) {
  const k = cmdNorm(s);
  return k ? D.learn[k] || null : null;
}
function cmdLearnList(D) {
  return Object.keys(D.learn).map((k) => ({ k, raw: D.learn[k].raw || k, t: D.learn[k].t || 0 })).sort((a, b) => b.t - a.t);
}

// src/screens/actions-day.ts
function actionsFor(D) {
  return {
    togglehab: function(a) {
      var d = D.editDay(D.ui.dayKey);
      if (!d.hb) d.hb = {};
      d.hb[a] = d.hb[a] ? false : 1;
      D.commit(D.ui.dayKey);
    },
    hlevel: function(a) {
      var q = a.split(":"), d = D.editDay(D.ui.dayKey);
      if (!d.hb) d.hb = {};
      var l = +q[1];
      d.hb[q[0]] = d.hb[q[0]] === l ? false : l;
      D.commit(D.ui.dayKey);
    },
    rvset: function(a) {
      var p = a.split(":"), d = D.editDay(D.ui.dayKey);
      if (!d.rv) d.rv = {};
      if (d.rv[p[0]] === +p[1]) delete d.rv[p[0]];
      else d.rv[p[0]] = +p[1];
      D.commit(D.ui.dayKey);
    },
    campgt: function(a) {
      var d = D.editDay(D.todayKey());
      if (!d.cg) d.cg = {};
      d.cg[a] = !d.cg[a];
      D.commit(D.todayKey());
    },
    cgt: function(a) {
      var d = D.editDay(D.ui.dayKey);
      if (!d.cg) d.cg = {};
      d.cg[a] = !d.cg[a];
      D.commit(D.ui.dayKey);
    }
  };
}

// src/screens/calendar.ts
function calendarPage(P) {
  function calView() {
    P.calEnsure();
    var y = P.ui.cY, m = P.ui.cM, tk = P.todayKey(), ks = P.calCells(), sel = P.ui.cSel || tk;
    if (P.monthOf(sel) !== m || +sel.slice(0, 4) !== y) sel = y === (/* @__PURE__ */ new Date()).getFullYear() && m === (/* @__PURE__ */ new Date()).getMonth() ? tk : y + "-" + P.p2(m + 1) + "-01";
    var note = "";
    if (!P.calNative()) {
      note = '<div class="card"><b style="font-size:16px">تقويم الفون مش متاح هنا</b><div class="muted" style="font-size:13px;margin-top:6px">المواعيد اللي تحت هي مواعيد الإدارة بس. تقويم الفون بيتقرا جوه تطبيق أندرويد.</div></div>';
    } else if (!P.CAL.granted) {
      note = '<div class="card"><b style="font-size:16px">محتاجين إذن التقويم</b><div class="muted" style="font-size:13px;margin-top:6px">الإدارة بيقرا مواعيد الفون ويعرضها هنا، ومفيش حاجة بتطلع من الفون.</div><button class="btn primary" data-act="calask" style="margin-top:12px;width:100%">اسمح بالتقويم</button><div class="muted" style="font-size:12px;margin-top:8px">لو شاشة الإذن مش ظاهرة: الإعدادات › التطبيقات › الإدارة › الأذونات › التقويم.</div></div>';
      if (!P.CAL.asked && !P.CAL.busy) {
        P.CAL.asked = true;
        setTimeout(function() {
          try {
            P.calAsk();
          } catch (e) {
          }
        }, 80);
      }
    }
    var sy = null;
    try {
      sy = P.syncState && P.syncState();
    } catch (e) {
    }
    if (sy) {
      var ok = sy.s === "ok", bad = sy.s === "err";
      var stxt = ok ? "متزامن" : sy.t ? String(sy.t) : bad ? "مشكلة في المزامنة" : "جاري المزامنة";
      var sdot = ok ? "var(--good)" : bad ? "var(--danger)" : "var(--muted)";
      note = '<div class="card" style="padding:12px 14px"><div class="row" style="justify-content:space-between;align-items:center;gap:10px"><span style="display:inline-flex;align-items:center;gap:8px"><i style="width:9px;height:9px;border-radius:50%;background:' + sdot + ';display:inline-block"></i><b style="font-size:14px">المزامنة</b></span><span class="muted" style="font-size:13px">' + P.esc(stxt) + (ok && sy.lastUp ? " · آخر رفع " + P.agoTxt(sy.lastUp) : "") + "</span></div></div>" + note;
    }
    var h = note + '<div class="pgh"><b>التقويم</b>' + (P.calNative() && P.CAL.granted ? '<button class="btn sm" data-act="calrefresh">تحديث</button>' : "") + "</div>";
    h += '<div class="card calcard"><div class="datenav"><button class="icon-btn" data-act="calprev" aria-label="الشهر اللي قبله">›</button><div class="t"><b>' + P.MONTHS[m] + " " + y + '</b><span class="num">' + P.daysIn(y, m) + ' يوم</span></div><button class="icon-btn" data-act="calnext" aria-label="الشهر اللي بعده">‹</button></div>' + (y !== (/* @__PURE__ */ new Date()).getFullYear() || m !== (/* @__PURE__ */ new Date()).getMonth() ? '<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="caltoday">ارجع لشهر النهارده</button></div>' : "") + '<div class="calwd">' + P.WDS.map(function(w) {
      return "<span>" + w + "</span>";
    }).join("") + '</div><div class="calgrid">';
    ks.forEach(function(k) {
      var ev = P.calAll(k), inM = P.monthOf(k) === m && +k.slice(0, 4) === y;
      h += '<button class="calc' + (inM ? "" : " off") + (k === tk ? " today" : "") + (k === sel ? " sel" : "") + '" data-act="calsel" data-arg="' + k + '" aria-pressed="' + (k === sel) + '" aria-label="' + P.longDate(k) + (ev.length ? " · " + ev.length + " موعد" : "") + '"><span class="d num">' + P.dayNum(k) + '</span><span class="dots">' + ev.slice(0, 3).map(function(e) {
        return '<i style="background:' + P.esc(e.color || "var(--accent)") + '"></i>';
      }).join("") + "</span></button>";
    });
    h += "</div>";
    if (!P.calNative()) h += '<div class="calnote">تقويم الموبايل بيظهر جوه تطبيق أندرويد بس. اللي هنا مواعيد الإدارة.</div>';
    else if (P.CAL.err) h += '<div class="calnote">' + P.esc(P.CAL.err) + "</div>";
    h += "</div>";
    h += '<div class="card calday"><h2>' + P.longDate(sel) + "</h2>";
    var evList = P.calAll(sel);
    if (evList.length) h += '<ul class="list calev">' + evList.map(function(e) {
      var mt = P.calMeta(e);
      return '<li data-act="calev" data-arg="' + P.esc(String(e.eventId || "")) + "|" + (+e.begin || 0) + "|" + P.esc(e.recId || "") + "|" + P.esc(e.recDay || "") + '"><span class="tx"><span class="l1"><span class="cdot" style="background:' + P.esc(e.color || "var(--accent)") + '"></span><b>' + P.esc(e.title) + '</b><small class="num">' + P.calTime(e) + "</small></span>" + (mt ? '<em class="l2">' + mt + "</em>" : "") + "</span></li>";
    }).join("") + "</ul>";
    else if (P.calNative() && P.CAL.granted) h += '<div class="empty">' + (P.CAL.busy ? "بنجيب مواعيد اليوم…" : "مفيش مواعيد في اليوم ده.") + "</div>";
    h += '<div class="own-h">مواعيد الإدارة · توقيت مطاي</div><ul class="list calev">' + P.calOwnTimes(sel).map(function(o) {
      return '<li><span class="tx"><span class="l1"><span class="cdot" style="background:var(--accent)"></span><b>' + P.esc(o.n) + '</b><small class="num">' + P.pf(o.t) + "</small></span></span></li>";
    }).join("") + "</ul></div>";
    h += '<button class="card mcard" data-act="tab" data-arg="exams"><span class="mc-h"><span class="fold-t"><b>الامتحانات</b><small class="num">' + P.esc(P.examsLabel() || "") + '</small></span><i class="chev" aria-hidden="true">‹</i></span><span class="fold-pv">جدول الامتحانات كله في مكان واحد</span></button>';
    h += '<button class="card mcard" data-act="feedopen"><span class="mc-h"><span class="fold-t"><b>استيراد تقويم</b><small class="num">' + (P.feeds().length || "") + '</small></span><i class="chev" aria-hidden="true">‹</i></span><span class="fold-pv">مواعيد Moodle أو أي ملف ics</span></button>';
    if (!P.calNative() || !P.CAL.granted) {
    } else if (P.CAL.add) {
      var nn = /* @__PURE__ */ new Date(), hh = nn.getHours(), mm2 = nn.getMinutes() >= 30 ? 30 : 0;
      var defT = P.p2(Math.min(23, hh + 1)) + ":" + P.p2(mm2), tg = P.calTarget();
      h += '<div class="card"><h2>موعد جديد <small>' + P.longDate(P.ui.cSel || P.todayKey()) + '</small></h2><label class="field-label" for="caT">اسم الموعد</label><input type="text" id="caT" placeholder="مثال: دكتور" data-enter="calsave" autocomplete="off"><div class="row" style="gap:8px;margin-top:10px"><div style="flex:1 1 130px"><label class="field-label" for="caD">اليوم</label><input type="date" id="caD" value="' + (P.ui.cSel || P.todayKey()) + '"></div><div style="flex:1 1 100px"><label class="field-label" for="caS">الساعة</label><input type="time" id="caS" value="' + defT + '"></div></div><div class="field-label" style="margin-top:10px">المدة</div><div class="row" style="gap:6px">' + [[30, "30 د"], [60, "ساعة"], [90, "ساعة ونص"], [120, "ساعتين"]].map(function(x) {
        return '<button class="chip num" data-act="caldur" data-arg="' + x[0] + '" aria-pressed="' + (+P.CAL.dur === x[0]) + '">' + x[1] + "</button>";
      }).join("") + "</div>" + (P.CAL.cals.length > 1 && P.ui.calPick ? '<label class="field-label" for="caC" style="margin-top:10px">التقويم</label><select id="caC">' + P.CAL.cals.map(function(c) {
        return '<option value="' + P.esc(c.id) + '"' + (tg && String(c.id) === String(tg.id) ? " selected" : "") + (c.writable ? "" : " disabled") + ">" + P.esc(P.calLabel(c)) + "</option>";
      }).join("") + '</select><button class="btn ghost sm" data-act="calpick" data-arg="0" style="margin-top:8px">خليه زي ما هو</button>' : tg ? '<div class="muted" style="font-size:13px;margin-top:10px">هيتحفظ في: ' + P.esc(P.calLabel(tg)) + (P.CAL.cals.length > 1 ? ' <button class="btn ghost sm" data-act="calpick" data-arg="1">تغيير</button>' : "") + "</div>" : "") + '<div class="row" style="gap:8px;margin-top:14px"><button class="btn primary" style="flex:1" data-act="calsave">' + (P.CAL.saving ? "بينزل…" : "أضف الموعد") + '</button><button class="btn" style="flex:1" data-act="caladdclose">إلغاء</button></div><div class="muted" style="font-size:12px;margin-top:8px">الموعد بيتحفظ في تقويم الفون نفسه، فهيظهر في أي تطبيق تقويم عندك.</div></div>';
    } else {
      h += '<div class="card caladd"><button class="btn primary" data-act="caladdopen" style="width:100%">+ إضافة موعد</button></div>';
    }
    return h;
  }
  function calEvClose() {
    var b = P.gid("calBox");
    if (b && b.parentNode) b.parentNode.removeChild(b);
    P.calEvUI = null;
  }
  function calEvFind(a) {
    var p = String(a || "").split("|"), pid = p[0] || "", b = +p[1] || 0, rid = p[2] || "", dk = p[3] || "";
    var rec = rid ? P.evRec(dk, rid) : null;
    var inst = pid ? (P.CAL.ev || []).filter(function(e) {
      return String(e.eventId) === pid && +e.begin === b;
    })[0] : null;
    if (!inst && !rec) return null;
    return { inst: inst || null, rec: rec || null, day: dk || (rec ? P.evKey(rec) : P.key(new Date(b || Date.now()))) };
  }
  function calEvOpen(a, dur) {
    var f = calEvFind(a);
    if (!f) return;
    if (!f.rec && !P.calNative()) return;
    var inst = f.inst, rec = f.rec;
    var title = inst ? inst.title : rec ? rec.t : "";
    var begin = inst ? +inst.begin : rec ? +rec.s : 0;
    var end = inst ? +inst.end : rec ? +rec.e : begin;
    var allDay = inst ? !!inst.allDay : false;
    var calId = inst ? String(inst.cal || "") : rec ? String(rec.cal || "") : "";
    var loc = inst ? inst.loc || "" : rec ? rec.loc || "" : "";
    var c = (P.CAL.cals || []).filter(function(x) {
      return String(x.id) === calId;
    })[0];
    var beg = /* @__PURE__ */ new Date(+begin), mins = Math.max(5, Math.round((end - begin) / 6e4)) || 60;
    calEvClose();
    P.calEvUI = {
      eventId: inst ? String(inst.eventId) : "",
      recId: rec ? rec.id : "",
      day: f.day,
      begin,
      allDay,
      dur: +dur || mins,
      cal: calId,
      loc
    };
    var dk = P.key(beg), tm = P.p2(beg.getHours()) + ":" + P.p2(beg.getMinutes());
    var h = '<h3>تعديل الموعد</h3><label class="field-label" for="ceT">اسم الموعد</label><input type="text" id="ceT" value="' + P.esc(title) + '" data-enter="calevsave" autocomplete="off">';
    if (!allDay) {
      h += '<div class="fr"><div><label class="field-label" for="ceD">اليوم</label><input type="date" id="ceD" value="' + dk + '"></div><div><label class="field-label" for="ceS">الساعة</label><input type="time" id="ceS" value="' + tm + '"></div></div><div class="field-label">المدة</div><div class="row" style="gap:6px">' + [[30, "30 د"], [60, "ساعة"], [90, "ساعة ونص"], [120, "ساعتين"]].map(function(x) {
        return '<button class="chip num" data-act="calevdur" data-arg="' + x[0] + '" aria-pressed="' + (+P.calEvUI.dur === x[0]) + '">' + x[1] + "</button>";
      }).join("") + "</div>";
    } else {
      h += '<div class="muted" style="font-size:13px">موعد طوال اليوم: تقدر تغيّر اسمه أو تحذفه.</div>';
    }
    h += '<div class="muted" style="font-size:13px">التقويم: ' + P.esc(c ? P.calLabel(c) : "الإدارة") + "</div>" + (rec && rec.feed ? '<div class="muted" style="font-size:12px">مستورد من: ' + P.esc(P.feedLabel(rec.feed) || "تقويم") + "</div>" : "") + (P.calNative() ? "" : '<div class="muted" style="font-size:12px">التعديل هنا في الإدارة، وبيتزامن مع تقويم الفون أول ما تفتح التطبيق.</div>') + '<div class="acts"><button class="btn primary" data-act="calevsave">حفظ</button><button class="btn" data-act="calevcancel">إلغاء</button><button class="btn" data-act="calevdel" style="color:var(--danger)">احذف</button></div>';
    var box = document.createElement("div");
    box.id = "calBox";
    box.className = "edb";
    box.setAttribute("data-act", "calevcancel");
    box.innerHTML = '<div class="sh" data-act="calstop" role="dialog" aria-label="تعديل الموعد">' + h + "</div>";
    document.body.appendChild(box);
    var fe = box.querySelector("input");
    if (fe) {
      fe.focus();
      try {
        var n = fe.value.length;
        fe.setSelectionRange(n, n);
      } catch (err) {
      }
    }
  }
  return { calView, calEvClose, calEvFind, calEvOpen };
}

// src/screens/actions-calendar.ts
function calActions(D) {
  return {
    gocal: function() {
      D.setTab("cal");
    },
    calprev: function() {
      D.ui.cM--;
      if (D.ui.cM < 0) {
        D.ui.cM = 11;
        D.ui.cY--;
      }
      D.CAL.loadedFor = "";
      D.CAL.add = false;
      D.render();
    },
    calnext: function() {
      D.ui.cM++;
      if (D.ui.cM > 11) {
        D.ui.cM = 0;
        D.ui.cY++;
      }
      D.CAL.loadedFor = "";
      D.CAL.add = false;
      D.render();
    },
    caltoday: function() {
      var n = /* @__PURE__ */ new Date();
      D.ui.cY = n.getFullYear();
      D.ui.cM = n.getMonth();
      D.ui.cSel = D.todayKey();
      D.CAL.loadedFor = "";
      D.CAL.add = false;
      D.render();
    },
    calsel: function(a) {
      D.ui.cSel = a;
      D.CAL.add = false;
      if (D.monthOf(a) !== D.ui.cM || +a.slice(0, 4) !== D.ui.cY) {
        D.ui.cY = +a.slice(0, 4);
        D.ui.cM = D.monthOf(a);
        D.CAL.loadedFor = "";
      }
      D.render();
    },
    calask: function() {
      D.calAsk();
    },
    calrefresh: function() {
      D.CAL.loadedFor = "";
      D.CAL.err = "";
      D.render();
    },
    caladdopen: function() {
      D.CAL.add = true;
      D.CAL.addFor = D.ui.cSel || D.todayKey();
      D.render();
    },
    caladdclose: function() {
      D.CAL.add = false;
      D.render();
    },
    caldur: function(a) {
      D.CAL.dur = +a || 60;
      D.render();
    },
    calsave: function() {
      if (!D.calNative() || !D.CAL.granted) {
        D.toast("التقويم مش متاح هنا");
        return;
      }
      var t = (D.val("caT") || "").trim();
      if (!t) {
        var e = D.gid("caT");
        if (e) e.focus();
        D.toast("اكتب اسم الموعد");
        return;
      }
      var dk = D.val("caD") || D.ui.cSel || D.todayKey(), tm = D.val("caS") || "09:00";
      if (!/^\d{1,2}:\d{2}$/.test(tm)) {
        D.toast("اختار وقت صحيح");
        return;
      }
      var a = String(tm).split(":"), d = D.parse(dk);
      d.setHours(+a[0], +a[1], 0, 0);
      var begin = d.getTime(), end = begin + (+D.CAL.dur || 60) * 6e4;
      var tg = D.calTarget(), calId = D.val("caC") || (tg ? tg.id : "") || D.CAL.pick || D.CAL.primary || "";
      if (calId) D.calPickSave(calId);
      D.ui.calPick = false;
      D.CAL.saving = true;
      D.render();
      D.YawmiCal.add({ title: t, begin, end, calendarId: calId }).then(function(r) {
        var pid = String(r && r.id || "");
        D.evSave(D.key(new Date(begin)), { id: D.uid(), t, s: begin, e: end, cal: calId, pid, loc: "" });
        D.apptNotify();
        D.CAL.saving = false;
        D.CAL.add = false;
        D.CAL.loadedFor = "";
        D.CAL.err = "";
        D.toast("اتضاف الموعد");
        if (D.ui.tab === "cal") D.render();
      }).catch(function() {
        D.CAL.saving = false;
        D.toast("التقويم رفض الموعد — جرّب تقويم تاني");
        if (D.ui.tab === "cal") D.render();
      });
    }
  };
}

// src/screens/actions-ride.ts
function rideActions(D) {
  return {
    startride: function() {
      D.st.rideStart = Date.now();
      D.st.rideEnd = null;
      D.TRIP.dist = 0;
      D.TRIP.last = null;
      D.TRIP.pts = 0;
      D.TRIP.acc = null;
      D.TRIP.fixAt = 0;
      D.TRIP.err = "";
      D.TRIP.path = [];
      D.TRIP.npath = "";
      D.tripSave();
      D.commit("state");
      D.tripWatch(true);
      D.toast("بدأت الرحلة. سلامتك");
    },
    endride: function() {
      D.st.rideEnd = Date.now();
      D.tripSave();
      D.tripEnd(function() {
        D.commit("state");
        if (!(D.TRIP.dist > 5)) D.toast(D.tripZeroWhy() + " اكتب المسافة بإيدك.");
      });
    },
    saveride: function() {
      var km = D.numval("rdKm");
      if (!(km > 0)) {
        var el = D.gid("rdKm");
        if (el) el.focus();
        D.toast("اكتب المسافة بالكيلو");
        return;
      }
      D.finishRide(km);
    },
    bikemap: function(id) {
      var d = D.days[D.ui.dayKey] || {}, b = (d.bike || []).filter(function(x) {
        return x.id === id;
      })[0];
      if (!b || !b.p || !D.YawmiMap) {
        D.toast("مفيش مسار مسجل للرحلة دي");
        return;
      }
      var pts = [];
      try {
        pts = D.YawmiMap.dec(b.p);
      } catch (e) {
      }
      if (pts.length < 2) {
        D.toast("مفيش مسار مسجل للرحلة دي");
        return;
      }
      var km = +b.km || 0, mn = +b.m || 0;
      D.YawmiMap.open({ pts, meta: D.longDate(D.ui.dayKey) + " · " + D.num(km) + " كم" + (mn ? " · " + D.hrs(mn) + " · " + D.speed(km, mn) + " كم/س" : "") + (b.s && b.e ? " · " + D.hm(b.s) + " – " + D.hm(b.e) : "") });
    },
    openloc: function() {
      if (D.YawmiTrip && D.YawmiTrip.openLocationSettings) D.YawmiTrip.openLocationSettings();
    },
    cancelride: function() {
      D.tripStop();
      D.st.rideStart = null;
      D.st.rideEnd = null;
      D.TRIP.dist = 0;
      D.TRIP.last = null;
      D.TRIP.pts = 0;
      D.TRIP.fixAt = 0;
      D.TRIP.path = [];
      D.TRIP.npath = "";
      D.tripSave();
      D.commit("state");
    },
    bkkm: function(a) {
      var el = D.gid("bkKm");
      if (el) {
        el.value = a;
        el.focus();
      }
    },
    bkmin: function(a) {
      var h = D.gid("bkH"), m = D.gid("bkM");
      a = +a;
      if (h) h.value = Math.floor(a / 60) || "";
      if (m) m.value = a % 60 || "";
    },
    addbike: function() {
      var km = D.numval("bkKm"), h = D.numval("bkH") || 0, mn = D.numval("bkM") || 0, tot = Math.round(h * 60 + mn), s = D.val("bkS"), e = D.val("bkE");
      if (s && e && !tot) {
        var pa = s.split(":"), pb = e.split(":"), df = +pb[0] * 60 + +pb[1] - (+pa[0] * 60 + +pa[1]);
        if (df <= 0) df += 1440;
        tot = df;
      }
      var bad = D.rideCheck(km, tot);
      if (bad) {
        D.toast(bad);
        return;
      }
      if (!(km > 0)) {
        var el = D.gid("bkKm");
        if (el) el.focus();
        D.toast("اكتب المسافة بالكيلو");
        return;
      }
      D.editDay(D.ui.dayKey).bike.push({ id: D.uid(), km: D.r2(Math.min(km, 1e3)), m: Math.max(0, Math.min(tot, 1440)), s: s && e ? s : null, e: s && e ? e : null });
      ["bkKm", "bkH", "bkM", "bkS", "bkE"].forEach(function(i) {
        var el2 = D.gid(i);
        if (el2) el2.value = "";
      });
      D.commit(D.ui.dayKey);
    },
    delbike: function(a) {
      var k = D.ui.dayKey, d = D.editDay(k), sn = JSON.stringify(d);
      d.bike = d.bike.filter(function(x) {
        return x.id !== a;
      });
      D.commit(k);
      D.undoDay(k, sn);
    }
  };
}

// src/screens/actions-list.ts
function listActions(D) {
  return {
    delglow: function(a) {
      var sn = JSON.stringify(D.goals.g || []);
      D.goals.g = (D.goals.g || []).filter(function(x) {
        return x.id !== a;
      });
      D.commit("goals");
      D.toast("اتحذف", function() {
        D.goals.g = JSON.parse(sn);
        D.commit("goals");
      });
    },
    toggleglow: function(a) {
      (D.goals.g || []).forEach(function(x) {
        if (x.id !== a) return;
        x.c = D.glowC(x) ? null : D.todayKey();
      });
      D.commit("goals");
      0;
    },
    addtask: function() {
      var t = D.val("tkTx").trim();
      if (!t) {
        D.gid("tkTx").focus();
        return;
      }
      var rm = D.val("tkRm");
      D.editDay(D.ui.dayKey).tasks.push({ id: D.uid(), t, k: "other", d: false, c: Date.now(), r: rm || null });
      var rme = D.gid("tkRm");
      if (rme) rme.value = "";
      (function(e) {
        e.value = "";
        e.style.height = "";
      })(D.gid("tkTx"));
      D.commit(D.ui.dayKey);
      var el = D.gid("tkTx");
      if (el) el.focus();
    },
    starttask: function(a) {
      D.editDay(D.ui.dayKey).tasks.forEach(function(t) {
        if (t.id !== a) return;
        if (t.a && !t.d) {
          t.a = null;
          t.z = null;
        } else if (!t.a) {
          t.a = Date.now();
          t.z = null;
          t.d = false;
        }
      });
      D.commit(D.ui.dayKey);
    },
    toggletask: function(a) {
      D.editDay(D.ui.dayKey).tasks.forEach(function(t) {
        if (t.id !== a) return;
        if (t.d) {
          t.d = false;
          t.z = null;
        } else {
          t.d = true;
          if (!t.z) t.z = Date.now();
        }
      });
      D.commit(D.ui.dayKey);
    },
    deltask: function(a) {
      var k = D.ui.dayKey, d = D.editDay(k), sn = JSON.stringify(d);
      d.tasks = d.tasks.filter(function(x) {
        return x.id !== a;
      });
      D.commit(k);
      D.undoDay(k, sn);
    },
    carry: function() {
      var yk = D.addDays(D.ui.dayKey, -1);
      D.carryMove(yk, null, D.ui.dayKey);
      D.commit(yk);
      D.commit(D.ui.dayKey);
    },
    ctoggle: function(a) {
      var p = a.split("|");
      D.editDay(p[0]).tasks.forEach(function(t) {
        if (t.id === p[1]) {
          t.d = true;
          if (!t.z) t.z = Date.now();
        }
      });
      D.commit(p[0]);
    },
    cmv: function(a) {
      var p = a.split("|");
      D.carryMove(p[0], p[1]);
      D.commit(p[0]);
      D.commit(D.todayKey());
    },
    cdel: function(a) {
      var p = a.split("|"), d = D.editDay(p[0]), sn = JSON.stringify(d);
      d.tasks = d.tasks.filter(function(x) {
        return x.id !== p[1];
      });
      D.commit(p[0]);
      D.undoDay(p[0], sn);
    },
    cmvall: function() {
      var tk = D.todayKey();
      Object.keys(D.days).forEach(function(k) {
        if (k < tk && D.carryMove(k)) D.commit(k);
      });
      D.commit(tk);
    },
    addnote: function() {
      var t = D.val("ntTx").trim();
      if (!t) {
        D.gid("ntTx").focus();
        return;
      }
      var n = /* @__PURE__ */ new Date();
      D.editDay(D.ui.dayKey).notes.push({ id: D.uid(), at: D.p2(n.getHours()) + ":" + D.p2(n.getMinutes()), t });
      (function(e) {
        e.value = "";
        e.style.height = "";
      })(D.gid("ntTx"));
      D.commit(D.ui.dayKey);
    },
    delnote: function(a) {
      var k = D.ui.dayKey, d = D.editDay(k), sn = JSON.stringify(d);
      d.notes = d.notes.filter(function(x) {
        return x.id !== a;
      });
      D.commit(k);
      D.undoDay(k, sn);
    },
    togglewd: function(a) {
      var d = D.editDay(D.ui.dayKey);
      if (!d.wd) d.wd = {};
      d.wd[a] = !d.wd[a];
      D.commit(D.ui.dayKey);
    },
    togglepray: function(a) {
      var d = D.editDay(D.ui.dayKey);
      if (!d.pray) d.pray = {};
      d.pray[a] = !d.pray[a];
      D.commit(D.ui.dayKey);
    }
  };
}

// src/screens/actions-spend.ts
function spendActions(D) {
  return {
    spcat: function(a) {
      D.ui.spCat = a;
      D.render();
    },
    addspend: function() {
      var v = D.numval("spAmt");
      if (v > 1e5) {
        D.toast("المبلغ كبير أوي، الحد الأقصى 100000 جنيه");
        return;
      }
      if (!(v > 0)) {
        var el = D.gid("spAmt");
        if (el) el.focus();
        D.toast("اكتب المبلغ");
        return;
      }
      var cat = D.ui.spCat || "transport", n = /* @__PURE__ */ new Date(), note = cat === "other" ? D.val("spNote").trim() : "", d = D.editDay(D.ui.dayKey);
      if (!d.expenses) d.expenses = [];
      d.expenses.push({ id: D.uid(), c: cat, a: D.r2(Math.min(v, 1e6)), n: note, at: D.p2(n.getHours()) + ":" + D.p2(n.getMinutes()) });
      ["spAmt", "spNote"].forEach(function(i) {
        var e = D.gid(i);
        if (e) e.value = "";
      });
      D.commit(D.ui.dayKey);
    },
    setcash: function() {
      var el = D.gid("spCash"), raw = el ? el.value.trim() : "", d = D.editDay(D.ui.dayKey);
      if (raw === "") {
        d.cash = null;
        D.commit(D.ui.dayKey);
        return;
      }
      var v = D.numval("spCash");
      if (!(v >= 0) || v > 1e6) {
        D.toast("اكتب مبلغ صح");
        return;
      }
      d.cash = D.r2(v);
      D.commit(D.ui.dayKey);
    },
    delspend: function(a) {
      var k = D.ui.dayKey, d = D.editDay(k), sn = JSON.stringify(d);
      d.expenses = (d.expenses || []).filter(function(x) {
        return x.id !== a;
      });
      D.commit(k);
      D.undoDay(k, sn);
    }
  };
}

// src/screens/actions-nav.ts
function studyOpenElsewhere() {
  var C = window.Capacitor;
  var nat = !!(C && C.isNativePlatform && C.isNativePlatform());
  /* مذاكرة على النسخة الحية دايماً — نفس الرابط في التطبيق والويب، ومفيش نسخة جوه الأبك */
  var u = window.YawmiStudyLocal || "https://ahmedeliwa0.github.io/Study/";
  var S = window.YawmiShell;
  if (S && S.openStudy) {
    try {
      S.openStudy({ url: u });
      return;
    } catch (e) {
    }
  }
  if (nat) {
    location.href = u;
    return;
  }
  window.open(u, "_blank", "noopener");
}
function navActions(D) {
  return {
    /* تاب مذاكرة: بيتفتح جوه التطبيق فوق الإدارة (WebView جوه نفس النافذة) */
    tab: function(a) {
      var S = window.YawmiShell;
      if (a === "study") {
        if (S && S.openStudyTab) {
          try {
            if (D.ui.tab !== "study") window.__yawmiStudyPrev = D.ui.tab;
            D.setTab("study");
            var k = "";
            try {
              var Y = window.YAWMI;
              if (Y && Y.studyApiKey) k = String(Y.studyApiKey);
            } catch (e) {
            }
            var pr = S.openStudyTab({ apiKey: k });
            if (pr && pr.catch) pr.catch(function() {
            });
            return;
          } catch (e) {
          }
        }
        studyOpenElsewhere();
        return;
      }
      if (D.ui.tab === "study" && S && S.closeStudyTab) {
        try {
          S.closeStudyTab();
        } catch (e) {
        }
      }
      D.setTab(a);
    },
    tkmenu: function(a) {
      D.ui.tkMenu = D.ui.tkMenu === a ? null : a;
      D.render();
    },
    emetric: function(a) {
      D.ui.eMetric = a;
      D.render();
    },
    menu: function() {
      var m = D.gid("menuP"), b = D.gid("menuB");
      m.hidden = !m.hidden;
      b.setAttribute("aria-expanded", String(!m.hidden));
    },
    dprev: function() {
      D.ui.dayKey = D.addDays(D.ui.dayKey, -1);
      D.render();
    },
    dnext: function() {
      D.ui.dayKey = D.addDays(D.ui.dayKey, 1);
      D.render();
    },
    dtoday: function() {
      D.ui.dayKey = D.todayKey();
      D.render();
    },
    gospend: function() {
      D.ui.dayKey = D.todayKey();
      D.setTab("spend");
    },
    gofun: function() {
      D.ui.dayKey = D.todayKey();
      D.setTab("fun");
    },
    /* a home-screen card was tapped: land on the page it belongs to */
    wgo: function(a) {
      if (a === "tasks") {
        D.ui.dayKey = D.todayKey();
        D.setTab("day");
        D.A_.openpage("tasks");
        return "tasks";
      }
      if (a === "pray") {
        D.ui.dayKey = D.todayKey();
        D.ui.dsub = "pray";
        D.ui.page = null;
        D.setTab("day");
        return "pray";
      }
      if (a === "cal") {
        D.setTab("cal");
        return "cal";
      }
      if (a === "fun") {
        D.A_.gofun();
        return "fun";
      }
      if (a === "week") {
        D.ui.eMode = "week";
        D.ui.eAnchor = D.weekStart(D.todayKey());
        D.ui.eMom = false;
        D.ui.cs = {};
        D.setTab("review");
        return "week";
      }
      return "";
    },
    gomoments: function() {
      D.setTab("moments");
    },
    /* مذاكرة: تطبيق الدراسة المنفصل. جوه الغلاف بيفتح في نفس الشاشة (والرجوع بيرجع للإدارة)،
       وبره الغلاف بيفتح في تاب جديد عشان الإدارة يفضل مفتوح. */
    gostudy: function() {
      studyOpenElsewhere();
    },
    shareopen: function() {
      D.shareOpen();
    },
    shareclose: function() {
      D.shareClose();
    },
    sharetog: function(a) {
      D.SHARE_ON[a] = !D.SHARE_ON[a];
      D.shareDraw();
    },
    shareall: function() {
      var on = !D.SHARE_SEC.every(function(x) {
        return D.SHARE_ON[x[0]];
      });
      D.SHARE_SEC.forEach(function(x) {
        D.SHARE_ON[x[0]] = on;
      });
      D.shareDraw();
    },
    sharego: function() {
      D.shareGo();
    },
    gocarry: function() {
      D.ui.dsub = "carry";
      D.setTab("day");
    },
    goglow: function() {
      D.setTab("goals");
    },
    gocamp: function() {
      D.setTab("camp");
    }
  };
}

// src/screens/actions-sleep.ts
function sleepActions(D) {
  return {
    sleepgo: function() {
      if (D.openSleep()) {
        D.toast("انت نايم بالفعل");
        return;
      }
      var k = D.todayKey(), d = D.editDay(k), sn = JSON.stringify(d);
      if (!d.ev) d.ev = [];
      d.ev.push({ id: D.uid(), k: "sleep", at: Date.now() });
      D.commit(k);
      D.undoDay(k, sn);
    },
    wakeup: function() {
      var o = D.openSleep();
      if (!o) {
        D.toast("مفيش نوم متسجل");
        return;
      }
      var k = D.todayKey(), d = D.editDay(k), sn = JSON.stringify(d), n = Date.now();
      if (!d.ev) d.ev = [];
      d.ev.push({ id: D.uid(), k: "wake", at: n, dur: Math.max(0, n - o.e.at - 36e5) });
      D.commit(k);
      D.undoDay(k, sn);
    },
    evlog: function(a) {
      var k = D.ui.dayKey, d = D.editDay(k), sn = JSON.stringify(d);
      if (!d.ev) d.ev = [];
      var t = D.parse(k), n = /* @__PURE__ */ new Date();
      t.setHours(n.getHours(), n.getMinutes(), 0, 0);
      d.ev.push({ id: D.uid(), k: a, at: t.getTime() });
      D.commit(k);
      D.undoDay(k, sn);
    },
    evdel: function(a) {
      var k = D.ui.dayKey, d = D.editDay(k), sn = JSON.stringify(d);
      d.ev = (d.ev || []).filter(function(x) {
        return x.id !== a;
      });
      D.commit(k);
      D.undoDay(k, sn);
    },
    rvsave: function() {
      var k = D.ui.dayKey, d = D.editDay(k);
      if (!d.rv) d.rv = {};
      d.rv.l = D.val("rvL" + k.replace(/-/g, "")).trim();
      D.commit(k);
      D.toast("اتحفظت المراجعة");
    }
  };
}

// src/screens/actions-calev.ts
function calEvActions(D) {
  return {
    calpick: function(a) {
      D.ui.calPick = String(a) !== "0";
      D.render();
    },
    calev: function(a) {
      D.calEvOpen(a);
    },
    calstop: function() {
    },
    calevcancel: function() {
      D.calEvClose();
    },
    calevdur: function(a) {
      if (!D.calEvUI) return;
      var cur = D.calEvUI;
      D.calEvOpen(String(cur.eventId || "") + "|" + +cur.begin + "|" + String(cur.recId || "") + "|" + String(cur.day || ""), +a || 60);
    },
    calevsave: function() {
      if (!D.calEvUI) return;
      var t = (D.val("ceT") || "").trim();
      if (!t) {
        D.toast("اكتب اسم الموعد");
        return;
      }
      var cur = D.calEvUI, recId = cur.recId, eventId = cur.eventId;
      var beg = +cur.begin, dk = cur.day || D.key(new Date(beg)), end = beg + (+cur.dur || 60) * 6e4;
      if (!cur.allDay) {
        var dkv = D.val("ceD") || D.key(new Date(beg)), tm = D.val("ceS") || "09:00";
        if (!/^\d{1,2}:\d{2}$/.test(tm)) {
          D.toast("اختار وقت صحيح");
          return;
        }
        var a = String(tm).split(":"), d = D.parse(dkv);
        d.setHours(+a[0], +a[1], 0, 0);
        beg = d.getTime();
        end = beg + (+cur.dur || 60) * 6e4;
        dk = dkv;
      }
      if (recId) {
        var old = null;
        Object.keys(D.days).forEach(function(k) {
          (D.days[k] && D.days[k].evs || []).forEach(function(x) {
            if (x.id === recId) old = k;
          });
        });
        if (old && old !== dk) D.evDrop(old, recId);
        D.evSave(dk, { id: recId, t, s: beg, e: end, cal: cur.cal || "", pid: eventId || "", loc: cur.loc || "", w: eventId ? "app" : "web" });
        D.apptNotify();
      }
      var done = function(msg) {
        D.calEvClose();
        D.CAL.loadedFor = "";
        D.toast(msg);
        if (D.ui.tab === "cal") D.render();
      };
      if (eventId) {
        window.YawmiCal.update({ eventId, title: t, begin: cur.allDay ? null : beg, end: cur.allDay ? null : end }).then(function() {
          done("اتعدل الموعد");
        }).catch(function() {
          if (recId) done("اتحفظ في الإدارة، وتقويم الفون رفض التعديل");
          else D.toast("التقويم رفض التعديل");
        });
      } else done("اتعدل الموعد");
    },
    calevdel: function() {
      if (!D.calEvUI) return;
      if (!confirm("تحذف الموعد ده؟")) return;
      var cur = D.calEvUI, recId = cur.recId, eventId = cur.eventId, dk = cur.day;
      var done = function(msg) {
        D.calEvClose();
        D.CAL.loadedFor = "";
        D.toast(msg);
        if (D.ui.tab === "cal") D.render();
      };
      if (eventId) {
        window.YawmiCal.del({ eventId }).then(function() {
          if (recId) D.evDrop(dk, recId);
          done("اتحذف الموعد");
        }).catch(function() {
          if (recId) {
            D.evMarkDel(dk, recId);
            done("اتشال من الإدارة، وتقويم الفون رفض الحذف");
          } else D.toast("التقويم رفض الحذف");
        });
      } else {
        if (recId) D.evMarkDel(dk, recId);
        done("اتحذف الموعد");
      }
    }
  };
}

// src/screens/actions-moments.ts
function momentsActions(D) {
  return {
    editmom: function(a) {
      var m = D.moms[a];
      if (!m) return;
      D.ui.momEdit = a;
      D.ui.momForm = false;
      D.ui.momImg = m.img || null;
      var el = D.gid("momTx");
      if (el) el.value = m.t;
      D.render();
      window.scrollTo(0, 0);
      el = D.gid("momTx");
      if (el) el.focus();
    },
    momnew: function() {
      D.ui.momEdit = null;
      D.ui.momImg = null;
      var el0 = D.gid("momTx");
      if (el0) el0.value = "";
      D.ui.momForm = true;
      D.render();
      var el = D.gid("momTx");
      if (el) el.focus();
    },
    momcancel: function() {
      D.ui.momForm = false;
      D.ui.momEdit = null;
      D.ui.momImg = null;
      D.render();
    },
    momrmimg: function() {
      D.ui.momImg = null;
      D.render();
    },
    momsave: function() {
      var t = D.val("momTx").trim();
      if (!t && !D.ui.momImg) {
        D.toast("اكتب اللحظة أو أضف صورة");
        var el = D.gid("momTx");
        if (el) el.focus();
        return;
      }
      if (D.ui.momEdit && D.moms[D.ui.momEdit]) {
        var em = D.moms[D.ui.momEdit];
        em.t = t;
        em.img = D.ui.momImg || null;
        em.u = Date.now();
        var fl = D.ui.momFull && D.ui.momFullOf === D.ui.momImg ? D.ui.momFull : null, oa = em.aid;
        if (fl) {
          D.imgPut(D.ui.momEdit, fl);
          em.aid = null;
          if (oa) D.delAsset(oa);
          D.upQ.push(D.ui.momEdit);
          D.pumpUp();
        } else if (!D.ui.momImg) {
          D.imgDel(D.ui.momEdit);
          em.aid = null;
          if (oa) D.delAsset(oa);
        }
        var eid = D.ui.momEdit;
        D.ui.momEdit = null;
        D.ui.momForm = false;
        D.ui.momImg = null;
        D.commitMom(eid);
        return;
      }
      var n = /* @__PURE__ */ new Date(), id = D.uid();
      var fl = D.ui.momFull && D.ui.momFullOf === D.ui.momImg ? D.ui.momFull : null;
      if (fl) {
        D.imgPut(id, fl);
        D.upQ.push(id);
        D.pumpUp();
      }
      D.moms[id] = { id, k: D.ui.dayKey, t, at: D.p2(n.getHours()) + ":" + D.p2(n.getMinutes()), img: D.ui.momImg || null, u: Date.now() };
      D.ui.momForm = false;
      D.ui.momImg = null;
      D.commitMom(id);
    },
    delmom: function(a) {
      var m = D.moms[a];
      if (!m) return;
      D.gone[a] = true;
      delete D.moms[a];
      if (D.ui.momBig === a) D.ui.momBig = null;
      D.commitMom(a);
      var dt = setTimeout(function() {
        if (m.aid) D.delAsset(m.aid);
        D.imgDel(a);
      }, 3e3);
      D.toast("اتحذفت اللحظة", function() {
        clearTimeout(dt);
        delete D.gone[a];
        m.u = Date.now();
        D.moms[a] = m;
        D.commitMom(a);
      });
    },
    mombig: function(a) {
      D.ui.momBig = a;
      D.ui.lbSeen = false;
      D.ui.momBigSrc = null;
      D.render();
      D.imgGet(a).then(function(u) {
        var m = D.moms[a];
        if (!u && m && m.aid) u = "/_blob/" + m.aid;
        if (u && D.ui.momBig === a) {
          D.ui.momBigSrc = u;
          D.ui.momBigFor = a;
          D.render();
        }
      });
    },
    momclose: function() {
      D.ui.momBig = null;
      D.ui.lbSeen = false;
      D.render();
    },
    emoms: function() {
      D.ui.eMom = true;
      D.render();
      window.scrollTo(0, 0);
      D.swap();
    }
  };
}

// src/screens/actions-settings.ts
function settingsActions(D) {
  return {
    retrynow: function() {
      D.flushAll();
      D.setStatus("wait", "جاري المزامنة");
    },
    alarmtest: function() {
      if (!window.yawmiAlarmTest) {
        D.toast("التجربة في تطبيق الأندرويد بس");
        return;
      }
      window.yawmiAlarmTest().then(function(st) {
        D.toast(st && st.testAt ? "التنبيه جاي بعد ١٠ ثواني" : "مش قادر أسلّح التجربة");
        setTimeout(function() {
          D.alarmPaint();
        }, 500);
      }).catch(function() {
        D.toast("مش قادر أسلّح التجربة");
      });
    },
    alarmset: function() {
      if (window.yawmiAlarmSettings) window.yawmiAlarmSettings().then(function() {
        setTimeout(function() {
          D.alarmPaint();
        }, 800);
      });
      else D.toast("ده في تطبيق الأندرويد بس");
    },
    addglow: function() {
      var t = D.val("glTx").trim();
      if (!t) {
        var e0 = D.gid("glTx");
        if (e0) e0.focus();
        return;
      }
      D.goals.g = D.goals.g || [];
      D.goals.g.push({ id: D.uid(), t, s: D.todayKey(), c: null, r: D.val("glRm") || null });
      D.gid("glTx").value = "";
      var gre = D.gid("glRm");
      if (gre) gre.value = "";
      D.commit("goals");
      var el = D.gid("glTx");
      if (el) el.focus();
    },
    logout: function() {
      var n = D.pending();
      var msg = "تسجيل الخروج والرجوع لشاشة الدخول؟\n\n";
      msg += n ? "فيه " + n + " تعديل لسه مترفعوش للسيرفر. هيفضلوا محفوظين على الجهاز، ومش هيوصلوا لحسابك غير لما تدخل تاني من نفس الجهاز.\n\n" : "كل حاجة متزامنة مع حسابك.\n\n";
      msg += "بياناتك على الجهاز مش هتتمسح.";
      if (!confirm(msg)) return;
      var done = function() {
        D.location.reload();
      };
      try {
        D.firebase.auth().signOut().then(done, done);
      } catch (e) {
        done();
      }
    },
    wipelocal: function() {
      var n = D.pending();
      if (n) {
        alert("فيه " + n + " تعديل لسه مترفعوش. استنى لحد ما المزامنة تخلص قبل ما تمسح بيانات الجهاز.");
        return;
      }
      if (!confirm("مسح بيانات الإدارة من الجهاز؟\n\nهيتشال كل حاجة محفوظة على الموبايل: الأيام والأهداف والمصروفات والصور. اللي متزامن مع حسابك هيرجع لما تدخل تاني.")) return;
      if (!confirm("متأكد؟ الحذف من الجهاز مش بيترجع.")) return;
      try {
        Object.keys(localStorage).forEach(function(k) {
          if (k === LS || k.indexOf(LS + ".") === 0) localStorage.removeItem(k);
        });
      } catch (e) {
      }
      try {
        D.forgetLock();
      } catch (e) {
      }
      D.location.reload();
    },
    notif: function() {
      if (typeof window.yawmiPush === "function") window.yawmiPush();
      else D.toast("الإشعارات بتتفعّل في تطبيق الأندرويد بس");
    },
    notifstatus: function() {
      if (!(window.YawmiNative && window.YawmiNative.status)) {
        D.toast("الإشعارات بتتفعّل في تطبيق الأندرويد بس");
        return;
      }
      window.YawmiNative.status().then(function(s) {
        alert(s);
      }).catch(function() {
        D.toast("مقدرتش أقرا حالة الإشعارات");
      });
    },
    exportdata: function() {
      var c = window.claude;
      if (!c || !c.use) {
        D.toast("التصدير مش متاح هنا");
        return;
      }
      c.use("downloads").then(function(dl) {
        if (!dl) {
          D.toast("التصدير مش متاح هنا");
          return;
        }
        var bk = { app: "yawmi", exported: (/* @__PURE__ */ new Date()).toISOString(), days: D.days, goals: D.goals, state: D.st, moments: D.moms }, bkBad = 0;
        D.toast("جاري تجهيز النسخة مع الصور…");
        return D.collectPhotos().then(function(r) {
          bk.photos = r.p;
          bkBad = r.bad;
          return dl.save({ filename: "yawmi-backup-" + D.todayKey() + ".json", data: JSON.stringify(bk) });
        }).then(function() {
          D.toast(bkBad ? "اتحفظت النسخة، " + bkBad + " صورة مقدرتش أجيبها كاملة" : "اتحفظت النسخة مع الصور");
        });
      }).catch(function(e) {
        if (e && e.code === "declined") return;
        D.toast("تعذّر التصدير");
      });
    },
    importdata: function() {
      var f = D.gid("impF");
      if (f) f.click();
    }
  };
}

// src/screens/actions-feeds.ts
function feedsActions(D) {
  return {
    feedadd: function() {
      D.feedAddFromUrl(D.val("fUrl"));
    },
    feedpaste: function() {
      D.feedAddFromText(D.val("fTxt"), "ملف مستورد");
    },
    feedrefresh: function(a) {
      D.feedRefresh(a, true);
    },
    feeddel: function(a) {
      var f = D.feedById(a);
      if (!f) return;
      if (!confirm("تحذف «" + (f.name || "التقويم") + "» وكل مواعيده؟")) return;
      D.feedDrop(a);
      D.render();
      D.toast("اتحذف التقويم ومواعيده");
    }
  };
}

// src/screens/actions-exams.ts
function xScroll(D) {
  setTimeout(function() {
    try {
      var f = D.gid("xN");
      if (f && f.scrollIntoView) f.scrollIntoView({ block: "center", behavior: "smooth" });
    } catch (e) {
    }
  }, 80);
}
function examsActions(D) {
  return {
    xaddopen: function() {
      D.ui.xEdit = null;
      D.ui.xAdd = true;
      D.render();
      xScroll(D);
    },
    xaddclose: function() {
      D.ui.xAdd = false;
      D.ui.xEdit = null;
      D.render();
    },
    xeditopen: function(a) {
      D.ui.xEdit = String(a || "");
      D.ui.xAdd = true;
      D.render();
      xScroll(D);
    },
    xsave: function() {
      var n = String(D.val("xN") || "").trim();
      if (!n) {
        var f = D.gid("xN");
        if (f) f.focus();
        D.toast("اكتب اسم المادة");
        return;
      }
      var dk = D.val("xD") || D.todayKey();
      var t1 = String(D.val("xS") || "09:00"), t2 = String(D.val("xE") || "11:00");
      if (!/^\d{1,2}:\d{2}$/.test(t1) || !/^\d{1,2}:\d{2}$/.test(t2)) {
        D.toast("اختار وقت صحيح");
        return;
      }
      var a1 = t1.split(":"), a2 = t2.split(":"), d = D.parse(dk);
      d.setHours(+a1[0], +a1[1], 0, 0);
      var s = d.getTime();
      var de = new Date(d);
      de.setHours(+a2[0], +a2[1], 0, 0);
      var e = de.getTime();
      if (e <= s) e = s + 72e5;
      var id = D.ui.xEdit || D.uid();
      var was = D.exams.list().filter(function(x) {
        return x.id === id;
      })[0];
      var loc = String(D.val("xL") || "").trim();
      var keepUid = was ? was.uid : "", keepUrl = was ? was.url : "";
      if (keepUrl) {
        var g = D.exams.gone();
        if (g.indexOf(id) < 0) g.push(id);
      }
      D.ui.xAdd = false;
      D.ui.xEdit = null;
      D.exams.saveOne({ id, n, s, e, loc, uid: keepUrl ? "" : keepUid, url: "" });
      D.render();
      D.toast("اتحفظ الامتحان");
    },
    xdel: function(a) {
      var id = String(a || D.ui.xEdit || "");
      var x = D.exams.list().filter(function(y) {
        return y.id === id;
      })[0];
      if (!x) return;
      if (!confirm("تحذف «" + x.n + "» من الجدول؟")) return;
      D.exams.del(id);
      D.ui.xAdd = false;
      D.ui.xEdit = null;
      D.render();
      D.toast("اتشال من الجدول");
    },
    ximport: function() {
      D.exams.importUrl(D.val("xUrl"));
    },
    xrefresh: function() {
      D.exams.refresh(true);
    },
    xdrop: function() {
      if (!D.exams.link()) return;
      if (!confirm("تشيل الجدول المستورد من الرابط؟ اللي ضفته بإيدك بيفضل.")) return;
      D.exams.drop();
      D.render();
      D.toast("اتشال الجدول المستورد");
    }
  };
}

// src/screens/actions-wird.ts
function wirdActions(D) {
  return {
    wropen: function() {
      D.ui.wrOpen = true;
      D.ui.wrW = void 0;
      D.ui.wrN = void 0;
      D.render();
    },
    wrcancel: function() {
      D.ui.wrOpen = false;
      D.ui.wrW = D.ui.wrN = void 0;
      D.render();
    },
    adhopen: function(a) {
      D.ui.adhSec = a;
      D.ui.adhOpen = false;
      D.ui.adhEdit = null;
      D.ui.adhFrom = "page";
      D.ui.page = "wird";
      D.render();
      window.scrollTo(0, 0);
      D.swap();
    },
    adhadd: function(a) {
      D.ui.adhSec = a || D.ui.adhSec || "am";
      D.ui.adhFrom = a ? "page" : "card";
      D.ui.adhEdit = null;
      D.ui.adhOpen = true;
      D.render();
      var t = D.gid("adhT");
      if (t) {
        try {
          t.focus();
        } catch (e) {
        }
      }
    },
    adhedit: function(a) {
      D.ui.adhEdit = a;
      D.ui.adhFrom = "page";
      D.ui.adhOpen = true;
      D.render();
      var t = D.gid("adhT");
      if (t) {
        try {
          t.focus();
        } catch (e) {
        }
      }
    },
    adhsave: function() {
      var sec = D.gid("adhS") ? D.val("adhS") : D.ui.adhSec || "am";
      var txt = String(D.val("adhT") || "").trim().slice(0, 2000);
      if (!txt) {
        D.toast("اكتب الذكر الأول");
        return;
      }
      if (!D.goals.adh || typeof D.goals.adh !== "object") D.goals.adh = {};
      if (!D.goals.adh[sec]) D.goals.adh[sec] = [];
      var edit = D.ui.adhEdit;
      if (edit && String(edit).indexOf("def:") === 0) {
        /* تعديل ذكر معتمد: بيتحفظ كنسخة معدّلة فوق الأصل، مش كذكر جديد */
        var did = String(edit).slice(4);
        var srcEl = D.gid("adhSrc");
        var src = srcEl ? String(D.val("adhSrc") || "").trim().slice(0, 400) : "";
        if (!D.goals.adhE || typeof D.goals.adhE !== "object") D.goals.adhE = {};
        D.goals.adhE[did] = { t: txt, s: src, at: Date.now() };
        if (D.goals.adhD) delete D.goals.adhD[did];
        D.ui.adhSec = sec;
        D.ui.adhOpen = false;
        D.ui.adhEdit = null;
        D.commit("goals");
        D.toast("اتعدّل الذكر");
        return;
      }
      var list = D.goals.adh[sec], found = null;
      list.forEach(function(x) {
        if (x.id === edit) found = x;
      });
      if (edit && found) found.t = txt;
      else if (!edit) list.push({ id: D.uid(), t: txt, at: Date.now() });
      D.ui.adhSec = sec;
      D.ui.adhOpen = false;
      D.ui.adhEdit = null;
      D.commit("goals");
      D.toast(edit ? "اتعدّل الذكر" : "اتضاف الذكر");
    },
    adhdel: function(a) {
      var sec = D.ui.adhSec || "am";
      if (!confirm("تحذف الذكر ده؟")) return;
      if (String(a).indexOf("def:") === 0) {
        if (!D.goals.adhD || typeof D.goals.adhD !== "object") D.goals.adhD = {};
        D.goals.adhD[String(a).slice(4)] = 1;
        D.ui.adhEdit = null;
        D.ui.adhOpen = false;
        D.commit("goals");
        D.toast("اتحذف — تقدر ترجّعه بـ«رجّع الأصلي»");
        return;
      }
      var a2 = D.goals.adh && D.goals.adh[sec] ? D.goals.adh[sec] : [];
      D.goals.adh[sec] = a2.filter(function(x) {
        return x.id !== a;
      });
      D.ui.adhEdit = null;
      D.ui.adhOpen = false;
      D.commit("goals");
      D.toast("اتحذف");
    },
    adhrestore: function(a) {
      var id = String(a).indexOf("def:") === 0 ? String(a).slice(4) : String(a);
      if (D.goals.adhE) delete D.goals.adhE[id];
      if (D.goals.adhD) delete D.goals.adhD[id];
      D.ui.adhOpen = false;
      D.ui.adhEdit = null;
      D.commit("goals");
      D.toast("رجّع الأصل");
    },
    adhcancel: function() {
      D.ui.adhOpen = false;
      D.ui.adhEdit = null;
      D.render();
    },
    wrsave: function() {
      var w = D.val("wrW").trim().slice(0, 400), n = D.val("wrN").trim().slice(0, 400);
      if (!w && !n) {
        D.toast("اكتب أي حاجة الأول");
        return;
      }
      D.goals.wr = D.goals.wr || {};
      var ws = D.weekStart(D.todayKey());
      D.goals.wr[ws] = { w, n, t: Date.now() };
      var ks = Object.keys(D.goals.wr).sort();
      while (ks.length > 60) delete D.goals.wr[ks.shift()];
      D.ui.wrOpen = false;
      D.ui.wrW = D.ui.wrN = void 0;
      D.commit("goals");
      D.toast("اتحفظت مراجعة الأسبوع");
    }
  };
}

// src/screens/actions-periods.ts
function periodActions(D) {
  return {
    pageback: function() {
      D.back();
    },
    togglestep: function(a) {
      var p = a.split("|"), all = false;
      (D.goals.g || []).forEach(function(x) {
        if (x.id !== p[0]) return;
        (x.st || []).forEach(function(y) {
          if (y.id === p[1]) y.d = !y.d;
        });
        all = (x.st || []).length > 0 && x.st.every(function(y) {
          return y.d;
        });
      });
      D.commit("goals");
      if (all) D.toast("خلصت كل الخطوات. علّم الهدف إنه اتحقق.");
    },
    carrytog: function() {
      D.ui.carryOpen = !D.ui.carryOpen;
      D.render();
    },
    mstats: function() {
      D.ui.eMode = "month";
      D.ui.eAnchor = D.ui.mY + "-" + D.p2(D.ui.mM + 1) + "-01";
      D.ui.cs = {};
      D.ui.eMom = false;
      D.setTab("review");
    },
    dsub: function(a) {
      D.ui.dsub = a;
      D.ui.page = null;
      D.render();
      D.swapLite();
    },
    mprev: function() {
      D.ui.mM--;
      if (D.ui.mM < 0) {
        D.ui.mM = 11;
        D.ui.mY--;
      }
      D.render();
    },
    mnext: function() {
      D.ui.mM++;
      if (D.ui.mM > 11) {
        D.ui.mM = 0;
        D.ui.mY++;
      }
      D.render();
    },
    mtoday: function() {
      var n = /* @__PURE__ */ new Date();
      D.ui.mY = n.getFullYear();
      D.ui.mM = n.getMonth();
      D.render();
    },
    selday: function(a, el) {
      D.ui.sel[el.getAttribute("data-wk")] = a;
      D.render();
    },
    openday: function(a) {
      if (D.ui.tab === "day" || D.ui.tab === "spend" || D.ui.tab === "moments" || D.ui.tab === "fun") {
        D.ui.dayKey = a;
        D.render();
        D.soft();
      } else {
        D.ui.dayKey = a;
        D.setTab("day");
      }
    },
    emode: function(a) {
      D.ui.eMode = a;
      D.ui.cs = {};
      D.render();
      D.swapLite();
    },
    eprev: function() {
      D.ui.eAnchor = D.shiftAnchor(D.ui.eAnchor, D.ui.eMode, -1);
      D.ui.cs = {};
      D.render();
    },
    enext: function() {
      D.ui.eAnchor = D.shiftAnchor(D.ui.eAnchor, D.ui.eMode, 1);
      D.ui.cs = {};
      D.render();
    },
    enow: function() {
      D.ui.eAnchor = D.todayKey();
      D.ui.cs = {};
      D.render();
    },
    gmode: function(a) {
      D.ui.gMode = a;
      D.render();
      D.swapLite();
    },
    gprev: function() {
      D.ui.gAnchor = D.gShift(D.ui.gAnchor, D.ui.gMode, -1);
      D.render();
    },
    gnext: function() {
      D.ui.gAnchor = D.gShift(D.ui.gAnchor, D.ui.gMode, 1);
      D.render();
    },
    gnow: function() {
      D.ui.gAnchor = D.todayKey();
      D.render();
    }
  };
}

// src/screens/actions-sheet.ts
function sheetActions(D) {
  return {
    edit: function(a) {
      var i = String(a).indexOf(":");
      if (i > 0) D.edOpen(a.slice(0, i), a.slice(i + 1));
    },
    eddel: function() {
      if (!D.edState() || D.edState().kind !== "task") return;
      var dk = D.edState().day, d = D.editDay(dk);
      if (!d) return;
      if (!confirm("تحذف المهمة دي؟")) return;
      var sn = JSON.stringify(d);
      d.tasks = (d.tasks || []).filter(function(x) {
        return x.id !== D.edState().id;
      });
      D.edClose();
      D.commit(dk);
      D.undoDay(dk, sn);
    },
    sjump: function(a) {
      if (!a) return;
      D.ui.dayKey = a;
      D.setTab("day");
    },
    sggoals: function() {
      D.setTab("goals");
    },
    edstop: function() {
    },
    edcancel: function() {
      D.edClose();
    },
    edsave: function() {
      if (!D.edState()) return;
      var dk = D.edState().day, d = D.editDay(dk), k = D.edState().kind, id = D.edState().id;
      function f(a) {
        return (a || []).filter(function(x) {
          return x.id === id;
        })[0];
      }
      if (k === "task" || k === "note" || k === "glow") {
        var it = f(k === "task" ? d.tasks : k === "glow" ? D.goals.g || [] : d.notes), t = D.val("edTx").trim();
        if (!t) {
          D.toast("اكتب النص");
          return;
        }
        if (it) {
          it.t = t;
          if (k === "task" || k === "glow") it.r = D.val("edRm") || null;
          if (k === "glow") {
            var ls = D.val("edLs").trim();
            if (ls !== (it.ls || "")) it.lt = D.todayKey();
            it.ls = ls;
            it.nx = D.val("edNx").trim();
            it.hz = D.val("edHz") || "";
            it.dl = D.val("edDl") || null;
            var old = it.st || [], ln = D.val("edSt").split("\n").map(function(z) {
              return z.trim().slice(0, 80);
            }).filter(Boolean).slice(0, 12);
            it.st = ln.map(function(z) {
              var o = old.filter(function(y) {
                return y.t === z;
              })[0];
              return o ? o : { id: D.uid(), t: z, d: false };
            });
          }
        }
      } else if (k === "spend") {
        var sp = f(d.expenses), v = D.numval("edAmt");
        if (v > 1e5) {
          D.toast("المبلغ كبير أوي، الحد الأقصى 100000 جنيه");
          return;
        }
        if (!(v > 0)) {
          D.toast("اكتب المبلغ");
          return;
        }
        if (sp) {
          sp.c = D.val("edCat") || sp.c;
          sp.a = D.r2(v);
          sp.n = sp.c === "other" ? D.val("edNote").trim() : "";
        }
      } else if (k === "bike") {
        var b = f(d.bike), km = D.numval("edKm"), hh = D.numval("edH") || 0, mn = D.numval("edM") || 0, tot = Math.round(hh * 60 + mn);
        var bad = D.rideCheck(km, tot);
        if (bad) {
          D.toast(bad);
          return;
        }
        if (!(km > 0)) {
          D.toast("اكتب المسافة بالكيلو");
          return;
        }
        if (b) {
          b.km = D.r2(Math.min(km, 1e3));
          if (tot !== (b.m || 0)) {
            b.s = null;
            b.e = null;
          }
          b.m = Math.max(0, Math.min(tot, 1440));
        }
      }
      D.edClose();
      D.commit(k === "glow" ? "goals" : dk);
    },
    emback: function() {
      D.ui.eMom = false;
      D.ui.momBig = null;
      D.render();
      window.scrollTo(0, 0);
      D.swap();
    },
    openpage: function(a) {
      D.ui.page = a;
      D.render();
      window.scrollTo(0, 0);
      D.swap();
    }
  };
}

// src/screens/actions-cmd.ts
function cmdActions(D) {
  return {
    feedopen: function() {
      D.ui.page = "feeds";
      D.render();
      window.scrollTo(0, 0);
      D.swap();
    },
    cmdopen: function() {
      D.cmdOpen();
    },
    cmdclose: function() {
      D.cmdClose();
    },
    cmdclear: function() {
      D.cmdClear();
    },
    cmdstop: function() {
    },
    cmdsend: function() {
      D.cmdSend();
    },
    cmdchip: function(a) {
      var _cp = D.CMDHITS[a];
      if (_cp) {
        delete D.CMDHITS[a];
        D.cmdRunPlan(_cp);
      } else D.cmdSend(a);
    },
    cmdvoice: function() {
      D.cmdVoice();
    },
    cmdundo: function(a) {
      var fn = D.CMDUNDO[a];
      if (!fn) return;
      delete D.CMDUNDO[a];
      var say = "تراجعت.";
      try {
        fn();
      } catch (e) {
      }
      if (fn.say) say = fn.say;
      D.cmdLogAdd({ w: "a", t: say, sys: 1 });
      D.cmdDrawLog();
    },
    cmdnoteonce: function(a) {
      var q = String(a || "").split("|");
      D.cmdLogAdd({ w: "a", t: D.cmdNoteOnce({ kind: "once", h: q[0], prev: q[1] }), sys: 1 });
      D.cmdDrawLog();
    }
  };
}

// src/screens/actions-camp.ts
function campActions(P) {
  return {
    addhab: function() {
      var t = P.val("hbTx").trim();
      if (!t) {
        var e = P.gid("hbTx");
        if (e) e.focus();
        return;
      }
      P.goals.habs = P.goals.habs || [];
      P.goals.habs.push({ id: P.uid(), t });
      P.commit("goals");
      var e2 = P.gid("hbTx");
      if (e2) e2.focus();
    },
    hfset: function(a) {
      P.hfCap();
      var q = a.split(":");
      if (q[0] === "perm") P.ui.hf.perm = q[1] === "1";
      else if (q[0] === "lv") {
        P.ui.hf.lv = q[1] === "1";
        if (P.ui.hf.lv && !(P.ui.hf.lvs || []).length) P.ui.hf.lvs = [{ n: "", d: 7 }, { n: "", d: 14 }];
      } else if (q[0] === "q") P.ui.hf.q = q[1] === "1";
      else if (q[0] === "n") P.ui.hf.n = +q[1];
      P.render();
    },
    hfaddlv: function() {
      P.hfCap();
      P.ui.hf.lvs = P.ui.hf.lvs || [];
      if (P.ui.hf.lvs.length < 6) P.ui.hf.lvs.push({ n: "", d: 14 });
      P.render();
    },
    hfdellv: function(a) {
      P.hfCap();
      P.ui.hf.lvs.splice(+a, 1);
      P.render();
    },
    hfcancel: function() {
      P.ui.hedit = null;
      P.ui.hf = null;
      P.render();
    },
    hfedit: function(a) {
      var x = (P.goals.habs || []).filter(function(h) {
        return h.id === a;
      })[0];
      if (!x) return;
      P.ui.hedit = a;
      P.ui.hf = { q: !!x.q, perm: !!x.perm || !x.n, n: x.n || 30, lv: !!(x.lv && x.lv.length), t: x.t, r: x.r || "", lvs: P.habLv(x).map(function(l) {
        return { n: l.n, d: l.d };
      }) };
      P.render();
      window.scrollTo(0, 0);
    },
    hfsave: function() {
      P.hfCap();
      var f = P.ui.hf, t = (f.t || "").trim();
      if (!t) {
        var e = P.gid("hbTx");
        if (e) e.focus();
        P.toast(f.q ? "اكتب اسم العادة اللي هتبطلها" : "اكتب اسم العادة");
        return;
      }
      var lv = null;
      if (f.lv) {
        lv = (f.lvs || []).filter(function(l) {
          return String(l.n || "").trim();
        }).map(function(l) {
          return { n: String(l.n).trim(), d: Math.max(1, Math.min(3650, +l.d || 14)) };
        }).slice(0, 6);
        if (lv.length < 2) {
          P.toast("اكتب مستويين على الأقل");
          return;
        }
      }
      var n = Math.max(1, Math.min(3650, Math.round(+f.n) || 30));
      P.goals.habs = P.goals.habs || [];
      if (P.ui.hedit) {
        P.goals.habs.forEach(function(x) {
          if (x.id === P.ui.hedit) {
            x.t = t;
            if (f.q) x.q = 1;
            else delete x.q;
            x.perm = !!f.perm;
            if (f.r) x.r = f.r;
            else delete x.r;
            if (f.perm) {
              delete x.n;
            } else {
              x.n = n;
              x.s = x.s || P.todayKey();
            }
            if (lv) x.lv = lv;
            else delete x.lv;
          }
        });
      } else {
        var o = { id: P.uid(), t, perm: !!f.perm, s: P.todayKey() };
        if (f.q) o.q = 1;
        if (f.r) o.r = f.r;
        if (!f.perm) o.n = n;
        if (lv) o.lv = lv;
        P.goals.habs.push(o);
      }
      P.ui.hedit = null;
      P.ui.hf = null;
      P.commit("goals");
      P.toast("اتحفظت");
    },
    delhab: function(a) {
      var sn = JSON.stringify(P.goals.habs || []), sd = {};
      Object.keys(P.days).forEach(function(k) {
        var d = P.days[k];
        if (d && d.hb && d.hb[a] !== void 0) {
          sd[k] = d.hb[a];
          delete d.hb[a];
          d.u = Date.now();
          P.queue(k);
        }
      });
      P.goals.habs = (P.goals.habs || []).filter(function(x) {
        return x.id !== a;
      });
      P.commit("goals");
      P.toast("", function() {
        P.goals.habs = JSON.parse(sn);
        Object.keys(sd).forEach(function(k) {
          if (P.days[k]) {
            P.days[k].hb[a] = sd[k];
            P.days[k].u = Date.now();
            P.queue(k);
          }
        });
        P.commit("goals");
      });
    },
    campstart: function() {
      var dd = Math.round(P.numval("cmD"));
      if (!(dd > 0)) {
        P.toast("اكتب عدد الأيام");
        return;
      }
      P.goals.camp = { n: P.val("cmN").trim(), s: P.todayKey(), d: Math.min(dd, 3650), t: P.val("cmT").trim(), p: 0, r: P.val("cmR") || null, gs: P.dr().gs.concat([P.val("cmGn0")]).map(function(x) {
        return x.trim();
      }).filter(Boolean).slice(0, 30).map(function(x) {
        return { id: P.uid(), t: x, s: P.todayKey() };
      }) };
      P.ui.cmDraft = null;
      P.commit("goals");
    },
    campp: function(a) {
      if (!P.goals.camp) return;
      P.goals.camp.p = Math.max(0, Math.min(100, (+P.goals.camp.p || 0) + +a));
      P.commit("goals");
    },
    campend: function() {
      var c = P.goals.camp;
      if (!c) return;
      var ci = P.campInfo(), len = ci ? Math.min(ci.n, +c.d) : 0, sn = JSON.stringify(c), hl2 = (P.goals.camps || []).length;
      P.goals.camps = (P.goals.camps || []).concat([{ n: c.n, s: c.s, e: P.todayKey(), d: c.d, len, t: c.t, p: P.campProg(c), z: P.campSum(c, len) }]);
      P.goals.camp = null;
      P.commit("goals");
      P.toast("", function() {
        P.goals.camp = JSON.parse(sn);
        P.goals.camps = (P.goals.camps || []).slice(0, hl2);
        P.commit("goals");
      });
    },
    cmgadd: function() {
      var D = P.dr();
      P.cmSave();
      var t = P.val("cmGn0").trim();
      if (t && P.gs.length < 30) P.gs.push(t);
      P.render();
      setTimeout(function() {
        var e = P.gid("cmGn0");
        if (e) e.focus();
      }, 30);
    },
    cmgdel: function(a) {
      P.cmSave();
      P.dr().gs.splice(+a, 1);
      P.render();
    },
    campgadd: function() {
      var el = P.gid("cmGn"), t = (el && el.value || "").trim();
      if (!t || !P.goals.camp) return;
      (P.goals.camp.gs = P.goals.camp.gs || []).push({ id: P.uid(), t, s: P.todayKey() });
      P.commit("goals");
    },
    campgx: function(a) {
      if (!P.goals.camp) return;
      P.goals.camp.gs = (P.goals.camp.gs || []).filter(function(x) {
        return x.id !== a;
      });
      P.commit("goals");
    },
    delcamp: function(a) {
      var i = +a, sn = JSON.stringify(P.goals.camps || []);
      P.goals.camps = (P.goals.camps || []).filter(function(_, j) {
        return j !== i;
      });
      P.commit("goals");
      P.toast("", function() {
        P.goals.camps = JSON.parse(sn);
        P.commit("goals");
      });
    }
  };
}

// src/screens/session.ts
function sessionPage(P) {
  function el() {
    return document.getElementById("ssnT");
  }
  function hand(ms) {
    var d = document.getElementById("ssnHand");
    if (d) d.style.transform = "rotate(" + ssnHand(ms).toFixed(2) + "deg)";
  }
  function tick() {
    var r = P.get();
    var d = el();
    if (!d) return;
    var ms = ssnElapsed(r, P.now());
    var txt = ssnClock(ms);
    if (d.textContent !== txt) d.textContent = txt;
    hand(ms);
  }
  function start() {
    var r = P.get();
    var nm = String((document.getElementById("ssnN") || {}).value || "").trim();
    var now = P.now();
    r.on = true;
    r.start = now;
    r.acc = 0;
    r.segStart = now;
    r.paused = false;
    r.laps = [];
    r.name = nm.slice(0, 80);
    P.set(r);
    P.render();
    P.toast(nm ? "السيشن بدأ — " + nm : "السيشن بدأ");
  }
  function stop() {
    var r = P.get();
    if (!r.on || !r.start) return;
    var now = P.now(), ms = ssnElapsed(r, now);
    var end = r.start + ms;
    var nm = String((document.getElementById("ssnN") || {}).value || "").trim();
    if (!nm) nm = r.name;
    if (!nm) {
      window.__ssnStopped = { start: r.start, end };
      r.on = false;
      r.name = "";
      r.start = 0;
      r.acc = 0;
      r.segStart = 0;
      r.paused = false;
      r.laps = [];
      P.set(r);
      P.render();
      setTimeout(function() {
        var i = document.getElementById("ssnN");
        if (i) i.focus();
      }, 60);
      P.toast("اكتب اسم السيشن الأول عشان يتسجل");
      return;
    }
    var k = P.todayKey();
    var d = P.editDay(k);
    d.tasks = d.tasks || [];
    d.tasks.push(ssnTask(nm, r.start, end, "s" + P.uid()));
    P.commit(k);
    r.on = false;
    r.name = "";
    r.start = 0;
    r.acc = 0;
    r.segStart = 0;
    r.paused = false;
    r.laps = [];
    P.set(r);
    P.render();
    P.toast("اتسجل: " + nm + " · " + ssnDur(ms));
  }
  /* إيقاف مؤقت: الوقت الموقوف مبيتحسبش، والاستكمال بيكمّل من نفس النقطة */
  function pause() {
    var r = P.get();
    if (!r.on || !r.segStart) return;
    r.acc = ssnElapsed(r, P.now());
    r.segStart = 0;
    r.paused = true;
    P.set(r);
    P.render();
    P.toast("اتوقف مؤقتًا · " + ssnClock(r.acc));
  }
  function resume() {
    var r = P.get();
    if (!r.on || r.segStart) return;
    r.segStart = P.now();
    r.paused = false;
    P.set(r);
    P.render();
    P.toast("كمّلنا من نفس النقطة");
  }
  /* دورة: بيسجل وقت الدورة من غير ما يوقف السيشن */
  function lap() {
    var r = P.get();
    if (!r.on || !r.segStart) return;
    var ms = ssnElapsed(r, P.now());
    r.laps = (r.laps || []).concat([ms]);
    P.set(r);
    P.render();
    var prev = r.laps.length > 1 ? r.laps[r.laps.length - 2] : 0;
    P.toast("دورة " + r.laps.length + " · " + ssnClock(ms - prev));
  }
  function saveStopped(name) {
    var nm = String(name || "").trim();
    if (!nm) return false;
    var st = window.__ssnStopped;
    if (!st || !st.start || !st.end) return false;
    var k = P.key(new Date(st.start));
    var d = P.editDay(k);
    d.tasks = d.tasks || [];
    d.tasks.push(ssnTask(nm.slice(0, 80), st.start, st.end, "s" + P.uid()));
    P.commit(k);
    window.__ssnStopped = null;
    P.render();
    P.toast("اتسجل: " + nm + " · " + ssnDur(st.end - st.start));
    return true;
  }
  function setAlarm(hhmm2) {
    var v = String(hhmm2 == null ? "" : hhmm2);
    if (!/^\d{1,2}:\d{2}$/.test(v)) {
      P.toast("اختار وقت التنبيه الأول");
      return;
    }
    var a = v.split(":"), hh = +a[0], mm = +a[1];
    var now = P.now(), t = new Date(now);
    t.setHours(hh, mm, 0, 0);
    var ms = t.getTime();
    if (ms <= now + 3e4) ms += 864e5;
    var r = P.get();
    var nm = String((document.getElementById("ssnN") || {}).value || "").trim() || r.name || "سيشن";
    r.alarmAt = ms;
    r.alarmName = nm.slice(0, 80);
    P.set(r);
    P.alarmPush({ id: "ssn-" + ms, date: P.key(ms), time: ssnTwo(hh) + ":" + ssnTwo(mm), title: "⏱ سيشن: " + r.alarmName, body: "وقت السيشن اللي حددته", ms });
    P.syncRem();
    P.render();
    P.toast("هينبّهك " + P.clock(ms));
  }
  function clearAlarm() {
    var r = P.get();
    r.alarmAt = 0;
    r.alarmName = "";
    P.set(r);
    P.alarmPush(null);
    P.syncRem();
    P.render();
    P.toast("شلت التنبيه");
  }
  function todayRuns() {
    var k = P.todayKey(), d = P.editDay(k);
    var out = (d.tasks || []).filter(function(x) {
      return x && x.a && x.z && x.t;
    });
    return out.sort(function(a, b) {
      return +b.z - +a.z;
    }).slice(0, 8);
  }
  function sessionView() {
    var r = P.get(), now = P.now();
    var ms = ssnElapsed(r, now);
    var stopped = window.__ssnStopped;
    var needName = !r.on && stopped && stopped.start && !r.name;
    var runs = todayRuns();
    var total = runs.reduce(function(n, x) {
      return n + Math.max(0, +x.z - +x.a);
    }, 0);
    var sub = r.on ? r.paused ? "موقوف مؤقتًا · " + ssnClock(ms) : P.esc(r.name || "من غير اسم") : stopped && stopped.start ? "السيشن اتوقف — " + ssnDur(stopped.end - stopped.start) : "اضغط تبدأ";
    var h = '<div class="ssn' + (r.on ? " run" : "") + (r.paused ? " paused" : "") + '">';
    h += '<div class="ssn-aur"><i></i><i></i><i></i></div>';
    h += '<div class="ssn-grain"></div>';
    h += '<div class="ssn-top"><button class="ssn-back" data-act="pageback" aria-label="رجوع">›</button><span class="ssn-eyebrow">سيشن</span>' + (r.on ? r.paused ? '<span class="ssn-live pause"><i></i>موقوف</span>' : '<span class="ssn-live"><i></i>شغّال</span>' : '<span class="ssn-live off">جاهز</span>') + "</div>";
    h += '<div class="ssn-stage"><div class="ssn-halo"></div><div class="ssn-face"><div class="ssn-dial"><svg viewBox="0 0 240 240" aria-hidden="true"><circle class="ssn-plate" cx="120" cy="120" r="98"/>' + ssnTicks() + '<line class="ssn-hand" id="ssnHand" x1="120" y1="120" x2="120" y2="30" style="transform:rotate(' + ssnHand(ms).toFixed(2) + 'deg)"/><circle class="ssn-hub" cx="120" cy="120" r="5.5"/></svg></div><div class="ssn-time num" id="ssnT">' + ssnClock(ms) + '</div></div><div class="ssn-sub">' + sub + "</div></div>";
    h += '<div class="ssn-field' + (needName ? " need" : "") + '"><input id="ssnN" type="text" value="' + P.esc(r.name || "") + '" placeholder="اسم السيشن" autocomplete="off" maxlength="80"' + (needName ? " autofocus" : "") + ">" + (needName ? '<button class="ssn-mini" data-act="ssnsavename">احفظ</button>' : "") + "</div>";
    h += '<div class="ssn-ctrls">' + (r.on ? '<button class="ssn-go stop" data-act="ssnstop" aria-label="وقّف السيشن"><span class="ssn-sq"></span></button>' + (r.paused ? '<button class="ssn-round" data-act="ssnresume" aria-label="استكمل"><span class="ssn-tri"></span></button>' : '<button class="ssn-round" data-act="ssnpause" aria-label="إيقاف مؤقت"><span class="ssn-ib"><i></i><i></i></span></button>') + '<button class="ssn-round lap" data-act="ssnlap" aria-label="دورة جديدة">دورة</button>' : '<button class="ssn-go" data-act="ssnstart" aria-label="ابدأ السيشن"><span class="ssn-play"></span></button>') + "</div>";
    h += ssnLaps(r);
    h += '<div class="ssn-alarm"><span class="ssn-aicon" aria-hidden="true">⏰</span><input id="ssnA" type="time" aria-label="وقت التنبيه" value="' + (r.alarmAt ? ssnTwo(new Date(r.alarmAt).getHours()) + ":" + ssnTwo(new Date(r.alarmAt).getMinutes()) : "") + '"><button class="ssn-mini" data-act="ssnsetalarm">نبّهني</button>' + (r.alarmAt ? '<button class="ssn-mini ghost" data-act="ssnclearalarm">' + P.esc(P.clock(r.alarmAt)) + " ✕</button>" : "") + "</div>";
    h += '<div class="ssn-today"><div class="ssn-th"><b>سيشنات النهاردة</b><span class="num">' + (runs.length ? runs.length + " · " + ssnDur(total) : "لسه مفيش") + "</span></div>" + (runs.length ? '<ul class="ssn-list">' + runs.map(function(x) {
      var len = Math.max(0, +x.z - +x.a);
      return '<li><span class="ssn-dot"></span><span class="ssn-n">' + P.esc(x.t) + '</span><span class="ssn-l">' + ssnDur(len) + "</span></li>";
    }).join("") + "</ul>" : '<div class="ssn-empty">أول سيشن النهاردة هيظهر هنا وفي تاب المهام.</div>') + "</div>";
    h += "</div>";
    return h;
  }
  function ssnLaps(r) {
    if (!r.laps || !r.laps.length) return "";
    var prev = 0;
    var rows = r.laps.map(function(ms, i) {
      var len = Math.max(0, ms - prev);
      prev = ms;
      return '<li><span class="ssn-dot"></span><span class="ssn-n">دورة ' + (i + 1) + '</span><span class="ssn-l">' + ssnClock(len) + "</span></li>";
    }).join("");
    var dots = r.laps.map(function() {
      return "<i></i>";
    }).join("");
    return '<div class="ssn-laps"><div class="ssn-lh"><b>الدورات</b><span class="num">' + r.laps.length + '</span></div><div class="ssn-lapdots">' + dots + '</div><ul class="ssn-list">' + rows + "</ul></div>";
  }
  return { tick, start, stop, pause, resume, lap, saveStopped, setAlarm, clearAlarm, sessionView };
}

// <stdin>
(function() {
  "use strict";
  var _a;
  var days = store.days, goals = store.goals, st = store.st, moms = store.moms;
  function gid(id) {
    return document.getElementById(id);
  }
  function tgt(e) {
    return e && e.target;
  }
  var LS3 = "yawmi.v1";
  var APP_VER = { name: "1.0.28" };
  var MONTHS2 = MONTHS, WD2 = WD, WDS2 = WDS;
  function p22(n) {
    return p2(n);
  }
  function key2(d) {
    return key(d);
  }
  function parse2(k) {
    return parse(k);
  }
  function addDays2(k, n) {
    return addDays(k, n);
  }
  function wIdx2(k) {
    return wIdx(k);
  }
  function weekStart2(k) {
    return weekStart(k);
  }
  function daysIn2(y, m) {
    return daysIn(y, m);
  }
  function dayNum2(k) {
    return dayNum(k);
  }
  function monthOf2(k) {
    return monthOf(k);
  }
  function todayKey2() {
    return todayKey();
  }
  function longDate2(k) {
    return longDate(k);
  }
  function rangeLabel2(a, b) {
    return rangeLabel(a, b);
  }
  function monthWeeks2(y, m) {
    return monthWeeks(y, m);
  }
  var gone = {};
  var ui = {
    tab: "day",
    dayKey: todayKey2(),
    mY: (/* @__PURE__ */ new Date()).getFullYear(),
    mM: (/* @__PURE__ */ new Date()).getMonth(),
    sel: {},
    cY: (/* @__PURE__ */ new Date()).getFullYear(),
    cM: (/* @__PURE__ */ new Date()).getMonth(),
    cSel: todayKey2(),
    cs: {},
    eMode: "week",
    eAnchor: todayKey2(),
    gMode: "week",
    gAnchor: todayKey2(),
    dsub: "pray",
    xAdd: false,
    xEdit: null
  };
  var col = null, synced = false, dirty = {}, ver = {}, timers = {}, chain = {}, loadTimer = null;
  function uid() {
    return Math.random().toString(36).slice(2, 9);
  }
  function digits(t) {
    return String(t).replace(/[\u0660-\u0669]/g, function(c) {
      return "" + (c.charCodeAt(0) - 1632);
    }).replace(/[\u06F0-\u06F9]/g, function(c) {
      return "" + (c.charCodeAt(0) - 1776);
    }).replace(/[\u066B\u060C]/g, ".");
  }
  function numval(id) {
    var el = gid(id);
    return el ? parseFloat(digits(el.value)) : NaN;
  }
  function r2(x) {
    return Math.round(x * 100) / 100;
  }
  function clock(ms) {
    var d = new Date(ms), h = d.getHours();
    return (h % 12 || 12) + ":" + p22(d.getMinutes()) + " " + (h >= 12 ? "م" : "ص");
  }
  function dur(ms) {
    var t = Math.max(0, Math.round(ms / 6e4)), h = Math.floor(t / 60), m = t % 60;
    return h ? h + " س" + (m ? " و" + m + " د" : "") : m + " د";
  }
  var toastT = null;
  function hap(n) {
    try {
      navigator.vibrate && navigator.vibrate(n);
    } catch (e) {
    }
  }
  function undoDay(k, sn) {
    toast("اتحذف", function() {
      days[k] = norm2(JSON.parse(sn));
      commit(k);
    });
  }
  function toast(msg, undo) {
    var el = gid("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = undo ? "" : msg;
    el.style.pointerEvents = "";
    if (undo) {
      var ub = document.createElement("button");
      ub.type = "button";
      ub.className = "tund";
      ub.textContent = "تراجع";
      el.style.pointerEvents = "auto";
      ub.onclick = function() {
        clearTimeout(toastT);
        el.className = "";
        el.style.pointerEvents = "";
        try {
          undo();
        } catch (e) {
        }
      };
      el.appendChild(ub);
    }
    el.className = "show";
    hap(undo ? [14, 40, 14] : 12);
    clearTimeout(toastT);
    toastT = setTimeout(function() {
      el.className = "";
      el.style.pointerEvents = "";
    }, undo ? 2e3 : 2200);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function(c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var norm2 = norm, getDay2 = getDay, editDay2 = editDay;
  function saveLocal2() {
    saveLocal(lsFull);
  }
  function loadLocal2() {
    loadLocal(normMom2);
  }
  function lsFull() {
    if (saveLocal2.w) return;
    saveLocal2.w = 1;
    setTimeout(function() {
      saveLocal2.w = 0;
    }, 6e4);
    setTimeout(function() {
      toast("مساحة الجهاز امتلأت");
    }, 0);
  }
  var conn = { s: "wait", t: "جاري الاتصال", at: 0, lastUp: 0 };
  function agoTxt(ts) {
    if (!ts) return "لسه";
    var d = Math.round((Date.now() - ts) / 1e3);
    if (d < 10) return "دلوقتي";
    if (d < 60) return "من " + d + " ثانية";
    var m = Math.round(d / 60);
    if (m < 60) return "من " + m + " دقيقة";
    var hh = Math.round(m / 60);
    if (hh < 24) return "من " + hh + " ساعة";
    return "من " + Math.round(hh / 24) + " يوم";
  }
  function setStatus(s, t) {
    conn.s = s;
    conn.t = t;
    conn.at = Date.now();
    var el = gid("sync");
    if (el) {
      el.setAttribute("data-s", s);
      el.setAttribute("aria-label", t);
      el.setAttribute("title", t);
      var sp = el.querySelector("span");
      if (sp) sp.textContent = t;
    }
    paintConn();
  }
  function crow(lab, ok, txt) {
    return '<div class="cnr"><span>' + lab + '</span><b class="' + (ok === 1 ? "cnok" : ok === 0 ? "cnbad" : "cnwait") + '">' + esc(txt) + "</b></div>";
  }
  function connBody() {
    var C = window.__yawmiConn || {}, n = pending();
    var db = C.db === "ok" ? 1 : C.db === "err" ? 0 : -1;
    var au = C.auth === "ok" ? 1 : C.auth === "none" || C.auth === "err" ? 0 : -1;
    var up = conn.s === "ok" ? 1 : conn.s === "err" ? 0 : -1;
    var h = "";
    h += crow("قاعدة البيانات", db, db === 1 ? "متصل" : db === 0 ? "غير متصل" : "جاري الاتصال");
    h += crow("الحساب", au, au === 1 ? "مسجّل دخول" : au === 0 ? "مش مسجّل دخول" : "جاري التحقق");
    h += crow("المزامنة", up, conn.s === "ok" ? "كل حاجة متزامنة" : conn.s === "err" ? "فيه مشكلة" : "جاري المزامنة");
    h += crow("الرفع", up, n ? "مستني يرفع: " + n + " تعديل" : conn.lastUp ? "آخر رفع ناجح " + agoTxt(conn.lastUp) : "مفيش حاجة في الانتظار");
    if (C.err || conn.s === "err") h += '<div class="cnerr"><b>تفاصيل الخطأ</b><div>' + esc(C.err || conn.t) + "</div></div>";
    h += '<div class="cnfoot">آخر تحديث ' + agoTxt(conn.at || Date.now()) + "</div>";
    return h;
  }
  function paintConn() {
    var b = gid("cnBody");
    if (b) b.innerHTML = connBody();
  }
  setInterval(paintConn, 5e3);
  document.addEventListener("yawmi-conn", function() {
    if (!col) return;
    var C = window.__yawmiConn || {};
    if (C.db === "err") setStatus("err", C.err || "فشل الاتصال بالقاعدة");
    else if (C.db === "ok" && conn.s === "err") showStatus();
    else paintConn();
  });
  var QK = LS3 + ".q", retry = { n: 0 };
  function loadOutbox() {
    try {
      var q = JSON.parse(localStorage.getItem(QK) || "{}");
      dirty = q.dirty || {};
      gone = q.gone || {};
      Object.keys(dirty).forEach(function(k) {
        ver[k] = 1;
      });
    } catch (e) {
    }
  }
  function saveOutbox() {
    try {
      localStorage.setItem(QK, JSON.stringify({ dirty, gone }));
    } catch (e) {
    }
  }
  function pending() {
    return Object.keys(dirty).length;
  }
  var lastOk = 0;
  function showStatus() {
    if (!col) return;
    var C0 = window.__yawmiConn || {};
    if (C0.db === "err") {
      setStatus("err", C0.err || "فشل الاتصال بالقاعدة");
      return;
    }
    var n = pending();
    if (n && !navigator.onLine && Date.now() - lastOk > 15e3) setStatus("err", "أوفلاين، " + n + " في الانتظار");
    else if (n) setStatus("wait", "جاري الرفع (" + n + ")");
    else setStatus("ok", "متزامن");
  }
  var remT = null;
  function hhmm2(h) {
    return hhmm(h, fxm);
  }
  function remPad2(t) {
    return remPad(t);
  }
  function remMins2(t) {
    return remMins(t);
  }
  function remPassed2(t) {
    return remPassed(t);
  }
  var HLSYNC = hlockSync({
    localStorage,
    rec: function() {
      return HABLOCK.rec();
    },
    adopt: function(r) {
      HABLOCK.adopt(r);
    },
    render: function() {
      try {
        render();
      } catch (e) {
      }
    }
  });
  HABLOCK.onChange(function() {
    HLSYNC.push();
  });
  window.addEventListener("online", function() {
    HLSYNC.push();
  });
  var SYNCX = sync({
    get WRD() {
      return WRD2;
    },
    addDays: addDays2,
    buildReminders,
    get chain() {
      return chain;
    },
    set chain(v) {
      chain = v;
    },
    get col() {
      return col;
    },
    set col(v) {
      col = v;
    },
    conn,
    get days() {
      return days;
    },
    set days(v) {
      days = v;
    },
    get dirty() {
      return dirty;
    },
    set dirty(v) {
      dirty = v;
    },
    fetch,
    firebase,
    getDay: getDay2,
    glowC,
    get goals() {
      return goals;
    },
    set goals(v) {
      goals = v;
    },
    get gone() {
      return gone;
    },
    set gone(v) {
      gone = v;
    },
    habEnd,
    hlock: HLSYNC,
    key: key2,
    get lastOk() {
      return lastOk;
    },
    set lastOk(v) {
      lastOk = v;
    },
    get loadTimer() {
      return loadTimer;
    },
    set loadTimer(v) {
      loadTimer = v;
    },
    localStorage,
    migrateImgs,
    get moms() {
      return moms;
    },
    set moms(v) {
      moms = v;
    },
    norm: norm2,
    normMom: normMom2,
    parse: parse2,
    pending,
    remMins: remMins2,
    remPad: remPad2,
    get remT() {
      return remT;
    },
    set remT(v) {
      remT = v;
    },
    render,
    get retry() {
      return retry;
    },
    set retry(v) {
      retry = v;
    },
    saveLocal: saveLocal2,
    saveOutbox,
    setStatus,
    showStatus,
    get snapShown() {
      return snapShown;
    },
    set snapShown(v) {
      snapShown = v;
    },
    get st() {
      return st;
    },
    set st(v) {
      st = v;
    },
    get synced() {
      return synced;
    },
    set synced(v) {
      synced = v;
    },
    get timers() {
      return timers;
    },
    set timers(v) {
      timers = v;
    },
    get ver() {
      return ver;
    },
    set ver(v) {
      ver = v;
    },
    window
  });
  function remItems(...a) {
    return SYNCX.remItems(...a);
  }
  function syncRem(...a) {
    return SYNCX.syncRem(...a);
  }
  function commit(...a) {
    return SYNCX.commit(...a);
  }
  function queue(...a) {
    return SYNCX.queue(...a);
  }
  function remoteOf(...a) {
    return SYNCX.remoteOf(...a);
  }
  function flush(...a) {
    return SYNCX.flush(...a);
  }
  function backoff(...a) {
    return SYNCX.backoff(...a);
  }
  function flushAll(...a) {
    return SYNCX.flushAll(...a);
  }
  function applySnapshot(...a) {
    return SYNCX.applySnapshot(...a);
  }
  function applySnapshot2(...a) {
    return SYNCX.applySnapshot2(...a);
  }
  function initStore(...a) {
    return SYNCX.initStore(...a);
  }
  setTimeout(syncRem, 6e3);
  window.addEventListener("online", flushAll);
  window.addEventListener("offline", showStatus);
  document.addEventListener("visibilitychange", function() {
    if (!document.hidden) flushAll();
  });
  var snapShown = false;
  var MET_DEPS = {
    todayKey: todayKey2,
    weekStart: weekStart2,
    addDays: addDays2,
    parse: parse2,
    MONTHS: MONTHS2,
    p2: p22,
    r2,
    rideW,
    prayN: function(d) {
      return prayN(d);
    },
    wdN: function(d) {
      return wdN(d);
    },
    habsActive: function(k) {
      return habsActive(k);
    },
    dsc: function(k) {
      return dsc(k);
    },
    daysIn: daysIn2,
    elapsedN: function(d) {
      return elapsedN(d);
    },
    get goals() {
      return goals;
    },
    get days() {
      return days;
    }
  };
  function pick(map, k) {
    return mPick(MET_DEPS, map, k);
  }
  function gw(k) {
    return mGw(MET_DEPS, k);
  }
  function pKey(mode, a) {
    return mPKey(MET_DEPS, mode, a);
  }
  function nextKey(mode, pk) {
    return mNextKey(MET_DEPS, mode, pk);
  }
  function periodKeys(mode, a) {
    return mPeriodKeys(MET_DEPS, mode, a);
  }
  function gRes(mode, pk) {
    return mGRes(MET_DEPS, mode, pk);
  }
  function hrs(min) {
    return mHrs(MET_DEPS, min);
  }
  function num(n) {
    return mNum(MET_DEPS, n);
  }
  function dayM(k) {
    return mDayM(MET_DEPS, k);
  }
  function prayProg(A, keys, g) {
    return mPrayProg(MET_DEPS, A, keys, g);
  }
  function glowC(x) {
    return mGlowC(MET_DEPS, x);
  }
  function glowIn(keys) {
    return mGlowIn(MET_DEPS, keys);
  }
  function shortD(k) {
    return mShortD(MET_DEPS, k);
  }
  function lvl(s) {
    return mLvl(MET_DEPS, s);
  }
  function bikeStats(d) {
    return mBikeStats(MET_DEPS, d);
  }
  function hm(t) {
    return mHm(MET_DEPS, t);
  }
  function speed(km, mn) {
    return mSpeed(MET_DEPS, km, mn);
  }
  function setGoal(f, v) {
    var mode = ui.gMode, pk = pKey(mode, ui.gAnchor), bag = mode === "week" ? "w" : mode === "month" ? "m" : "y";
    goals[bag] = goals[bag] || {};
    var nx = nextKey(mode, pk);
    if (nx <= pKey(mode, todayKey2()) && !goals[bag][nx]) goals[bag][nx] = Object.assign({}, gRes(mode, nx).v);
    var r = goals[bag][pk] || Object.assign({}, gRes(mode, pk).v);
    r[f] = v;
    goals[bag][pk] = r;
    goals.u = Date.now();
    saveLocal2();
  }
  var TRIP = { on: false, dist: 0, last: null, pts: 0, acc: null, fixAt: 0, err: "", src: "", web: null, warn: "", hint: "", diag: null, endWhy: "", path: [], npath: "" };
  var TRIP_KEY = "yawmi.trip";
  var TRIP_DEPS = {
    TRIP,
    TRIP_KEY,
    st: function() {
      return st;
    },
    ui: function() {
      return ui;
    },
    gid,
    toast,
    render,
    dur,
    clock,
    num,
    esc,
    key: key2,
    rideCheck: function(km, mins) {
      return rideCheck(km, mins);
    },
    editDay: function(k) {
      return editDay(k);
    },
    commit,
    uid,
    r2,
    p2: p22
  };
  function tripNative() {
    return tNative(TRIP_DEPS);
  }
  function tripStatus(cb) {
    return tStatus(TRIP_DEPS, cb);
  }
  function tripZeroWhy() {
    return tZeroWhy(TRIP_DEPS);
  }
  function tripEnd(cb) {
    return tEnd(TRIP_DEPS, cb);
  }
  function tripSave() {
    return tSave(TRIP_DEPS);
  }
  function tripLoad() {
    return tLoad(TRIP_DEPS);
  }
  function tripStop() {
    return tStop(TRIP_DEPS);
  }
  function tripPull() {
    return tPull(TRIP_DEPS);
  }
  function tripWatch(fresh) {
    return tWatch(TRIP_DEPS, fresh);
  }
  function tripLive() {
    return tLive(TRIP_DEPS);
  }
  function rideBox() {
    return tRideBox(TRIP_DEPS);
  }
  function finishRide(km) {
    return tFinishRide(TRIP_DEPS, km);
  }
  function funCard(k, d) {
    var B = bikeStats(d), tot = 0;
    Object.keys(days).forEach(function(x) {
      tot += bikeStats(days[x]).km;
    });
    tot = r2(tot);
    var h = '<div class="card fun"><h2>الرحلات <small class="num">إجمالي كل رحلاتك ' + num(tot) + ' كم</small></h2><div style="font-size:15px;font-weight:600;margin-bottom:10px">🚲 الرحلات</div>' + rideBox() + '<div class="odo num"><div><b>' + num(B.km) + "</b><span>المسافة (كم)</span></div><div><b>" + (B.m ? hrs(B.m) : "0 س") + "</b><span>الوقت</span></div><div><b>" + speed(B.km, B.m) + '</b><span>متوسط السرعة (كم/س)</span></div></div><div class="row" style="align-items:flex-end"><div style="flex:1 1 100px"><label class="field-label" for="bkKm">المسافة (كم)</label><input type="text" id="bkKm" inputmode="decimal" placeholder="12.5" data-enter="addbike" autocomplete="off"></div><div style="flex:1 1 70px"><label class="field-label" for="bkH">ساعات</label><input type="text" id="bkH" inputmode="decimal" placeholder="1" data-enter="addbike" autocomplete="off"></div><div style="flex:1 1 70px"><label class="field-label" for="bkM">دقايق</label><input type="text" id="bkM" inputmode="numeric" placeholder="30" data-enter="addbike" autocomplete="off"></div></div><div class="row tm" style="margin-top:10px"><div style="flex:0 1 112px"><label class="field-label" for="bkS">بدأت الساعة كام</label><input type="time" id="bkS"></div><div style="flex:0 1 112px"><label class="field-label" for="bkE">خلصت الساعة كام</label><input type="time" id="bkE"></div></div><div class="row" style="margin:10px 0 12px">' + [5, 10, 20, 30].map(function(n) {
      return '<button class="chip num" data-act="bkkm" data-arg="' + n + '">' + n + " كم</button>";
    }).join("") + [[30, "30 د"], [60, "1 س"], [120, "2 س"]].map(function(t) {
      return '<button class="chip num" data-act="bkmin" data-arg="' + t[0] + '">' + t[1] + "</button>";
    }).join("") + '<button class="btn primary" style="margin-inline-start:auto" data-act="addbike">سجّل الرحلة</button></div>';
    if (d.bike.length) {
      h += '<div class="rides"><div class="rides-h"><b>📒 سجل الرحلات</b><span class="num">' + d.bike.length + ' رحلة</span></div><ul class="rides-l">' + d.bike.map(function(b) {
        return "<li" + (b.p ? ' data-act="bikemap" data-arg="' + b.id + '"' : "") + '><span class="tx num"><b class="rk">🚲 ' + num(+b.km || 0) + " كم</b><small>" + (b.s && b.e ? "من " + hm(b.s) + " إلى " + hm(b.e) + (b.m ? " · " : "") : "") + (b.m ? hrs(b.m) + " · " + speed(+b.km || 0, b.m) + " كم/س" : "من غير وقت") + (b.p ? ' · <span class="muted">خريطة</span>' : "") + '</small></span><button class="x ed" data-act="edit" data-arg="bike:' + b.id + '" aria-label="تعديل">✎</button><button class="x" data-act="delbike" data-arg="' + b.id + '" aria-label="احذف">×</button></li>';
      }).join("") + "</ul></div>";
    } else h += '<div class="rides"><div class="rides-h"><b>📒 سجل الرحلات</b></div><div class="empty">مفيش رحلات اليوم ده.</div></div>';
    return h + "</div>";
  }
  var CH = {};
  var PWT = { day: { per: "اليوم", prev: "امبارح", now: "النهارده" }, week: { per: "الأسبوع", prev: "الأسبوع اللي فات", now: "الأسبوع ده" }, month: { per: "الشهر", prev: "الشهر اللي فات", now: "الشهر ده" }, year: { per: "السنة", prev: "السنة اللي فاتت", now: "السنة دي" } };
  var PARTIAL = false;
  function PW(m) {
    var w = PWT[m] || PWT.week;
    return PARTIAL && m !== "day" ? { per: w.per, prev: "نفس الفترة من " + w.prev, now: w.now } : w;
  }
  function firstDay() {
    var f = null;
    Object.keys(days).forEach(function(k) {
      var d = days[k];
      if (d && (d.tasks.length || prayN(d) || d.expenses.length || d.bike.length) && (f === null || k < f)) f = k;
    });
    return f;
  }
  function elapsedN(keys) {
    var tk = todayKey2(), f = firstDay();
    return keys.filter(function(k) {
      return k <= tk && (f === null || k >= f) || days[k] && prayN(days[k]) > 0;
    }).length;
  }
  function hasP(P) {
    return P.tracked > 0 || P.spend > 0 || P.bikeKm > 0 || P.pray > 0;
  }
  function rideW(n) {
    return n === 1 ? "رحلة" : n === 2 ? "رحلتين" : n >= 3 && n <= 10 ? "رحلات" : "رحلة";
  }
  function niceMax(v, minv) {
    var t = (v || 0) * 1.12;
    if (t <= minv) return minv;
    var p = Math.pow(10, Math.floor(Math.log(t) / Math.LN10)), u = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < u.length; i++) if (u[i] * p >= t) return u[i] * p;
    return 10 * p;
  }
  function rr(l, v, cls) {
    return '<div class="rr' + (cls ? " " + cls : "") + '"><span>' + l + '</span><b class="num">' + v + "</b></div>";
  }
  function chartGroups(mode, anchor) {
    var gs = [], tk = todayKey2();
    if (mode === "year") {
      var y = +anchor.slice(0, 4);
      for (var m = 0; m < 12; m++) {
        (function(m2) {
          var ks = [], n = daysIn2(y, m2);
          for (var d = 1; d <= n; d++) ks.push(y + "-" + p22(m2 + 1) + "-" + p22(d));
          gs.push({ label: m2 + 1, title: MONTHS2[m2] + " " + y, keys: ks, k: null, today: tk.slice(0, 7) === y + "-" + p22(m2 + 1) });
        })(m);
      }
    } else {
      var ks2 = mode === "day" ? evalKeys(weekStart2(anchor), "week") : evalKeys(anchor, mode);
      ks2.forEach(function(k) {
        gs.push({ label: dayNum2(k), title: longDate2(k), keys: [k], k, today: k === tk });
      });
    }
    return gs;
  }
  function defSel(gs, items, mode, anchor) {
    if (mode === "day") {
      for (var i = 0; i < gs.length; i++) if (gs[i].k === anchor) return i;
    }
    for (var j = 0; j < gs.length; j++) if (gs[j].today) return j;
    for (var q = items.length - 1; q >= 0; q--) if (items[q].v > 0) return q;
    return items.length - 1;
  }
  function proChart(id, items, o) {
    var Wv = chartW(), H = o.h || 190, pt = 14, pb = 32, pr = 36, pl = 4, ih = H - pt - pb, n = items.length, slot = Math.max((Wv - pr - pl) / n, 34), W = pl + pr + slot * n, bw = Math.max(4, Math.min(34, slot * 0.58));
    var sel = ui.cs[id] != null && ui.cs[id] < n ? ui.cs[id] : o.sel != null ? o.sel : n - 1;
    ui.cs[id] = sel;
    CH[id] = { items, W, pr, slot };
    var col2 = "var(" + o.color + ")", step = 1;
    var s = '<div class="pcw" data-ch="' + id + '" style="--c:' + col2 + '"><div class="pcs" data-sc="' + id + '"><svg style="--lf:' + Math.max(9, Math.min(15, Math.floor(slot * 0.8))) + "px;width:" + (o.fit ? "100%" : W + "px") + ";max-width:" + (o.fit ? "100%" : "none") + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + esc(o.aria) + '"><defs><linearGradient id="gr-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:' + col2 + '"/><stop offset="1" style="stop-color:' + col2 + ';stop-opacity:.55"/></linearGradient></defs>' + frame2(W, H, pt, pb, pr, pl, o.max, o.ticks, o.fmt);
    s += '<rect class="selband" x="0" y="' + (pt - 4) + '" width="' + slot + '" height="' + (ih + 4) + '" rx="9" style="transform:translateX(' + (W - pr - slot * (sel + 1)) + 'px)"/>';
    items.forEach(function(it, i) {
      var cx = W - pr - slot * (i + 0.5), x = cx - bw / 2;
      if (it.v != null && it.v > 0) {
        var bh = Math.max(3, Math.min(it.v, o.max) / o.max * ih);
        s += '<path class="bar' + (i === sel ? " on" : "") + '" data-i="' + i + '" d="' + topRound2(x, pt + ih - bh, bw, bh, Math.min(6, bw / 2)) + '" fill="url(#gr-' + id + ')"/>';
      } else s += '<rect class="bar zero' + (i === sel ? " on" : "") + '" data-i="' + i + '" x="' + x + '" y="' + (pt + ih - 2) + '" width="' + bw + '" height="2" rx="1" fill="' + col2 + '"/>';
    });
    if (o.goal != null) {
      var gy = pt + ih - o.goal / o.max * ih;
      s += '<line class="goal" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + gy + '" y2="' + gy + '"/>';
    }
    items.forEach(function(it, i) {
      var cx = W - pr - slot * (i + 0.5);
      s += '<text class="ax xl' + (i % step !== 0 ? " hid" : "") + (i === sel ? " on" : "") + '" data-i="' + i + '" x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle">' + it.label + "</text>";
    });
    items.forEach(function(it, i) {
      s += '<rect class="hit" data-pick="' + i + '" x="' + (W - pr - slot * (i + 1)) + '" y="' + pt + '" width="' + slot + '" height="' + (ih + pb) + '"/>';
    });
    s += '</svg></div><input type="range" class="pc-sl" data-sl="' + id + '" min="0" max="1000" step="1" value="0" aria-label="تحريك الأيام">' + (o.legend ? '<div class="legend" style="margin:10px 0 0">' + o.legend + "</div>" : "");
    var it0 = items[sel];
    s += '<div class="rd"><div class="rd-head"><div class="rd-date">' + it0.title + '</div><div class="rd-val"><b class="num" data-n="' + (it0.n == null ? "" : it0.n) + '">' + it0.big + "</b><span>" + it0.unit + '</span></div></div><div class="rd-det">' + it0.det + "</div></div></div>";
    return s;
  }
  function fmtN(v, dec) {
    return dec ? String(Math.round(v * 10) / 10).replace(/\.0$/, "") : String(Math.round(v));
  }
  function tweenNum(el, from, it) {
    if (el._raf) cancelAnimationFrame(el._raf);
    el.setAttribute("data-n", it.n == null ? "" : it.n);
    if (it.n == null || isNaN(from)) {
      el.textContent = it.big;
      return;
    }
    if (window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches) {
      el.textContent = it.big;
      return;
    }
    var to = it.n, t0 = null, dur2 = 380;
    function f(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur2), e = 1 - Math.pow(1 - p, 3);
      el.textContent = p >= 1 ? it.big : fmtN(from + (to - from) * e, it.dec);
      if (p < 1) el._raf = requestAnimationFrame(f);
    }
    el._raf = requestAnimationFrame(f);
  }
  function pickBar(w, i) {
    var id = w.getAttribute("data-ch"), c = CH[id];
    if (!c || !c.items[i] || ui.cs[id] === i) return;
    ui.cs[id] = i;
    var it = c.items[i];
    var band = w.querySelector(".selband");
    if (band) band.style.transform = "translateX(" + (c.W - c.pr - c.slot * (i + 1)) + "px)";
    Array.prototype.forEach.call(w.querySelectorAll("[data-i]"), function(el) {
      el.classList.toggle("on", +el.getAttribute("data-i") === i);
    });
    var rd = w.querySelector(".rd");
    if (!rd) return;
    var h0 = rd.offsetHeight, dt = rd.querySelector(".rd-date"), vb = rd.querySelector(".rd-val b"), vu = rd.querySelector(".rd-val span"), dd = rd.querySelector(".rd-det");
    var from = parseFloat(vb.getAttribute("data-n"));
    dt.textContent = it.title;
    vu.textContent = it.unit;
    dd.innerHTML = it.det;
    tweenNum(vb, from, it);
    var h1 = rd.offsetHeight;
    if (rd.animate) {
      rd.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)" });
      dd.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "ease-out" });
      dt.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
    }
  }
  function scoreItems(gs) {
    return gs.map(function(g) {
      var a = agg(g.keys), single = g.keys.length === 1, v = a.avg, det;
      if (a.tracked) det = rr("الصلاة", single ? a.pray + " من 5" : a.pray + " صلاة") + rr("المهام", a.total ? a.done + " من " + a.total : "مفيش مهام") + (single ? "" : rr("أيام مسجلة", a.tracked + " من " + g.keys.length));
      else det = '<div class="rd-empty">مفيش تسجيل في ' + (single ? "اليوم ده" : "الفترة دي") + ".</div>";
      return { label: g.label, v, n: v == null ? null : Math.round(v), dec: false, big: v == null ? "—" : String(Math.round(v)), unit: v == null ? "" : "%", title: g.title, det };
    });
  }
  function prayItems(gs) {
    return gs.map(function(g) {
      var a = agg(g.keys), single = g.keys.length === 1, len = single ? 1 : Math.max(1, elapsedN(g.keys)), av = single ? a.pray : r2(a.pray / len), det;
      if (single) {
        var d = days[g.k];
        det = PR2.map(function(x) {
          var ok = d && d.pray && d.pray[x[0]];
          return rr(x[1], ok ? "✓ اتصلّت" : "○ لسه", ok ? "ok" : "no");
        }).join("");
      } else {
        var cnt = {};
        PR2.forEach(function(x) {
          cnt[x[0]] = 0;
        });
        g.keys.forEach(function(k) {
          var d2 = days[k];
          if (d2 && d2.pray) PR2.forEach(function(x) {
            if (d2.pray[x[0]]) cnt[x[0]]++;
          });
        });
        det = rr("إجمالي الصلوات", a.pray + " صلاة") + PR2.map(function(x) {
          return rr(x[1], cnt[x[0]] + " من " + len + " يوم");
        }).join("");
      }
      return { label: g.label, v: av, n: av, dec: !single, big: num(av), unit: single ? "من 5" : "متوسط اليوم", title: g.title, det };
    });
  }
  function spendItems(gs) {
    return gs.map(function(g) {
      var a = agg(g.keys), single = g.keys.length === 1, v = a.spend, det;
      if (single) {
        var d = days[g.k], ex = d && d.expenses || [];
        det = ex.length ? ex.map(function(x) {
          var c = "";
          SPC2.forEach(function(p) {
            if (p[0] === x.c) c = p[1];
          });
          return rr(esc(c || x.c || "أخرى") + (x.n ? " · " + esc(x.n) : "") + (x.at ? ' <small class="num">' + x.at + "</small>" : ""), num(+x.a || 0) + " جنيه");
        }).join("") : '<div class="rd-empty">مفيش مصروفات في اليوم ده.</div>';
      } else if (v > 0) {
        var nd = a.per.filter(function(p) {
          return spTotal(p.d) > 0;
        }).length;
        det = rr("أيام فيها مصروفات", nd + " من " + g.keys.length) + SPC2.filter(function(p) {
          return a.spendBy[p[0]];
        }).sort(function(x, y) {
          return a.spendBy[y[0]] - a.spendBy[x[0]];
        }).map(function(p) {
          return rr(p[1], num(a.spendBy[p[0]]) + " جنيه");
        }).join("");
      } else det = '<div class="rd-empty">مفيش مصروفات في الفترة دي.</div>';
      return { label: g.label, v, n: v, dec: true, big: num(v), unit: "جنيه", title: g.title, det };
    });
  }
  function funItems(gs) {
    return gs.map(function(g) {
      var a = agg(g.keys), single = g.keys.length === 1, v = a.bikeKm, det;
      if (single) {
        var d = days[g.k], B = bikeStats(d);
        det = B.n ? d.bike.map(function(b) {
          return rr("🚲 " + num(+b.km || 0) + " كم", (b.m ? hrs(b.m) + " · " + speed(+b.km || 0, b.m) + " كم/س" : "من غير وقت") + (b.s && b.e ? " · " + hm(b.s) + " – " + hm(b.e) : ""));
        }).join("") : '<div class="rd-empty">مفيش ركوب في اليوم ده.</div>';
      } else det = a.rides ? rr("رحلات", a.rides + " في " + a.bikeDays + " يوم") + rr("وقت الركوب", hrs(a.bikeMin)) + rr("متوسط السرعة", speed(a.bikeKmT, a.bikeMin) + " كم/س") : '<div class="rd-empty">مفيش ركوب في الفترة دي.</div>';
      return { label: g.label, v, n: v, dec: true, big: num(v), unit: "كم", title: g.title, det };
    });
  }
  function taskItems(gs) {
    return gs.map(function(g) {
      var a = agg(g.keys), pct = a.total ? Math.round(a.done / a.total * 100) : null;
      var det = a.total ? rr("المهام", a.done + " من " + a.total) + rr("النسبة", pct + "%") : '<div class="rd-empty">مفيش مهام في اليوم ده.</div>';
      return { label: g.label, v: pct, n: pct, dec: false, big: pct == null ? "—" : String(pct), unit: pct == null ? "" : "%", title: g.title, det };
    });
  }
  function week7() {
    var tk = todayKey2(), gs = [];
    for (var i = 6; i >= 0; i--) {
      var k = addDays2(tk, -i);
      gs.push({ label: dayNum2(k), title: longDate2(k), keys: [k], k, today: k === tk });
    }
    return gs;
  }
  function cmpTxt(d, unit, W, sameWord) {
    if (d === 0) return "زي " + W.prev;
    return (d > 0 ? "▲ أكتر بـ " : "▼ أقل بـ ") + num(Math.abs(d)) + " " + unit + " من " + W.prev;
  }
  function funReview(A, P, mode) {
    var W = PW(mode), cmp = "";
    if ((A.bikeKm > 0 || P.bikeKm > 0) && hasP(P)) cmp = cmpTxt(r2(A.bikeKm - P.bikeKm), "كم", W);
    var h = '<div class="card fun"><div class="yc-hd"><b>الرحلات 🚲</b><span class="num">' + A.rides + " " + rideW(A.rides) + " في " + A.bikeDays + ' يوم</span></div><div class="yc-ln num"><b>' + num(A.bikeKm) + "</b> كم في " + W.per + " · وقت الركوب <b>" + (A.bikeMin ? hrs(A.bikeMin) : "0 د") + "</b> · متوسط <b>" + speed(A.bikeKmT, A.bikeMin) + "</b> كم/س" + (cmp ? ' · <span class="delta num">' + cmp + "</span>" : "") + "</div>";
    return h + "</div>";
  }
  function prayReview(A, P, mode) {
    var W = PW(mode), cmp = "", cnt = {}, full = 0;
    function sum(Z) {
      var t = 0;
      Z.per.forEach(function(p) {
        if (p.d) t += prayN(p.d);
      });
      return t;
    }
    var tot = sum(A), ptot = sum(P), ne = Math.max(1, elapsedN(A.per.map(function(p) {
      return p.k;
    }))), max = ne * 5;
    PR2.forEach(function(x) {
      cnt[x[0]] = 0;
    });
    A.per.forEach(function(p) {
      var c = p.d ? prayN(p.d) : 0;
      if (c === 5) full++;
      if (p.d && p.d.pray) PR2.forEach(function(x) {
        if (p.d.pray[x[0]]) cnt[x[0]]++;
      });
    });
    if ((tot > 0 || ptot > 0) && hasP(P)) cmp = cmpTxt(tot - ptot, "صلاة", W);
    var single = mode === "day";
    var tiles = PR2.map(function(x) {
      var v = cnt[x[0]], on = single ? v > 0 : v >= ne;
      return '<div class="yc-t' + (on ? " on" : "") + '"><span>' + x[1] + '</span><b class="num">' + (single ? v ? "✓" : "—" : v + " من " + ne) + "</b></div>";
    }).join("");
    var h = '<div class="card pr"><div class="yc-hd"><b>الصلاة</b><span class="num">' + W.per + '</span></div><div class="yc-ts">' + tiles + '</div><div class="yc-ln num"><b>' + tot + " من " + max + "</b> صلاة · <b>" + Math.round(tot / max * 100) + "%</b> التزام · <b>" + full + "</b> يوم تمام</div>" + (cmp ? '<div class="yc-cmp num">' + cmp + "</div>" : "");
    return h + "</div>";
  }
  function glowItems(gs) {
    return gs.map(function(g) {
      var l = glowIn(g.keys), single = g.keys.length === 1, v = l.length, det;
      det = l.length ? l.map(function(x) {
        return rr(esc(x.t), single ? "✓ اتحقق" : shortD(glowC(x)), "ok");
      }).join("") : '<div class="rd-empty">مفيش أهداف اتحققت في ' + (single ? "اليوم ده" : "الفترة دي") + ".</div>";
      return { label: g.label, v, n: v, dec: false, big: String(v), unit: "هدف", title: g.title, det };
    });
  }
  function glowReview(A, P, mode) {
    if (!(goals.g && goals.g.length)) return "";
    var W = PW(mode), keys = A.per.map(function(p) {
      return p.k;
    }), pkeys = P.per.map(function(p) {
      return p.k;
    });
    var first = keys[0], last = keys[keys.length - 1], list = glowIn(keys), done = list.length, pdone = glowIn(pkeys).length;
    var added = goals.g.filter(function(x) {
      return x.s >= first && x.s <= last;
    }).length;
    var open = goals.g.filter(function(x) {
      var c = glowC(x);
      return x.s <= last && (!c || c > last);
    }).length;
    var cmp = (done || pdone) && (hasP(P) || pdone) ? cmpTxt(done - pdone, "هدف", W) : "";
    var h = '<div class="card gl"><div class="yc-hd"><b>Glow up ✨</b><span class="num">' + W.per + '</span></div><div class="yc-ln num"><b>' + done + "</b> اتحقق · <b>" + added + "</b> اتضاف · <b>" + open + "</b> لسه مفتوح" + (cmp ? ' · <span class="delta num">' + cmp + "</span>" : "") + "</div>";
    h += '<div class="dh">اللي اتحقق في الفترة</div>' + (list.length ? '<ul class="glw yc-glw">' + list.map(function(x) {
      return '<li><span class="tx">' + esc(x.t) + '</span><span class="meta num">' + shortD(glowC(x)) + "</span></li>";
    }).join("") + "</ul>" : '<div class="yc-ln">مفيش أهداف اتحققت في الفترة دي.</div>');
    return h + "</div>";
  }
  function spendReview(A, P, mode) {
    var W = PW(mode), cmp = "", maxD = 0;
    if ((A.spend > 0 || P.spend > 0) && hasP(P)) cmp = cmpTxt(r2(A.spend - P.spend), "جنيه", W);
    var nd = 0;
    A.per.forEach(function(p) {
      var v = spTotal(p.d);
      if (v > 0) nd++;
      if (v > maxD) maxD = v;
    });
    var avg = nd ? A.spend / nd : 0;
    var cats = SPC2.filter(function(x) {
      return A.spendBy[x[0]];
    }).sort(function(x, y) {
      return A.spendBy[y[0]] - A.spendBy[x[0]];
    });
    var bars = cats.map(function(x) {
      var pc = A.spend ? Math.round(A.spendBy[x[0]] / A.spend * 100) : 0;
      return '<div class="st-sp"><div class="st-sp-r"><span>' + esc(x[1]) + '</span><b class="num">' + num(A.spendBy[x[0]]) + ' ج</b></div><div class="st-bar"><div style="width:' + pc + '%"></div></div></div>';
    }).join("");
    var h = stCard(stH(ST_PAL.gold, "المصروفات", nd + " يوم فيه مصروفات") + '<div class="st-row2"><div class="st-big">' + num(A.spend) + " <small>جنيه في " + W.per + '</small></div><span class="st-chip" style="color:' + ST_PAL.gold + '">متوسط ' + num(r2(avg)) + " ج</span></div>" + (cmp ? '<div class="st-sub num">' + cmp + "</div>" : "") + '<div class="st-tiles" style="margin-top:12px">' + [[num(maxD), "أعلى يوم"], [nd, "يوم فيه مصروفات"], [cats.length, "فئة"]].map(function(t) {
      return '<div class="st-tile"><b style="color:' + ST_PAL.gold + '">' + t[0] + "</b><span>" + t[1] + "</span></div>";
    }).join("") + "</div>" + (bars || '<div class="st-sub" style="margin-top:12px">مفيش مصروفات في الفترة دي.</div>'));
    return h;
  }
  function agg(keys) {
    var r = { n: keys.length, tracked: 0, scoreSum: 0, pray: 0, done: 0, total: 0, per: [], bikeKm: 0, bikeKmT: 0, bikeMin: 0, rides: 0, bikeDays: 0, spend: 0, spendBy: {} };
    keys.forEach(function(k) {
      var m = dayM(k), d = days[k];
      r.per.push({ k, m, d });
      if (d) {
        var bs = bikeStats(d);
        r.bikeKm = r2(r.bikeKm + bs.km);
        r.bikeKmT = r2(r.bikeKmT + bs.kt);
        r.bikeMin += bs.m;
        r.rides += bs.n;
        if (bs.n) r.bikeDays++;
        (d.expenses || []).forEach(function(x) {
          var a = +x.a || 0;
          r.spend = r2(r.spend + a);
          r.spendBy[x.c] = r2((r.spendBy[x.c] || 0) + a);
        });
        r.pray += prayN(d);
        r.done += d.tasks.filter(function(t) {
          return t.d;
        }).length;
        r.total += d.tasks.length;
      }
      if (m.tracked) {
        r.tracked++;
        r.scoreSum += m.score;
      }
    });
    r.avg = r.tracked ? r.scoreSum / r.tracked : null;
    return r;
  }
  var BIT_DEPS = { gw, prayN, dayKey: function() {
    return ui.dayKey;
  } };
  var MOM_DEPS = {
    uid,
    esc,
    longDate: longDate2,
    get moms() {
      return moms;
    },
    get ui() {
      return ui;
    },
    growMom: function() {
      growMom();
    },
    raf: function(fn) {
      requestAnimationFrame(fn);
    }
  };
  function meter2(a, b, c, d) {
    return meter(a, b, c, d);
  }
  function dayMeters2(m, d, k) {
    return dayMeters(BIT_DEPS, m, d, k);
  }
  function normMom2(d, id) {
    return normMom(MOM_DEPS, d, id);
  }
  function momsIn2(keys) {
    return momsIn(MOM_DEPS, keys);
  }
  function momItem2(m, del) {
    return momItem(MOM_DEPS, m, del);
  }
  function momBox2() {
    return momBox(MOM_DEPS);
  }
  function momPage2(k) {
    return momPage(MOM_DEPS, k);
  }
  function momsReview2(keys, title) {
    return momsReview(MOM_DEPS, keys, title);
  }
  var IMGX = imgStore({
    astP,
    dirty,
    idbP,
    migrating,
    get moms() {
      return moms;
    },
    queue,
    render,
    saveLocal: saveLocal2,
    toast,
    upBusy,
    get upQ() {
      return upQ;
    },
    upWarned,
    ver
  });
  function readImg(...a) {
    return IMGX.readImg(...a);
  }
  function idb(...a) {
    return IMGX.idb(...a);
  }
  function idbDo(...a) {
    return IMGX.idbDo(...a);
  }
  function imgPut(...a) {
    return IMGX.imgPut(...a);
  }
  function imgGet(...a) {
    return IMGX.imgGet(...a);
  }
  function imgDel(...a) {
    return IMGX.imgDel(...a);
  }
  function scaleImg(...a) {
    return IMGX.scaleImg(...a);
  }
  function readImg2(...a) {
    return IMGX.readImg2(...a);
  }
  function assetsNs(...a) {
    return IMGX.assetsNs(...a);
  }
  function delAsset(...a) {
    return IMGX.delAsset(...a);
  }
  function dataBlob(...a) {
    return IMGX.dataBlob(...a);
  }
  function packFull(...a) {
    return IMGX.packFull(...a);
  }
  function pumpUp(...a) {
    return IMGX.pumpUp(...a);
  }
  function backfill(...a) {
    return IMGX.backfill(...a);
  }
  function blobData(...a) {
    return IMGX.blobData(...a);
  }
  function fullPhoto(...a) {
    return IMGX.fullPhoto(...a);
  }
  function collectPhotos(...a) {
    return IMGX.collectPhotos(...a);
  }
  function migrateImgs(...a) {
    return IMGX.migrateImgs(...a);
  }
  function commitMom(...a) {
    return IMGX.commitMom(...a);
  }
  var idbP = null, migrating = {};
  var astP = null, upQ = [], upBusy = false, upWarned = false;
  var CALC_DEPS = {
    esc,
    num,
    r2,
    habsActive,
    todayKey: todayKey2,
    addDays: addDays2,
    get days() {
      return days;
    },
    get goals() {
      return goals;
    }
  };
  var SPC2 = SPC, WRD2 = WRD, PR2 = PR;
  function spTotal(d) {
    return calcSpTotal(CALC_DEPS, d);
  }
  function spGroups(ex) {
    return calcSpGroups(CALC_DEPS, ex);
  }
  function wdN(d) {
    return calcWdN(CALC_DEPS, d);
  }
  function fxm(a, b) {
    return calcFxm(CALC_DEPS, a, b);
  }
  function ptimes(k) {
    return calcPtimes(CALC_DEPS, k);
  }
  function pf(h) {
    return calcPf(CALC_DEPS, h);
  }
  function nextP(k, T) {
    return calcNextP(CALC_DEPS, k, T);
  }
  function prayN(d) {
    return calcPrayN(CALC_DEPS, d);
  }
  function dsc(k) {
    return calcDsc(CALC_DEPS, k);
  }
  var DAYVIEW = dayView({ addDays: addDays2, carryLink: function(...a) {
    return carryLink(...a);
  }, carryPage: function(...a) {
    return carryPage(...a);
  }, cgIn: function(...a) {
    return cgIn2(...a);
  }, cgPage: function(...a) {
    return cgPage(...a);
  }, clock: function(...a) {
    return clock(...a);
  }, dayM: function(...a) {
    return dayM(...a);
  }, dayMeters: function(...a) {
    return dayMeters2(...a);
  }, dur: function(...a) {
    return dur(...a);
  }, esc, funCard: function(...a) {
    return funCard(...a);
  }, getDay: getDay2, habitsPage: function(...a) {
    return habitsPage(...a);
  }, longDate: longDate2, lvl: function(...a) {
    return lvl(...a);
  }, momPage: function(...a) {
    return momPage2(...a);
  }, prayPage: function(...a) {
    return prayPage(...a);
  }, rvPage: function(...a) {
    return rvPage(...a);
  }, shortD: function(...a) {
    return shortD(...a);
  }, spendPage: function(...a) {
    return spendPage(...a);
  }, taskIcon: function(...a) {
    return taskIcon(...a);
  }, todayKey: todayKey2, weekPage: function(...a) {
    return weekPage(...a);
  }, get ui() {
    return ui;
  } });
  function dayView2(...a) {
    return DAYVIEW.dayView(...a);
  }
  var SPEND = spend({ SPC: SPC2, bikeStats: function(d) {
    return bikeStats(d);
  }, dayM: function(k) {
    return dayM(k);
  }, dayMeters: function(m, d, k) {
    return dayMeters2(m, d, k);
  }, getDay: getDay2, hrs: function(m) {
    return hrs(m);
  }, longDate: longDate2, lvl: function(s) {
    return lvl(s);
  }, num: function(x) {
    return num(x);
  }, prayN: function(d) {
    return prayN(d);
  }, r2: function(x) {
    return r2(x);
  }, spGroups: function(x) {
    return spGroups(x);
  }, spTotal: function(d) {
    return spTotal(d);
  }, get ui() {
    return ui;
  } });
  function spendPage(...a) {
    return SPEND.spendPage(...a);
  }
  var PRAY = pray({ prayN: function(d) {
    return prayN(d);
  }, ptimes: function(k) {
    return ptimes(k);
  }, nextP: function(k, T) {
    return nextP(k, T);
  }, PR: PR2, WDS: WDS2, WRD: WRD2, esc, todayKey: todayKey2, addDays: addDays2, weekStart: weekStart2, getDay: getDay2, longDate: longDate2, elapsedN: function(w) {
    return elapsedN(w);
  }, pf: function(h) {
    return pf(h);
  }, wdN: function(d) {
    return wdN(d);
  }, get goals() {
    return goals;
  }, get ui() {
    return ui;
  }, ADH: ADH_DEF, sleepBox: function() {
    return sleepBox();
  } });
  function prayPage(...a) {
    return PRAY.prayPage(...a);
  }
  function prayPage0(...a) {
    return PRAY.prayPage0(...a);
  }
  function wirdCard(...a) {
    return PRAY.wirdCard(...a);
  }
  function wirdPageView() {
    return PRAY.adhPage();
  }
  var REVIEW = review({ todayKey: todayKey2, addDays: addDays2, weekStart: weekStart2, dsc: function(k) {
    return dsc(k);
  }, get days() {
    return days;
  } });
  function heatReview() {
    return REVIEW.heatReview();
  }
  function moodReview() {
    return REVIEW.moodReview();
  }
  var DAYPANEL = dayPanel({ bikeStats: function(d) {
    return bikeStats(d);
  }, dayM: function(k) {
    return dayM(k);
  }, dayMeters: function(m, d, k) {
    return dayMeters2(m, d, k);
  }, getDay: getDay2, hrs: function(m) {
    return hrs(m);
  }, longDate: longDate2, lvl: function(s) {
    return lvl(s);
  }, num: function(x) {
    return num(x);
  }, prayN: function(d) {
    return prayN(d);
  }, spTotal: function(d) {
    return spTotal(d);
  } });
  function dayPanel2(...a) {
    return DAYPANEL.dayPanel(...a);
  }
  var MONTHVIEW = monthView({ parse: parse2, addDays: addDays2, key: key2, p2: p22, todayKey: todayKey2, daysIn: daysIn2, monthOf: monthOf2, dayNum: dayNum2, longDate: longDate2, monthWeeks: monthWeeks2, weekStart: weekStart2, rangeLabel: rangeLabel2, MONTHS: MONTHS2, WDS: WDS2, agg, num, dayM: function(k) {
    return dayM(k);
  }, dayPanel: function(k) {
    return dayPanel2(k);
  }, periodKeys: function(m, a) {
    return periodKeys(m, a);
  }, get ui() {
    return ui;
  } });
  function monthView2(...a) {
    return MONTHVIEW.monthView(...a);
  }
  function evalKeys(...a) {
    return MONTHVIEW.evalKeys(...a);
  }
  function shiftAnchor(...a) {
    return MONTHVIEW.shiftAnchor(...a);
  }
  function chartW() {
    var v = gid("view");
    return Math.max(260, (v ? v.clientWidth : 340) - 38);
  }
  function topRound2(...a) {
    return topRound(...a);
  }
  function frame2(...a) {
    return frame(...a);
  }
  var ST_PAL = { pray: "#4fd1a5", task: "#6ea8ff", ride: "#f0a45d", energy: "#c29bff", mood: "#ff8fb1", focus: "#5fd0e8", gold: "#e9b45f", line: "#223246", empty: "#223246", txt: "#eaf0f7", mute: "#8497ad" };
  var ST_WD = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  function stH(col2, t, small) {
    return '<div class="st-h"><i style="background:' + col2 + '"></i>' + t + (small ? "<small>" + small + "</small>" : "") + "</div>";
  }
  function stCard(inner, cls) {
    return '<div class="st-card' + (cls ? " " + cls : "") + '">' + inner + "</div>";
  }
  function stVal(m, k) {
    var d = days[k];
    if (!d) return 0;
    if (m === "pray") return prayN(d);
    if (m === "task") return d.tasks.filter(function(t) {
      return t.d;
    }).length;
    return bikeStats(d).km;
  }
  function stBuckets(mode, keys, anchor) {
    var out = [];
    if (mode === "year") {
      var y = +String(anchor).slice(0, 4);
      for (var m = 0; m < 12; m++) {
        var ks = [], n = daysIn2(y, m);
        for (var d = 1; d <= n; d++) ks.push(y + "-" + p22(m + 1) + "-" + p22(d));
        out.push({ l: String(m + 1), keys: ks, show: true });
      }
      return out;
    }
    if (mode === "month") {
      keys.forEach(function(k) {
        var dn = +String(k).slice(8, 10);
        out.push({ l: String(dn), keys: [k], show: dn % 5 === 0 || dn === 1 });
      });
      return out;
    }
    if (mode === "week") {
      keys.forEach(function(k) {
        out.push({ l: ST_WD[parse2(k).getDay()], keys: [k], show: true });
      });
      return out;
    }
    for (var i = 6; i >= 0; i--) {
      var k2 = addDays2(anchor, -i);
      out.push({ l: String(+String(k2).slice(8, 10)), keys: [k2], show: true });
    }
    return out;
  }
  function stChartHtml(mode, buckets, metric) {
    var col2 = metric === "pray" ? ST_PAL.pray : metric === "task" ? ST_PAL.task : ST_PAL.ride;
    var tk = todayKey2();
    var B = buckets.map(function(b) {
      var s2 = 0, has = false;
      b.keys.forEach(function(k) {
        if (k > tk) return;
        if (days[k]) has = true;
        s2 += stVal(metric, k);
      });
      return { l: b.l, v: r2(s2), has, show: b.show };
    });
    var W = 340, H = 170, pb = 26, pt = 14, cw = W - 8, bw = cw / B.length;
    var mx = 1;
    B.forEach(function(b) {
      if (b.v > mx) mx = b.v;
    });
    mx = mx * 1.15;
    var act = B.filter(function(b) {
      return b.has;
    }), avg = 0;
    if (act.length) {
      var s0 = 0;
      act.forEach(function(b) {
        s0 += b.v;
      });
      avg = s0 / act.length;
    }
    var s = "";
    var ay = H - pb - avg / mx * (H - pb - pt);
    B.forEach(function(b, i) {
      var hh = b.v / mx * (H - pb - pt), w = Math.min(bw * 0.62, 26), x = 4 + (B.length - 1 - i) * bw + (bw - w) / 2;
      var isSel = mode === "day" && i === B.length - 1;
      s += '<rect x="' + r2(x) + '" y="' + r2(H - pb - Math.max(hh, 3)) + '" width="' + r2(w) + '" height="' + r2(Math.max(hh, 3)) + '" rx="' + r2(Math.min(6, w / 2)) + '" fill="' + (b.has ? col2 : ST_PAL.empty) + '" opacity="' + (mode === "day" && !isSel ? 0.45 : 1) + '"/>';
      if (b.show) s += '<text x="' + r2(x + w / 2) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="' + (mode === "week" ? 9.5 : 11) + '" fill="' + (isSel ? ST_PAL.txt : ST_PAL.mute) + '" font-weight="' + (isSel ? 700 : 400) + '">' + b.l + "</text>";
    });
    if (avg > 0) s += '<line x1="4" x2="' + (W - 4) + '" y1="' + r2(ay) + '" y2="' + r2(ay) + '" stroke="#eaf0f7" stroke-opacity=".35" stroke-dasharray="4 4"/>';
    var tot = 0;
    B.forEach(function(b) {
      tot += b.v;
    });
    var best = null;
    act.forEach(function(b) {
      if (!best || b.v > best.v) best = b;
    });
    var u = metric === "ride" ? " كم" : "";
    return '<svg class="st-chart" viewBox="0 0 340 170" role="img" aria-label="رسم الفترة">' + s + '</svg><div class="st-cap"><span>الإجمالي <b>' + num(r2(tot)) + u + "</b></span><span>المتوسط <b>" + num(r2(avg)) + u + "</b></span><span>الأعلى <b>" + (best ? num(r2(best.v)) + u : "—") + "</b></span></div>";
  }
  function stEnergyHtml(mode, buckets, keys) {
    var tk = todayKey2();
    var B = buckets.map(function(b) {
      function a(f) {
        var s2 = 0, n = 0;
        b.keys.forEach(function(k) {
          if (k > tk) return;
          var d = days[k];
          var v = d && d.rv ? +d.rv[f] : 0;
          if (v >= 1 && v <= 5) {
            s2 += v;
            n++;
          }
        });
        return n ? s2 / n : null;
      }
      return { en: a("e"), mo: a("m"), fo: a("f") };
    });
    var W = 340, H = 120, p = 8, st2 = (W - 2 * p) / Math.max(1, B.length - 1);
    var s = "";
    [1, 3, 5].forEach(function(g) {
      var y = H - p - (g - 1) / 4 * (H - 2 * p);
      s += '<line x1="0" x2="' + W + '" y1="' + r2(y) + '" y2="' + r2(y) + '" stroke="' + ST_PAL.line + '"/>';
    });
    [["en", ST_PAL.energy], ["mo", ST_PAL.mood], ["fo", ST_PAL.focus]].forEach(function(fc) {
      var d = "", pen = false;
      B.forEach(function(b, i) {
        if (b[fc[0]] == null) {
          pen = false;
          return;
        }
        var x = W - p - i * st2, y = H - p - (b[fc[0]] - 1) / 4 * (H - 2 * p);
        d += (pen ? "L" : "M") + r2(x) + " " + r2(y);
        pen = true;
      });
      if (d) s += '<path d="' + d + '" fill="none" stroke="' + fc[1] + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    var leg = [["طاقة", "e", ST_PAL.energy], ["مزاج", "m", ST_PAL.mood], ["تركيز", "f", ST_PAL.focus]].map(function(t) {
      var sum = 0, n = 0;
      keys.forEach(function(k) {
        if (k > tk) return;
        var d = days[k];
        var v = d && d.rv ? +d.rv[t[1]] : 0;
        if (v >= 1 && v <= 5) {
          sum += v;
          n++;
        }
      });
      return '<div style="--c:' + t[2] + '"><b>' + (n ? (sum / n).toFixed(1) : "—") + "</b>" + t[0] + "</div>";
    }).join("");
    return '<div class="st-leg">' + leg + '</div><svg class="st-chart" viewBox="0 0 340 120" role="img" aria-label="الطاقة والمزاج والتركيز">' + s + "</svg>";
  }
  function stHeatHtml(mode, fromKey, toKey) {
    var tk = todayKey2(), start = addDays2(weekStart2(tk), -119), c = "";
    for (var w = 0; w < 18; w++) for (var k = 0; k < 7; k++) {
      var d = addDays2(start, w * 7 + k), cls = "";
      if (d > tk) cls = "fut";
      else if (days[d]) {
        var sc = dsc(d);
        var l = sc <= 0 ? 0 : sc < 0.34 ? 1 : sc < 0.67 ? 2 : sc < 1 ? 3 : 4;
        if (l) cls = "l" + l;
      }
      if (d >= fromKey && d <= toKey && mode !== "year") cls += " sel";
      c += '<i class="' + cls + '"></i>';
    }
    return '<div class="st-heat">' + c + '</div><div class="st-hl">قليل <i style="background:#1c2b3d"></i><i style="background:#1e4a45"></i><i style="background:#23746a"></i><i style="background:#2fa58a"></i><i style="background:#4fd1a5"></i> كتير</div>';
  }
  function stRing(pct) {
    var dash = pct == null ? 0 : r2(264 * pct / 100);
    return '<div class="st-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#0f1925" stroke-width="10"/><circle cx="50" cy="50" r="42" fill="none" stroke="' + ST_PAL.pray + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + dash + ' 264"/></svg><b>' + (pct == null ? "—" : pct + "%") + "</b></div>";
  }
  function reviewView() {
    CH = {};
    var mode = ui.eMode, keys = evalKeys(ui.eAnchor, mode), A = agg(keys), W = PW(mode);
    var pk0 = evalKeys(shiftAnchor(ui.eAnchor, mode, -1), mode), tk0 = todayKey2(), el0 = keys.filter(function(k) {
      return k <= tk0;
    }).length;
    PARTIAL = mode !== "day" && el0 > 0 && el0 < keys.length && keys[0] <= tk0;
    var P = agg(PARTIAL ? pk0.slice(0, el0) : pk0);
    var ed = parse2(ui.eAnchor), tk = todayKey2();
    var title = mode === "day" ? longDate2(ui.eAnchor) : mode === "week" ? rangeLabel2(keys[0], keys[keys.length - 1]) : mode === "month" ? MONTHS2[ed.getMonth()] + " " + ed.getFullYear() : String(ed.getFullYear());
    var cur = mode === "day" ? ui.eAnchor === tk : mode === "week" ? weekStart2(tk) === weekStart2(ui.eAnchor) : mode === "month" ? tk.slice(0, 7) === ui.eAnchor.slice(0, 7) : tk.slice(0, 4) === ui.eAnchor.slice(0, 4);
    if (ui.eMom) return momsReview2(keys, title);
    var sub = mode === "day" ? ed.getFullYear() + " · " + (A.tracked ? "مسجل" : "مفيش تسجيل") : A.tracked + " من " + A.n + " يوم مسجل";
    var SEG = [["day", "يومي"], ["week", "أسبوعي"], ["month", "شهري"], ["year", "سنوي"]];
    var h = '<div class="st-card st-top"><div class="st-seg" role="group" aria-label="الفترة">' + SEG.map(function(s) {
      return '<button data-act="emode" data-arg="' + s[0] + '" aria-pressed="' + (mode === s[0]) + '" class="' + (mode === s[0] ? "on" : "") + '">' + s[1] + "</button>";
    }).join("") + '</div><div class="st-nav"><button data-act="eprev" aria-label="الفترة اللي قبلها">›</button><div class="t"><b class="num">' + title + "</b><span>" + sub + '</span></div><button data-act="enext" aria-label="الفترة اللي بعدها"' + (cur ? " disabled" : "") + ">‹</button></div></div>";
    var ne = Math.max(1, elapsedN(keys));
    var pTot = ne * 5, pDone = A.pray, pct = pTot ? Math.round(pDone / pTot * 100) : 0;
    var perfect = 0, cnt = {};
    PR2.forEach(function(x) {
      cnt[x[0]] = 0;
    });
    keys.forEach(function(k) {
      var d = days[k];
      if (!d || k > tk) return;
      if (prayN(d) === 5) perfect++;
      PR2.forEach(function(x) {
        if (d.pray && d.pray[x[0]]) cnt[x[0]]++;
      });
    });
    var pDays = mode === "day" ? A.tracked ? "" : "لسه ماسجلتش" : perfect + " يوم كاملة";
    h += stCard(stH(ST_PAL.pray, "الصلاة") + '<div class="st-prow">' + stRing(A.tracked ? pct : null) + '<div><div class="st-big">' + pDone + " <small>من " + pTot + ' صلاة</small></div><div class="st-sub">' + pDays + '</div></div></div><div class="st-pbars">' + PR2.map(function(x) {
      var c = cnt[x[0]], ht = ne ? Math.round(c / ne * 100) : 0;
      return '<div class="st-pb"><div class="tr"><div style="height:' + ht + '%"></div></div>' + x[1] + "<b>" + c + "/" + ne + "</b></div>";
    }).join("") + "</div>");
    var tp = A.total ? Math.round(A.done / A.total * 100) : 0;
    h += stCard(stH(ST_PAL.task, "المهام") + '<div class="st-row2"><div class="st-big">' + A.done + " <small>من " + A.total + ' مهمة</small></div><span class="st-chip">' + (A.tracked ? tp + "% اتنفّذ" : "—") + '</span></div><div class="st-bar"><div style="width:' + tp + '%"></div></div>');
    var mi = A.bikeMin, rideT = mi >= 60 ? Math.floor(mi / 60) + "س " + mi % 60 + "د" : mi + "د";
    h += stCard(stH(ST_PAL.ride, "الرحلات") + '<div class="st-tiles">' + [[num(A.bikeKm), "كم"], [A.rides, "رحلة"], [rideT, "وقت الركوب"]].map(function(t) {
      return '<div class="st-tile"><b>' + t[0] + "</b><span>" + t[1] + "</span></div>";
    }).join("") + "</div>");
    var bks = stBuckets(mode, keys, ui.eAnchor);
    h += stCard(stH(ST_PAL.energy, "الطاقة والمزاج والتركيز") + stEnergyHtml(mode, bks, keys));
    h += stCard(stH(ST_PAL.pray, "الخريطة الحرارية", "آخر 18 أسبوع") + stHeatHtml(mode, keys[0], keys[keys.length - 1]));
    h += '<div class="st-sep"></div>';
    if (mode === "week") h += wrCard(keys[0]);
    h += carryReview(keys, mode);
    h += sleepReview(keys, evalKeys(shiftAnchor(ui.eAnchor, mode, -1), mode), mode);
    h += '<button class="card yc-row" data-act="emoms"><b>لحظات مثيرة</b><span class="num">' + momsIn2(keys).length + '</span><i class="chev" aria-hidden="true">‹</i></button>';
    h += glowReview(A, P, mode);
    h += spendReview(A, P, mode);
    return h;
  }
  function studyView() {
    var nat = false;
    try {
      var C = window.Capacitor;
      nat = !!(C && C.isNativePlatform && C.isNativePlatform());
    } catch (e) {
    }
    return '<div class="card"><h2>مذاكرة</h2><div class="muted" style="font-size:13.5px;margin-bottom:12px">' + (nat ? "مذاكرة بتفتح جوه الإدارة على طول. لو قفلتها، اضغط الزرار تحت." : "مذاكرة بتفتح جوه تطبيق الأبك.") + '</div><button class="btn primary" data-act="tab" data-arg="study">افتح مذاكرة</button></div>';
  }
  window.yawmiStudyClosed = function() {
    try {
      if (ui.tab === "study") {
        var p = window.__yawmiStudyPrev || "day";
        window.__yawmiStudyPrev = null;
        setTab(p);
      }
    } catch (e) {
    }
  };
  function gShift(a, mode, dir) {
    if (mode === "week") return addDays2(a, 7 * dir);
    if (mode === "month") return shiftAnchor(a, "month", dir);
    return +a.slice(0, 4) + dir + "-01-01";
  }
  function gLbl(m, k) {
    return m === "week" ? rangeLabel2(k, addDays2(k, 6)) : m === "month" ? MONTHS2[+k.slice(5, 7) - 1] + " " + k.slice(0, 4) : k;
  }
  var CAMP_DEPS = {
    todayKey: todayKey2,
    addDays: addDays2,
    parse: parse2,
    get days() {
      return days;
    },
    get goals() {
      return goals;
    },
    campStats: function(keys) {
      return campStats2(keys);
    },
    agg: function(keys) {
      return agg(keys);
    },
    avgA: function(n) {
      return avgA(n);
    }
  };
  var EVT2 = EVT;
  function evName2(c) {
    return evName(CAMP_DEPS, c);
  }
  function hl2(h) {
    return hl(CAMP_DEPS, h);
  }
  function carryList2() {
    return carryList(CAMP_DEPS);
  }
  function campEnd2(c) {
    return campEnd(CAMP_DEPS, c);
  }
  function cgIn2(k) {
    return cgIn(CAMP_DEPS, k);
  }
  function campGStat2(c, g) {
    return campGStat(CAMP_DEPS, c, g);
  }
  function campProg2(c) {
    return campProg(CAMP_DEPS, c);
  }
  function campKeysFor2(s, len) {
    return campKeysFor(CAMP_DEPS, s, len);
  }
  function campSum2(c, len) {
    return campSum(CAMP_DEPS, c, len);
  }
  function campSumLine2(z, len) {
    return campSumLine(CAMP_DEPS, z, len);
  }
  function campInfo2() {
    return campInfo(CAMP_DEPS);
  }
  var CARRY = carry({ MONTHS: MONTHS2, addDays: addDays2, esc, longDate: longDate2, rangeLabel: rangeLabel2, todayKey: todayKey2, uid, weekStart: weekStart2, meter: function(...a) {
    return meter2(...a);
  }, shortD: function(...a) {
    return shortD(...a);
  }, carryList: function() {
    return carryList2();
  }, get days() {
    return days;
  }, editDay: editDay2, get ui() {
    return ui;
  } });
  function carryLink() {
    return CARRY.carryLink();
  }
  function carryMove(...a) {
    return CARRY.carryMove(...a);
  }
  function carryPage() {
    return CARRY.carryPage();
  }
  function carryReview(...a) {
    return CARRY.carryReview(...a);
  }
  var WHERE = where({ todayKey: todayKey2, addDays: addDays2, weekStart: weekStart2, rangeLabel: rangeLabel2, esc, gid, get goals() {
    return goals;
  }, get ui() {
    return ui;
  }, get render() {
    return render;
  }, get toast() {
    return toast;
  }, touch: mpTouch });
  /* حفظ خريطة الأسبوع: نفس مسار الحفظ بتاع goals (جهاز + سحابة) من غير إعادة رسم الصفحة */
  function mpTouch(k) {
    if (k !== "goals") return;
    goals.u = Date.now();
    ver.goals = (ver.goals || 0) + 1;
    dirty.goals = true;
    saveLocal(function() {
    });
    queue("goals");
  }
  function whereView() {
    return WHERE.whereView();
  }
  function mapPaint() {
    return WHERE.mapPaint();
  }
  var GOALSX2 = goalsViewFactory({
    addDays: addDays2,
    agg,
    carryList: carryList2,
    elapsedN,
    esc,
    gLbl,
    gRes,
    gid,
    glowC,
    get goals() {
      return goals;
    },
    pKey,
    parse: parse2,
    rangeLabel: rangeLabel2,
    shortD,
    todayKey: todayKey2,
    get ui() {
      return ui;
    },
    val,
    weekStart: weekStart2,
    get TICONS() {
      return TICONS;
    },
    connBody,
    dayM,
    digits,
    lvl,
    pending,
    wIdx: wIdx2
  });
  function goalsTop(...a) {
    return GOALSX2.goalsTop(...a);
  }
  function goalPct(...a) {
    return GOALSX2.goalPct(...a);
  }
  function goalTime(...a) {
    return GOALSX2.goalTime(...a);
  }
  function goalStat(...a) {
    return GOALSX2.goalStat(...a);
  }
  function hzTag(...a) {
    return GOALSX2.hzTag(...a);
  }
  function wkRev(...a) {
    return GOALSX2.wkRev(...a);
  }
  function weekPage(...a) {
    return GOALSX2.weekPage(...a);
  }
  function weekCard(...a) {
    return GOALSX2.weekCard(...a);
  }
  function wrCard(...a) {
    return GOALSX2.wrCard(...a);
  }
  function glowProg(...a) {
    return GOALSX2.glowProg(...a);
  }
  function glowView(...a) {
    return GOALSX2.glowView(...a);
  }
  function syncView(...a) {
    return GOALSX2.syncView(...a);
  }
  function connView(...a) {
    return GOALSX2.connView(...a);
  }
  function settingsView(...a) {
    return GOALSX2.settingsView(...a);
  }
  function goalsView(...a) {
    return GOALSX2.goalsView(...a);
  }
  function dr(...a) {
    return GOALSX2.dr(...a);
  }
  function cmSave(...a) {
    return GOALSX2.cmSave(...a);
  }
  function cmDraftGoals(...a) {
    return GOALSX2.cmDraftGoals(...a);
  }
  function cgPage(...a) {
    return GOALSX2.cgPage(...a);
  }
  function rvPage(...a) {
    return GOALSX2.rvPage(...a);
  }
  function hfCap(...a) {
    return GOALSX2.hfCap(...a);
  }
  function taskIcon(...a) {
    return GOALSX2.taskIcon(...a);
  }
  var CAMPVIEW = campView({ campGStat: function(c, g) {
    return campGStat2(c, g);
  }, campInfo: function() {
    return campInfo2();
  }, campProg: function(c) {
    return campProg2(c);
  }, campSum: function(c, l) {
    return campSum2(c, l);
  }, campSumLine: function(z, l) {
    return campSumLine2(z, l);
  }, cmDraftGoals: function() {
    return cmDraftGoals();
  }, get days() {
    return days;
  }, dr: function() {
    return dr();
  }, esc, get goals() {
    return goals;
  }, longDate: longDate2, shortD, todayKey: todayKey2 });
  function campStatsCard(...a) {
    return CAMPVIEW.campStatsCard(...a);
  }
  function campView2() {
    return CAMPVIEW.campView();
  }
  function campCard() {
    return CAMPVIEW.campCard();
  }
  var SLEEP = sleep({ addDays: addDays2, clock, get days() {
    return days;
  }, dur, todayKey: todayKey2 });
  function openSleep() {
    return SLEEP.openSleep();
  }
  function slTxt(o) {
    return SLEEP.slTxt(o);
  }
  function sleepBox() {
    return SLEEP.sleepBox();
  }
  function sleepTot(...a) {
    return SLEEP.sleepTot(...a);
  }
  function sleepReview(...a) {
    return SLEEP.sleepReview(...a);
  }
  setInterval(function() {
    var e = gid("slT"), o = openSleep();
    if (e && o) e.textContent = slTxt(o);
  }, 3e4);
  var HABITS = habits({ get goals() {
    return goals;
  }, get days() {
    return days;
  }, addDays: addDays2, todayKey: todayKey2 });
  function habLv(...a) {
    return HABITS.habLv(...a);
  }
  function habStage(...a) {
    return HABITS.habStage(...a);
  }
  function habStreak(...a) {
    return HABITS.habStreak(...a);
  }
  function habEnd(...a) {
    return HABITS.habEnd(...a);
  }
  function habActive(...a) {
    return HABITS.habActive(...a);
  }
  function habDone(...a) {
    return HABITS.habDone(...a);
  }
  function habBest(...a) {
    return HABITS.habBest(...a);
  }
  function hab30(...a) {
    return HABITS.hab30(...a);
  }
  function habCur(...a) {
    return HABITS.habCur(...a);
  }
  var TICONS = [[/شراء|اشتري|سوق/, "🛒"], [/حليب|لبن/, "🥛"], [/خبز|عيش/, "🍞"], [/خضار|خضر/, "🥦"], [/فاكه/, "🍎"], [/بيض/, "🥚"], [/شاي|قهوة/, "☕"], [/ذاكر|مذاكر|دراس|مراجع|امتحان|كتاب|قراء|اقرا/, "📚"], [/رياض|جري|تمرين|جيم|عجل|مشي/, "🏃"], [/صلا|قرآن|قران|ورد|ذكر/, "🕌"], [/نوم|نام/, "😴"], [/دفع|فاتور|حساب|فلوس|مصروف/, "💳"], [/اتصل|كلم|مكالم/, "📞"], [/ايميل|إيميل|رسال|بريد/, "✉️"], [/تنظيف|غسيل|نضف|مطبخ/, "🧹"], [/دكتور|طبيب|علاج|دواء|مستشف/, "🩺"], [/سفر|حجز|تذكر|مطار/, "✈️"], [/هدية|عيد/, "🎁"], [/حذاء|جزم/, "👟"], [/شغل|عمل|اجتماع|مشروع|تسليم/, "💼"], [/بيت|منزل|شقة/, "🏠"]];
  var HABVIEW = habitsView({ addDays: addDays2, cgIn: function(k) {
    return cgIn2(k);
  }, cgPage: function(k, d) {
    return cgPage(k, d);
  }, esc, lock: HABLOCK, get goals() {
    return goals;
  }, hab30: function(x) {
    return hab30(x);
  }, habActive: function(x, k) {
    return habActive(x, k);
  }, habBest: function(x) {
    return habBest(x);
  }, habCur: function(x) {
    return habCur(x);
  }, habDone: function(x, k) {
    return habDone(x, k);
  }, habEnd: function(x) {
    return habEnd(x);
  }, habStage: function(x) {
    return habStage(x);
  }, habStreak: function(id) {
    return habStreak(id);
  }, parse: parse2, shortD, todayKey: todayKey2, get ui() {
    return ui;
  } });
  function habsActive(...a) {
    return HABVIEW.habsActive(...a);
  }
  function habsPage(...a) {
    return HABVIEW.habsPage(...a);
  }
  function habitsPage0(...a) {
    return HABVIEW.habitsPage0(...a);
  }
  function habitsPage(...a) {
    return HABVIEW.habitsPage(...a);
  }
  function habsxView() {
    return HABVIEW.habsxView();
  }
  var CAMPSTATS = campStats({ EVT: EVT2, get days() {
    return days;
  }, get goals() {
    return goals;
  }, habActive: function(x, k) {
    return habActive(x, k);
  }, longDate: longDate2, todayKey: todayKey2 });
  function campStats2(...a) {
    return CAMPSTATS.campStats(...a);
  }
  function avgA(...a) {
    return CAMPSTATS.avgA(...a);
  }
  function campReview(...a) {
    return CAMPSTATS.campReview(...a);
  }
  var SHEET_DEPS = {
    gid,
    editDay: editDay2,
    esc,
    dayKey: function() {
      return ui.dayKey;
    },
    goals: function() {
      return goals;
    },
    SPC: SPC2,
    doc: function() {
      return document;
    }
  };
  function edClose2() {
    return edClose(SHEET_DEPS);
  }
  function edOpen2(kind, id) {
    return edOpen(SHEET_DEPS, kind, id);
  }
  function edState2() {
    return edState();
  }
  var CAL_KEY = "yawmi.cal";
  var CAL = { granted: null, canWrite: false, cals: [], primary: "", ev: [], err: "", busy: false, loadedFor: "", asked: false, add: false, saving: false, dur: 60, pick: "", wEv: null, wState: "", wAt: 0 };
  try {
    CAL.pick = localStorage.getItem(CAL_KEY) || "";
  } catch (e) {
  }
  function calNative() {
    return !!window.YawmiCal;
  }
  function calPickSave(v) {
    CAL.pick = v || "";
    try {
      if (v) localStorage.setItem(CAL_KEY, v);
      else localStorage.removeItem(CAL_KEY);
    } catch (e) {
    }
  }
  var CAL_GRID = calGrid({ parse: parse2, key: key2, addDays: addDays2, monthWeeks: monthWeeks2, get ui() {
    return ui;
  }, hm, p2: p22, esc, feedLabel, get CAL() {
    return CAL;
  } });
  function calMs(k, hh, mm) {
    return CAL_GRID.calMs(k, hh, mm);
  }
  function calCells() {
    return CAL_GRID.calCells();
  }
  function calSpan(e) {
    return CAL_GRID.calSpan(e);
  }
  function calFor(k) {
    return CAL_GRID.calFor(k);
  }
  function calTime(e) {
    return CAL_GRID.calTime(e);
  }
  function calSub(e) {
    return CAL_GRID.calSub(e);
  }
  function calMeta(e) {
    return CAL_GRID.calMeta(e);
  }
  function calIsShared(c) {
    return CAL_GRID.calIsShared(c);
  }
  function calLabel(c) {
    return CAL_GRID.calLabel(c);
  }
  var APPTS = appointments({ get days() {
    return days;
  }, key: key2, commit, editDay: editDay2, calNative, get CAL() {
    return CAL;
  }, get ui() {
    return ui;
  }, render, toast, setTab, calEvOpen });
  function evRec(k, id) {
    return APPTS.evRec(k, id);
  }
  function evKey(x) {
    return APPTS.evKey(x);
  }
  function ownEvs(k) {
    return APPTS.ownEvs(k);
  }
  function evMarkDel(k, id) {
    return APPTS.evMarkDel(k, id);
  }
  function evReconcile() {
    return APPTS.evReconcile();
  }
  function evSave(k, rec) {
    return APPTS.evSave(k, rec);
  }
  function evDrop(k, id) {
    return APPTS.evDrop(k, id);
  }
  function apptNotify() {
    return APPTS.apptNotify();
  }
  function evOpenById(id) {
    return APPTS.evOpenById(id);
  }
  function icsParse2(t) {
    return icsParse(t);
  }
  function h322(s) {
    return h32(s);
  }
  function feedEvId2(fid, uid2, start) {
    return feedEvId(fid, uid2, start);
  }
  function feedHost2(url) {
    return feedHost(url);
  }
  function feedMoodleFix2(url) {
    return feedMoodleFix(url);
  }
  function feedErr2(e) {
    return feedErr(e);
  }
  function feedFetch2(url) {
    return feedFetch(url);
  }
  function feeds() {
    if (!Array.isArray(goals.feeds)) goals.feeds = [];
    return goals.feeds;
  }
  function feedById(id) {
    return feeds().filter(function(f) {
      return f && f.id === id;
    })[0] || null;
  }
  function feedLabel(id) {
    var f = feedById(id);
    return f ? f.name || "تقويم" : "";
  }
  var FEED_STORE = feedStore({ get days() {
    return days;
  }, get goals() {
    return goals;
  }, key: key2, editDay: editDay2, commit, render, toast, get ui() {
    return ui;
  }, icsParse: icsParse2, feedFetch: feedFetch2, feedMoodleFix: feedMoodleFix2, feedErr: feedErr2, feedEvId: feedEvId2, feedHost: feedHost2, feeds, feedById });
  function feedApply(fid, list) {
    return FEED_STORE.feedApply(fid, list);
  }
  function feedDrop(fid) {
    return FEED_STORE.feedDrop(fid);
  }
  function feedNew(url, name) {
    return FEED_STORE.feedNew(url, name);
  }
  function feedRefresh(fid, manual) {
    return FEED_STORE.feedRefresh(fid, manual);
  }
  function feedAddFromUrl(url) {
    return FEED_STORE.feedAddFromUrl(url);
  }
  function feedAddFromText(txt, name) {
    return FEED_STORE.feedAddFromText(txt, name);
  }
  function feedAuto() {
    return FEED_STORE.feedAuto();
  }
  var FEEDSVIEW = feedsPage({ feeds: function() {
    return feeds();
  }, esc, agoTxt: function(ms) {
    return agoTxt(ms);
  } });
  function feedsView() {
    return FEEDSVIEW.feedsView();
  }
  function calAll(k) {
    var out = [], byPid = {}, gone2 = {};
    (days[k] && days[k].evs || []).forEach(function(x) {
      if (x.del) {
        if (x.pid) gone2[String(x.pid)] = 1;
        return;
      }
      if (x.pid) byPid[String(x.pid)] = x;
    });
    calFor(k).forEach(function(e) {
      if (e.eventId && gone2[String(e.eventId)]) return;
      var r = e.eventId ? byPid[String(e.eventId)] : null;
      if (r) {
        e.recId = r.id;
        e.recDay = k;
      }
      out.push(e);
    });
    ownEvs(k).forEach(function(x) {
      var dup = false;
      out.forEach(function(e) {
        if (e.eventId && String(e.eventId) === String(x.pid || "-")) dup = true;
      });
      if (dup) return;
      out.push({ begin: +x.s, end: +x.e, title: x.t, allDay: false, cal: x.cal || "", calName: "", loc: x.loc || "", recId: x.id, recDay: k, eventId: x.pid || "", feed: x.feed || "", cat: x.cat || "" });
    });
    return out.sort(function(a, b) {
      return +a.begin - +b.begin;
    });
  }
  var PHONECAL = phoneCal({ get CAL() {
    return CAL;
  }, calNative, get ui() {
    return ui;
  }, calCells, calMs, evReconcile, render, get goals() {
    return goals;
  }, ptimes, PR: PR2, WRD: WRD2 });
  function calTarget() {
    return PHONECAL.calTarget();
  }
  function calEnsure() {
    return PHONECAL.calEnsure();
  }
  function calAsk() {
    return PHONECAL.calAsk();
  }
  function calUpStart() {
    return PHONECAL.calUpStart();
  }
  function calUpPush() {
    return PHONECAL.calUpPush();
  }
  function calOwnTimes(k) {
    return PHONECAL.calOwnTimes(k);
  }
  var CALPAGE = calendarPage({ get CAL() {
    return CAL;
  }, MONTHS: MONTHS2, WDS: WDS2, calAll, calCells, calEnsure, calAsk, syncState: function() {
    return { s: conn.s, t: conn.t, at: conn.at, lastUp: conn.lastUp };
  }, agoTxt, get calEvUI() {
    return calEvUI;
  }, set calEvUI(v) {
    calEvUI = v;
  }, calLabel, calMeta, calNative, calOwnTimes, calTarget, calTime, dayNum: dayNum2, daysIn: daysIn2, esc, evKey, evRec, feedLabel, feeds, examsLabel: function() {
    var n = exams().length;
    return n ? n + " امتحانات" : "";
  }, gid, key: key2, longDate: longDate2, monthOf: monthOf2, p2: p22, pf, todayKey: todayKey2, get ui() {
    return ui;
  } });
  function calView() {
    return CALPAGE.calView();
  }
  function calEvClose() {
    return CALPAGE.calEvClose();
  }
  function calEvFind(a) {
    return CALPAGE.calEvFind(a);
  }
  function calEvOpen(a, dur2) {
    return CALPAGE.calEvOpen(a, dur2);
  }
  var calEvUI = null;
  var SEARCH = search({ get days() {
    return days;
  }, esc, get goals() {
    return goals;
  }, longDate: longDate2, get moms() {
    return moms;
  }, get ui() {
    return ui;
  } });
  function sqNorm(...a) {
    return SEARCH.sqNorm(...a);
  }
  function searchHits(...a) {
    return SEARCH.searchHits(...a);
  }
  function searchBody(...a) {
    return SEARCH.searchBody(...a);
  }
  function searchView() {
    return SEARCH.searchView();
  }
  document.addEventListener("input", function(e) {
    var t = e.target;
    if (t && t.id === "sq") {
      ui.sq = t.value;
      var r = gid("sres");
      if (r) r.innerHTML = searchBody(t.value);
    }
  });
  var EXAM_LEVEL1_URL = "";
  function examDefaultUrl() {
    var C0 = window.Capacitor;
    if (C0 && C0.isNativePlatform && C0.isNativePlatform()) return location.origin + "/feeds/level1-exams.ics";
    return location.origin + "/yawmi/feeds/level1-exams.ics";
  }
  var EXAM_STORE = examsStore({
    get days() {
      return days;
    },
    get goals() {
      return goals;
    },
    key: key2,
    editDay: editDay2,
    commit,
    render,
    toast,
    get ui() {
      return ui;
    },
    icsParse: icsParse2,
    feedFetch: feedFetch2,
    feedErr: feedErr2,
    feedHost: feedHost2,
    feedDrop,
    feeds
  });
  function exams() {
    return EXAM_STORE.list();
  }
  function examsSync() {
    return EXAM_STORE.sync();
  }
  function examsImport(u) {
    return EXAM_STORE.importUrl(u);
  }
  function examsFileImport(name, txt) {
    var n = 0;
    try {
      n = EXAM_STORE.importFile(name, txt);
    } catch (e) {
      toast("مقدرتش أقرا الملف");
      return 0;
    }
    if (!n) {
      toast(EXAM_STORE.err() || "الملف مفيهوش امتحانات");
      render();
      return 0;
    }
    toast(n === 1 ? "امتحان واحد اتستورد" : n + " امتحانات اتستوردوا");
    render();
    return n;
  }
  function examsRefresh(m) {
    return EXAM_STORE.refresh(m);
  }
  function examsDrop() {
    return EXAM_STORE.drop();
  }
  function examsAuto() {
    return EXAM_STORE.auto();
  }
  var EXAMPAGE = examsPage({
    exams: function() {
      return exams();
    },
    link: function() {
      return EXAM_STORE.link();
    },
    at: function() {
      return EXAM_STORE.at();
    },
    err: function() {
      return EXAM_STORE.err();
    },
    get defaultUrl() {
      return examDefaultUrl();
    },
    nextExam: function(now) {
      return xNext(exams(), now);
    },
    daysTo: function(a, b) {
      return xDays(a, b);
    },
    esc,
    longDate: longDate2,
    wd: function(k) {
      return WDS2[wIdx2(k)];
    },
    todayKey: todayKey2,
    key: key2,
    p2: p22,
    agoTxt: function(ms) {
      return agoTxt(ms);
    },
    get ui() {
      return ui;
    }
  });
  function examsView() {
    return EXAMPAGE.examsView();
  }
  var USAGEV = usageView({ esc, gid, toast, window });
  function usageView2() {
    return USAGEV.usageView();
  }
  function usagePaint() {
    return USAGEV.paint();
  }
  function adminView() {
    return '<div class="asec">' + habsxView() + '</div><hr class="asep"><div class="asec">' + goalsView() + '</div><hr class="asep"><div class="asec">' + campView2() + "</div>";
  }
  var view = gid("view");
  var pillInit = false;
  var RENDERX = renderer({
    alarmPaint,
    campView: campView2,
    connView,
    dayView: dayView2,
    document,
    examsView,
    feedsView,
    gid,
    goalsView,
    habLeft: function(vis) {
      if (!vis) HABLOCK.lockNow();
      try {
        var SHOT = window.YawmiShot;
        if (typeof SHOT === "function") SHOT(!!vis);
      } catch (e) {
      }
    },
    adminView,
    habsxView,
    initScrollers,
    monthView: monthView2,
    get navCur() {
      return navCur;
    },
    set navCur(v) {
      navCur = v;
    },
    get navCurSig() {
      return navCurSig;
    },
    set navCurSig(v) {
      navCurSig = v;
    },
    get navHist() {
      return navHist;
    },
    set navHist(v) {
      navHist = v;
    },
    get pillInit() {
      return pillInit;
    },
    set pillInit(v) {
      pillInit = v;
    },
    reviewView,
    studyView,
    searchView,
    settingsView,
    wirdPage: wirdPageView,
    get softT() {
      return softT;
    },
    set softT(v) {
      softT = v;
    },
    get ui() {
      return ui;
    },
    view,
    get viewAnim() {
      return viewAnim;
    },
    set viewAnim(v) {
      viewAnim = v;
    },
    whereView,
    mapPaint,
    window,
    calView,
    sessionView,
    syncView,
    usageView: usageView2,
    usagePaint
  });
  function movePill(...a) {
    return RENDERX.movePill(...a);
  }
  function render(...a) {
    return RENDERX.render(...a);
  }
  function fadeIn(...a) {
    return RENDERX.fadeIn(...a);
  }
  function swap(...a) {
    return RENDERX.swap(...a);
  }
  function swapBack(...a) {
    return RENDERX.swapBack(...a);
  }
  function swapLite(...a) {
    return RENDERX.swapLite(...a);
  }
  function soft(...a) {
    return RENDERX.soft(...a);
  }
  function setTab(...a) {
    return RENDERX.setTab(...a);
  }
  HABLOCK.onReturn(function() {
    try {
      if (ui.tab === "habsx" || ui.tab === "admin" || ui.tab === "day" && (ui.dsub || "pray") === "habits" && !ui.page) render();
    } catch (e) {
    }
  });
  function navSnap(...a) {
    return RENDERX.navSnap(...a);
  }
  function navSig(...a) {
    return RENDERX.navSig(...a);
  }
  function navTrack(...a) {
    return RENDERX.navTrack(...a);
  }
  function navRestore(...a) {
    return RENDERX.navRestore(...a);
  }
  function closeMenu(...a) {
    return RENDERX.closeMenu(...a);
  }
  function alarmTxt(...a) {
    return RENDERX.alarmTxt(...a);
  }
  window.addEventListener("resize", function() {
    var p = gid("pill");
    if (p) {
      p.style.transition = "none";
      pillInit = false;
      movePill();
      void p.offsetWidth;
      p.style.transition = "";
    }
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function() {
    var p = gid("pill");
    if (p) {
      p.style.transition = "none";
      pillInit = false;
      movePill();
      void p.offsetWidth;
      p.style.transition = "";
    }
  });
  var viewAnim = null;
  var softT = null;
  var navHist = [], navCur = null, navCurSig = "";
  function backLayer() {
    if (gid("shareSheet")) return shareClose2;
    if (gid("cmdPage")) return cmdClose;
    var sheets = document.querySelectorAll("#calBox,#edBox");
    if (sheets.length) return sheets[sheets.length - 1].id === "calBox" ? calEvClose : edClose2;
    if (view.querySelector(".lightbox")) return function() {
      A_.momclose();
    };
    var menu = gid("menuP");
    if (menu && !menu.hidden) return closeMenu;
    if (ui.tab === "review" && ui.eMom) return function() {
      A_.emback();
    };
    if (ui.tkMenu && view.querySelector('[data-act="tkmenu"][aria-expanded="true"]')) return function() {
      ui.tkMenu = null;
      render();
    };
    if (ui.wrOpen && gid("wrW")) return function() {
      A_.wrcancel();
    };
    if (ui.tab === "cal" && CAL.add && gid("caT")) return function() {
      CAL.add = false;
      ui.calPick = false;
      render();
    };
    if (ui.tab === "exams" && ui.xAdd) return function() {
      A_.xaddclose();
    };
    return null;
  }
  function backAtHome() {
    return ui.tab === "day" && !ui.page && (ui.dsub || "pray") === "pray" && ui.dayKey === todayKey2();
  }
  function backOneStep() {
    var close = backLayer();
    if (close) {
      close();
      return true;
    }
    if (navRestore()) return true;
    if (!backAtHome()) {
      navCur = null;
      ui.dsub = "pray";
      ui.dayKey = todayKey2();
      setTab("day");
      return true;
    }
    return false;
  }
  var backEntryKey = "yawmiBackEntry";
  var backOnGuard = ((_a = history.state) == null ? void 0 : _a[backEntryKey]) === "guard", backDroppingGuard = false;
  function syncBackEntry() {
    if (backDroppingGuard) return;
    var needed = !!(backLayer() || navHist.length || !backAtHome());
    try {
      if (needed === backOnGuard) return;
      if (needed) {
        history.replaceState({ ...history.state, [backEntryKey]: "base" }, "");
        history.pushState({ ...history.state, [backEntryKey]: "guard" }, "");
        backOnGuard = true;
      } else {
        backDroppingGuard = true;
        history.back();
      }
    } catch (e) {
      backDroppingGuard = false;
    }
  }
  window.addEventListener("popstate", function(e) {
    var _a2, _b;
    var wasGuard = backOnGuard, cleanup = backDroppingGuard;
    backOnGuard = ((_a2 = e.state) == null ? void 0 : _a2[backEntryKey]) === "guard";
    backDroppingGuard = false;
    if (wasGuard && ((_b = e.state) == null ? void 0 : _b[backEntryKey]) === "base" && !cleanup) backOneStep();
    syncBackEntry();
  });
  window.yawmiBack = function() {
    var used = backOneStep();
    syncBackEntry();
    return used;
  };
  var backObserver = new MutationObserver(syncBackEntry);
  backObserver.observe(document.body, { childList: true });
  backObserver.observe(view, { childList: true });
  backObserver.observe(gid("menuP"), { attributes: true, attributeFilter: ["hidden"] });
  function alarmPaint() {
    var b = gid("alarmBody");
    if (!b) return;
    if (!window.yawmiAlarmState) {
      b.textContent = "المنبه شغال في تطبيق الأندرويد بس";
      return;
    }
    window.yawmiAlarmState().then(function(st2) {
      var el = gid("alarmBody");
      if (!el) return;
      if (!st2) {
        el.textContent = "مش قادر أقرأ حالة المنبه";
        return;
      }
      var out = [];
      out.push(st2.armed ? "مسلّح: " + st2.armed + " تنبيه" + (st2.next ? " · أقربها " + alarmTxt(st2.next) + (st2.nextTitle ? " — " + st2.nextTitle : "") : "") : "مفيش ولا تنبيه مسلّح دلوقتي");
      out.push(st2.fullScreen ? "الشاشة الكاملة: مسموحة" : "الشاشة الكاملة: مقفولة، افتح الإعدادات وفعّلها");
      out.push(st2.exact ? "التنبيه في الميعاد بالظبط: مسموح" : "التنبيه في الميعاد بالظبط: مش مسموح");
      if (st2.lastFire) out.push("آخر تنبيه اتضرب: " + alarmTxt(st2.lastFire) + (st2.lastTitle ? " — " + st2.lastTitle : ""));
      el.textContent = out.join(" · ");
    }).catch(function() {
    });
  }
  window.yawmiAlarmPaint = alarmPaint;
  var CAMP_ACTIONS = campActions({ campInfo: campInfo2, campProg: campProg2, campSum: campSum2, cmSave, commit, get days() {
    return days;
  }, dr, gid, get goals() {
    return goals;
  }, habLv, hfCap, numval, queue, render, toast, todayKey: todayKey2, get ui() {
    return ui;
  }, uid, val });
  var DAY_ACTIONS = actionsFor({ editDay: editDay2, commit, todayKey: todayKey2, get ui() {
    return ui;
  } });
  var CAL_ACTIONS = calActions({
    get ui() {
      return ui;
    },
    CAL,
    render,
    monthOf: monthOf2,
    todayKey: todayKey2,
    calAsk,
    calNative,
    val,
    gid,
    toast,
    parse: parse2,
    calTarget,
    calPickSave,
    evSave,
    key: key2,
    uid,
    apptNotify,
    setTab,
    get YawmiCal() {
      return window.YawmiCal;
    }
  });
  function val(id) {
    var el = gid(id);
    return el ? el.value : "";
  }
  var A_ = {};
  Object.assign(A_, {
    mpprev: function() {
      WHERE.mpGo(-7);
    },
    mpnext: function() {
      WHERE.mpGo(7);
    },
    mpcol: function(a) {
      WHERE.mpCol(a);
    },
    mpsz: function(a) {
      WHERE.mpSize(a);
    },
    mpe: function() {
      WHERE.mpEraser();
    },
    mpundo: function() {
      WHERE.mpUndo();
    },
    mpclear: function() {
      WHERE.mpClear();
    }
  });
  Object.assign(A_, CAL_ACTIONS);
  Object.assign(A_, {
    usageopen: function() {
      return USAGEV.openSettings();
    },
    usagerefresh: function() {
      return USAGEV.paint();
    }
  });
  var RIDE_ACTIONS = rideActions({
    st,
    TRIP,
    get ui() {
      return ui;
    },
    get days() {
      return days;
    },
    commit,
    toast,
    tripSave,
    tripWatch,
    tripEnd,
    tripZeroWhy,
    tripStop,
    finishRide,
    numval,
    gid,
    val,
    rideCheck: function(km, mins) {
      return rideCheck(km, mins);
    },
    editDay: function(k) {
      return editDay(k);
    },
    uid,
    r2,
    hrs,
    num,
    speed,
    hm,
    longDate: longDate2,
    undoDay,
    get YawmiMap() {
      return window.YawmiMap;
    },
    get YawmiTrip() {
      return window.YawmiTrip;
    }
  });
  Object.assign(A_, RIDE_ACTIONS);
  var LIST_ACTIONS = listActions({
    get days() {
      return days;
    },
    addDays: addDays2,
    carryMove,
    commit,
    editDay: editDay2,
    gid,
    glowC,
    get goals() {
      return goals;
    },
    p2: p22,
    toast,
    todayKey: todayKey2,
    get ui() {
      return ui;
    },
    uid,
    undoDay,
    val
  });
  Object.assign(A_, LIST_ACTIONS);
  var SPEND_ACTIONS = spendActions({
    commit,
    editDay: editDay2,
    gid,
    num,
    numval,
    p2: p22,
    r2,
    render,
    toast,
    get ui() {
      return ui;
    },
    uid,
    undoDay,
    val
  });
  Object.assign(A_, SPEND_ACTIONS);
  var NAV_ACTIONS = navActions({
    A_,
    SHARE_SEC: SHARE_SEC2,
    get SHARE_ON() {
      return SHARE_ON2;
    },
    set SHARE_ON(v) {
      SHARE_ON2 = v;
    },
    addDays: addDays2,
    gid,
    render,
    setTab,
    shareClose: shareClose2,
    shareDraw: shareDraw2,
    shareGo: shareGo2,
    shareOpen: shareOpen2,
    todayKey: todayKey2,
    get ui() {
      return ui;
    },
    weekStart: weekStart2
  });
  Object.assign(A_, NAV_ACTIONS);
  var SLEEP_ACTIONS = sleepActions({
    commit,
    editDay: editDay2,
    openSleep,
    parse: parse2,
    toast,
    todayKey: todayKey2,
    get ui() {
      return ui;
    },
    uid,
    undoDay,
    val
  });
  Object.assign(A_, SLEEP_ACTIONS);
  var CALEV_ACTIONS = calEvActions({
    evMarkDel,
    CAL,
    get days() {
      return days;
    },
    apptNotify,
    calEvClose,
    calEvOpen,
    get calEvUI() {
      return calEvUI;
    },
    evDrop,
    evSave,
    key: key2,
    parse: parse2,
    render,
    toast,
    get ui() {
      return ui;
    },
    val
  });
  Object.assign(A_, CALEV_ACTIONS);
  var MOMENTS_ACTIONS = momentsActions({
    commitMom,
    delAsset,
    gid,
    imgDel,
    imgGet,
    imgPut,
    p2: p22,
    pumpUp,
    render,
    swap,
    toast,
    get ui() {
      return ui;
    },
    uid,
    get upQ() {
      return upQ;
    },
    val,
    get moms() {
      return moms;
    },
    get gone() {
      return gone;
    }
  });
  Object.assign(A_, MOMENTS_ACTIONS);
  var SETTINGS_ACTIONS = settingsActions({
    alarmPaint,
    collectPhotos,
    commit,
    firebase,
    flushAll,
    forgetLock: function() {
      HABLOCK.forget();
    },
    gid,
    get goals() {
      return goals;
    },
    location,
    pending,
    setStatus,
    get st() {
      return st;
    },
    toast,
    todayKey: todayKey2,
    uid,
    val,
    get moms() {
      return moms;
    },
    get days() {
      return days;
    }
  });
  Object.assign(A_, SETTINGS_ACTIONS);
  var HABLOCK_ACTIONS = habLockActions({ gid, lock: HABLOCK, render, toast, val });
  Object.assign(A_, HABLOCK_ACTIONS);
  var FEEDS_ACTIONS = feedsActions({
    feedAddFromUrl,
    feedAddFromText,
    feedById,
    feedDrop,
    feedRefresh,
    render,
    toast,
    val
  });
  Object.assign(A_, FEEDS_ACTIONS);
  var EXAMS_ACTIONS = examsActions({
    exams: EXAM_STORE,
    get ui() {
      return ui;
    },
    val,
    gid,
    toast,
    render,
    todayKey: todayKey2,
    parse: parse2,
    uid
  });
  Object.assign(A_, EXAMS_ACTIONS);
  var WIRD_ACTIONS = wirdActions({
    commit,
    gid,
    get goals() {
      return goals;
    },
    render,
    swap,
    toast,
    todayKey: todayKey2,
    get ui() {
      return ui;
    },
    uid,
    val,
    weekStart: weekStart2
  });
  Object.assign(A_, WIRD_ACTIONS);
  var PERIOD_ACTIONS = periodActions({
    shiftAnchor,
    gShift,
    soft,
    swapLite,
    commit,
    get goals() {
      return goals;
    },
    p2: p22,
    render,
    setTab,
    back: backOneStep,
    toast,
    todayKey: todayKey2,
    get ui() {
      return ui;
    }
  });
  Object.assign(A_, PERIOD_ACTIONS);
  var SHEET_ACTIONS = sheetActions({
    rideCheck,
    commit,
    edClose: edClose2,
    edOpen: edOpen2,
    edState: function() {
      return edState2();
    },
    editDay: editDay2,
    get goals() {
      return goals;
    },
    num,
    numval,
    r2,
    render,
    setTab,
    swap,
    toast,
    todayKey: todayKey2,
    get ui() {
      return ui;
    },
    uid,
    undoDay,
    val
  });
  Object.assign(A_, SHEET_ACTIONS);
  var CMD_ACTIONS = cmdActions({
    get CMDHITS() {
      return CMDHITS;
    },
    get CMDUNDO() {
      return CMDUNDO;
    },
    set CMDUNDO(v) {
      CMDUNDO = v;
    },
    cmdLogAdd: cmdLogAdd2,
    cmdDrawLog: cmdDrawLog2,
    cmdNoteOnce,
    cmdClear,
    cmdClose,
    cmdOpen,
    cmdRunPlan,
    cmdSend,
    cmdVoice: cmdVoice2,
    render,
    swap,
    get ui() {
      return ui;
    }
  });
  Object.assign(A_, CMD_ACTIONS);
  Object.keys(DAY_ACTIONS).forEach(function(k) {
    A_[k] = DAY_ACTIONS[k];
  });
  Object.keys(CAMP_ACTIONS).forEach(function(k) {
    A_[k] = CAMP_ACTIONS[k];
  });
  function importBackup(txt) {
    var o;
    try {
      o = JSON.parse(txt);
    } catch (e) {
      toast("الملف مش نسخة صالحة");
      return;
    }
    if (!o || typeof o !== "object" || o.app !== "yawmi" || !o.days || typeof o.days !== "object") {
      toast("الملف مش نسخة من الإدارة");
      return;
    }
    var nd = 0, nm = 0, ng = 0;
    Object.keys(o.days).forEach(function(k) {
      if (typeof k !== "string" || k.length > 12) return;
      var b = norm2(o.days[k]), l = days[k];
      if (!l || b.u > l.u) {
        days[k] = b;
        ver[k] = (ver[k] || 0) + 1;
        dirty[k] = true;
        queue(k);
        nd++;
      }
    });
    if (o.goals && typeof o.goals === "object" && (+o.goals.u || 0) > (goals.u || 0)) {
      goals = Object.assign({ pray: 5, taskRate: 80 }, o.goals);
      ver.goals = (ver.goals || 0) + 1;
      dirty.goals = true;
      queue("goals");
      ng = 1;
    }
    if (o.moments && typeof o.moments === "object") Object.keys(o.moments).forEach(function(i) {
      var b = normMom2(o.moments[i], i), l = moms[b.id];
      if (!l || b.u > l.u) {
        var ph = o.photos && o.photos[b.id];
        if (typeof ph === "string" && ph.indexOf("data:image/") === 0) {
          imgPut(b.id, ph);
          if (!(l && l.aid === b.aid)) {
            b.aid = null;
            upQ.push(b.id);
          }
        }
        moms[b.id] = b;
        delete gone[b.id];
        var mk = "m:" + b.id;
        pumpUp();
        ver[mk] = (ver[mk] || 0) + 1;
        dirty[mk] = true;
        queue(mk);
        nm++;
      }
    });
    saveLocal2();
    render();
    toast(nd || nm || ng ? "اتستورد " + nd + " يوم و " + nm + " لحظة" : "مفيش جديد في النسخة");
  }
  document.addEventListener("change", function(e) {
    var f = e.target;
    if (f && f.id === "themeL") {
      window.__yawmiTheme(f.value);
      return;
    }
    if (f && f.id === "impF" && f.files && f.files[0]) {
      var fr = new FileReader();
      fr.onerror = function() {
        toast("تعذّرت قراءة الملف");
      };
      fr.onload = function() {
        importBackup(String(fr.result));
      };
      fr.readAsText(f.files[0]);
      f.value = "";
    }
  });
  var DELS = { deltask: 1, delnote: 1, delbike: 1, delspend: 1, delmom: 1, delglow: 1 };
  document.addEventListener("click", function(e) {
    var t = tgt(e).closest("[data-act]");
    if (t && DELS[t.getAttribute("data-act")] && !t.classList.contains("arm")) {
      t.classList.add("arm");
      t.setAttribute("data-old", t.textContent);
      t.textContent = "احذف";
      setTimeout(function() {
        if (t.classList.contains("arm")) {
          t.classList.remove("arm");
          t.textContent = t.getAttribute("data-old") || "×";
        }
      }, 3e3);
      return;
    }
    if (t) {
      var f = A_[t.getAttribute("data-act")];
      if (f) {
        try {
          f(t.getAttribute("data-arg"), t);
        } catch (err) {
          var nm = t.getAttribute("data-act");
          try {
            console.error('[yawmi] action "' + nm + '" failed', err);
          } catch (x) {
          }
          toast("«" + nm + "»: " + (err && (err.message || err) || "خطأ"));
          try {
            render();
          } catch (x) {
          }
        }
      }
      return;
    }
    var st2 = tgt(e).closest("[data-step]");
    if (st2) {
      var sw = st2.closest(".pcw");
      if (sw) {
        var sc = CH[sw.getAttribute("data-ch")];
        if (sc) {
          var ni = (ui.cs[sw.getAttribute("data-ch")] || 0) + +st2.getAttribute("data-step");
          if (ni >= 0 && ni < sc.items.length) {
            pickBar(sw, ni);
            revealBar(sw, ni);
          }
        }
      }
      return;
    }
    var pk = tgt(e).closest("[data-pick]");
    if (pk) {
      var pw = pk.closest(".pcw");
      if (pw) {
        var pi = +pk.getAttribute("data-pick");
        pickBar(pw, pi);
        revealBar(pw, pi);
      }
      return;
    }
  });
  function revealBar(w, i) {
    var sc = w.querySelector(".pcs"), c = CH[w.getAttribute("data-ch")];
    if (!sc || !c) return;
    var max = sc.scrollWidth - sc.clientWidth;
    if (max <= 2) return;
    var x = c.W - c.pr - c.slot * (i + 0.5), l = x - sc.scrollLeft, m = c.slot * 1.5, t = null;
    if (l < m) t = x - m;
    else if (l > sc.clientWidth - m) t = x - (sc.clientWidth - m);
    if (t === null) return;
    t = Math.max(0, Math.min(max, t));
    if (Math.abs(t - sc.scrollLeft) < 1) return;
    sc.scrollTo({ left: t, behavior: "smooth" });
  }
  function initScrollers() {
    Array.prototype.forEach.call(document.querySelectorAll(".pcs"), function(sc) {
      var id = sc.getAttribute("data-sc"), w = sc.closest(".pcw"), sl = w && w.querySelector(".pc-sl"), c = CH[id];
      if (!sl || !c) return;
      var max = sc.scrollWidth - sc.clientWidth;
      if (max <= 2) {
        sl.style.display = "none";
        return;
      }
      var sel = ui.cs[id] != null ? ui.cs[id] : 0;
      sc.scrollLeft = Math.max(0, Math.min(max, c.W - c.pr - c.slot * (sel + 0.5) - sc.clientWidth / 2));
      sl.style.setProperty("--tw", Math.max(40, Math.round(sl.clientWidth * sc.clientWidth / sc.scrollWidth)) + "px");
      function sync2() {
        sl.value = Math.round(sc.scrollLeft / max * 1e3);
      }
      w._sync = sync2;
      sync2();
      var sd = false;
      sl.addEventListener("pointerdown", function() {
        sd = true;
      });
      sl.addEventListener("pointerup", function() {
        sd = false;
      });
      sl.addEventListener("pointercancel", function() {
        sd = false;
      });
      sc.addEventListener("scroll", function() {
        if (!sd) sync2();
      });
      sl.addEventListener("input", function() {
        sc.scrollLeft = sl.value / 1e3 * max;
      });
    });
  }
  (function() {
    var d = null;
    document.addEventListener("pointerdown", function(e) {
      var svg = tgt(e).closest && tgt(e).closest(".pcw svg");
      if (!svg) return;
      var w = svg.closest(".pcw"), id = w.getAttribute("data-ch");
      d = { svg, w, id, x: e.clientX, i: ui.cs[id] || 0, moved: false, pid: e.pointerId };
    });
    document.addEventListener("pointermove", function(e) {
      if (!d) return;
      var c = CH[d.id];
      if (!c) return;
      var dx = e.clientX - d.x;
      if (!d.moved) {
        if (Math.abs(dx) < 6) return;
        d.moved = true;
        try {
          d.svg.setPointerCapture(d.pid);
        } catch (x) {
        }
      }
      var r = d.svg.getBoundingClientRect(), vdx = dx / r.width * c.W, i = d.i - Math.round(vdx / c.slot);
      i = Math.max(0, Math.min(c.items.length - 1, i));
      pickBar(d.w, i);
      revealBar(d.w, i);
    });
    function end() {
      if (d && d.moved) window._pcMoved = Date.now();
      d = null;
    }
    document.addEventListener("pointerup", end);
    document.addEventListener("pointercancel", end);
    document.addEventListener("click", function(e) {
      if (Date.now() - (window._pcMoved || 0) < 350 && tgt(e).closest && tgt(e).closest(".pcw svg")) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
  })();
  document.addEventListener("mousedown", function(e) {
    var b = tgt(e).closest && tgt(e).closest('[data-act="saveride"],[data-act="addtask"],[data-act="addnote"]');
    if (b) e.preventDefault();
  });
  document.addEventListener("keydown", function(e) {
    var ta = tgt(e).tagName === "TEXTAREA";
    if (e.key === "Enter" && (ta ? e.ctrlKey || e.metaKey : !e.shiftKey)) {
      var a = tgt(e).getAttribute && tgt(e).getAttribute("data-enter");
      if (a && A_[a]) {
        e.preventDefault();
        try {
          A_[a]();
        } catch (err) {
          try {
            console.error('[yawmi] action "' + a + '" failed', err);
          } catch (x) {
          }
          toast("«" + a + "»: " + (err && (err.message || err) || "خطأ"));
        }
      }
    }
  });
  document.addEventListener("change", function(e) {
    var el = e.target;
    if (!el || el.id !== "momImg" && el.id !== "momCam") return;
    var f = el.files && el.files[0];
    try {
      el.value = "";
    } catch (x) {
    }
    if (!f) return;
    readImg2(f, function(r) {
      if (!r) {
        toast("مقدرتش أقرأ الصورة");
        return;
      }
      ui.momImg = r.t;
      ui.momFull = r.f;
      ui.momFullOf = r.t;
      render();
    });
  });
  function growMom() {
    var t = gid("momTx");
    if (!t) return;
    t.style.height = "auto";
    t.style.height = Math.min(t.scrollHeight + 2, 260) + "px";
  }
  document.addEventListener("input", function(e) {
    var t = e.target;
    if (!t) return;
    if (t.id === "wrW") ui.wrW = t.value;
    else if (t.id === "wrN") ui.wrN = t.value;
    if (t.id && t.id.indexOf("mpTx-") === 0) {
      t.style.height = "auto";
      t.style.height = Math.min(t.scrollHeight + 2, 460) + "px";
      WHERE.mpText(t.id.slice(5), t.value);
    }
    if (t.id === "momTx") growMom();
    else if (t.id === "tkTx" || t.id === "ntTx") {
      t.style.height = "auto";
      t.style.height = Math.min(t.scrollHeight + 2, 160) + "px";
    }
  });
  document.addEventListener("change", function(e) {
    var t = e.target;
    if (t && t.id === "cmRt" && goals.camp) {
      goals.camp.r = t.value || null;
      commit("goals");
    }
  });
  document.addEventListener("change", function(e) {
    var t = e.target;
    if (!t || t.id !== "caC" || !t.value) return;
    calPickSave(t.value);
    ui.calPick = false;
    render();
  });
  document.addEventListener("change", function(e) {
    var t = e.target;
    if (!t || !t.getAttribute || t.getAttribute("data-wr") === null) return;
    var key3 = t.getAttribute("data-wr"), v = String(t.value || "").trim();
    if (!goals.wr || typeof goals.wr !== "object") goals.wr = {};
    if (/^\d{1,2}:\d{2}$/.test(v)) goals.wr[key3] = remPad2(v);
    else delete goals.wr[key3];
    goals.u = Date.now();
    saveLocal2();
    queue("goals");
    syncRem();
    if (t.classList) t.classList.toggle("has", !!goals.wr[key3]);
  });
  var goalTimer = null;
  document.addEventListener("input", function(e) {
    var g = tgt(e).getAttribute && tgt(e).getAttribute("data-goal");
    if (!g) return;
    var v = parseFloat(digits(tgt(e).value));
    if (!(v > 0)) return;
    var cap = g === "pray" ? 5 : 100;
    if (v > cap) {
      v = cap;
      tgt(e).value = v;
      toast("أعلى قيمة " + cap + (g === "pray" ? "" : "%"));
    }
    setGoal(g, v);
    render();
    clearTimeout(goalTimer);
    goalTimer = setTimeout(function() {
      ver.goals = (ver.goals || 0) + 1;
      dirty.goals = true;
      queue("goals");
    }, 500);
  });
  var rz = null;
  window.addEventListener("resize", function() {
    clearTimeout(rz);
    rz = setTimeout(function() {
      if (ui.tab === "review") render();
    }, 150);
  });
  window.addEventListener("hashchange", function() {
    var h = location.hash.slice(1);
    if (["day", "month", "review", "goals"].indexOf(h) >= 0 && h !== ui.tab) {
      ui.tab = h;
      render();
    }
  });
  document.addEventListener("pointerdown", function(e) {
    var b = tgt(e).closest && tgt(e).closest("button,[data-act]");
    if (b && !b.disabled) hap(6);
  }, { passive: true });
  (function() {
    var y0 = null, dy = 0;
    function lbEls() {
      var lb = document.querySelector(".lightbox");
      return lb ? [lb, lb.querySelector("img")] : null;
    }
    document.addEventListener("touchstart", function(e) {
      y0 = tgt(e).closest && tgt(e).closest(".lightbox") && e.touches.length === 1 ? e.touches[0].clientY : null;
      dy = 0;
    }, { passive: true });
    document.addEventListener("touchmove", function(e) {
      if (y0 == null) return;
      var l = lbEls();
      if (!l) return;
      dy = e.touches[0].clientY - y0;
      if (l[1]) l[1].style.transform = "translateY(" + dy + "px)";
      l[0].style.background = "rgba(0,0,0," + 0.9 * (1 - Math.min(1, Math.abs(dy) / 400)) + ")";
    }, { passive: true });
    document.addEventListener("touchend", function() {
      if (y0 == null) return;
      y0 = null;
      var l = lbEls();
      if (Math.abs(dy) > 100) {
        A_.momclose();
      } else if (l) {
        if (l[1]) l[1].style.transform = "";
        l[0].style.background = "";
      }
      dy = 0;
    });
  })();
  var lastToday = todayKey2();
  function rollover() {
    var nk = todayKey2();
    if (nk === lastToday) return;
    var old = lastToday;
    lastToday = nk;
    if (ui.dayKey === old) ui.dayKey = nk;
    if (ui.eAnchor === old) ui.eAnchor = nk;
    if (ui.gAnchor === old) ui.gAnchor = nk;
    var n = /* @__PURE__ */ new Date();
    if (ui.mY === +old.slice(0, 4) && ui.mM === monthOf2(old)) {
      ui.mY = n.getFullYear();
      ui.mM = n.getMonth();
    }
    var tl = gid("todayLabel");
    if (tl) tl.textContent = WD2[wIdx2(nk)] + " " + n.getDate() + " " + MONTHS2[n.getMonth()];
    render();
  }
  document.addEventListener("visibilitychange", function() {
    if (!document.hidden) rollover();
  });
  window.addEventListener("focus", rollover);
  setInterval(rollover, 3e4);
  document.addEventListener("click", function(e) {
    var m = gid("menuP");
    if (m && !m.hidden && !tgt(e).closest(".mwrap")) {
      m.hidden = true;
      gid("menuB").setAttribute("aria-expanded", "false");
    }
  });
  setInterval(function() {
    var e = gid("nxP");
    if (e) {
      var h = nextP(ui.dayKey, ptimes(ui.dayKey));
      if (h) e.outerHTML = h;
    }
  }, 2e4);
  function rideCheck(km, mins) {
    if (km > 500) return "المسافة كبيرة أوي (أكتر من 500 كم)، راجعها";
    if (mins > 1440) return "الوقت أكتر من 24 ساعة، راجعه";
    if (mins > 0 && km / (mins / 60) > 80) return "السرعة مش منطقية (" + num(km / (mins / 60)) + " كم/س)، راجع المسافة أو الوقت";
    return "";
  }
  (function() {
    var t = document.querySelector(".top");
    if (!t) return;
    function f() {
      document.documentElement.style.setProperty("--topH", t.offsetHeight + "px");
    }
    f();
    if (window.ResizeObserver) new ResizeObserver(f).observe(t);
    window.addEventListener("resize", f);
  })();
  function addVerLine() {
    var menu = gid("menuP");
    if (!menu) return;
    var d = menu.querySelector("[data-yawmi-version]");
    if (!d) {
      d = document.createElement("div");
      d.className = "verline";
      d.setAttribute("data-yawmi-version", "1");
      menu.appendChild(d);
    }
    if (d.getAttribute("data-native") === "1" || d.textContent) return;
    d.textContent = "الإصدار " + APP_VER.name;
  }
  window.YawmiApp = { remItems, ptimes, getDay: getDay2, addDays: addDays2, todayKey: todayKey2, hhmm: hhmm2, remPad: remPad2, remPassed: remPassed2, PR: PR2, WRD: WRD2, goals: function() {
    return goals;
  }, days: function() {
    return days;
  }, st: function() {
    return st;
  }, cal: function() {
    return CAL;
  }, bikeStats, agg, weekStart: weekStart2, prayN, rideW, startRide: function() {
    A_.startride();
  }, wgo: function(a) {
    return A_.wgo(a);
  }, openEv: evOpenById };
  document.addEventListener("change", function(e) {
    var el = e.target;
    if (el && el.id === "xFile" && el.files && el.files.length) {
      var xf = el.files[0], xr = new FileReader();
      xr.onload = function() {
        examsFileImport(xf.name, String(xr.result || ""));
        try {
          el.value = "";
        } catch (e2) {
        }
      };
      xr.onerror = function() {
        toast("مقدرتش أقرا الملف");
      };
      xr.readAsText(xf);
      return;
    }
    if (!el || el.id !== "fFile" || !el.files || !el.files.length) return;
    var file = el.files[0], fr = new FileReader();
    fr.onload = function() {
      feedAddFromText(String(fr.result || ""), (file.name || "").replace(/\.ics$/i, "") || "ملف مستورد");
    };
    fr.onerror = function() {
      toast("مقدرتش أقرا الملف");
    };
    fr.readAsText(file);
  });
  var CMDPEND = null, CMDLAST = null, CMDSLEARN = null, CMDNOTE = null, CMDSENT = "", CMDASK = null;
  var CMDLEARN = {};
  try {
    CMDLEARN = JSON.parse(localStorage.getItem("yawmi.cmdlearn") || "{}") || {};
  } catch (e) {
    CMDLEARN = {};
  }
  var CMDLEARN_ON = false;
  var LEARN_DEPS = {
    get learn() {
      return CMDLEARN;
    },
    set learn(v) {
      CMDLEARN = v;
    },
    get on() {
      return CMDLEARN_ON;
    }
  };
  function cmdNorm2(s) {
    return cmdNorm(s);
  }
  function cmdLearnGet2(s) {
    return cmdLearnGet(LEARN_DEPS, s);
  }
  function cmdLearnList2() {
    return cmdLearnList(LEARN_DEPS);
  }
  function cmdLearnSave() {
    try {
      localStorage.setItem("yawmi.cmdlearn", JSON.stringify(CMDLEARN));
    } catch (e) {
    }
  }
  function cmdLearnDel(key3) {
    if (CMDLEARN[key3]) {
      delete CMDLEARN[key3];
      cmdLearnSave();
    }
  }
  var CMD_NUMW2 = CMD_NUMW, CMD_SECS2 = CMD_SECS, CMD_SECNAME2 = CMD_SECNAME, CMD_WDS2 = CMD_WDS;
  var cmdNumConvert2 = cmdNumConvert, cmdLoose2 = cmdLoose, cmdRe2 = cmdRe, cmdCat2 = cmdCat, cmdStripRaw2 = cmdStripRaw;
  var HOURS = hours({ get CMDLOG() {
    return typeof CMDLOG !== "undefined" ? CMDLOG : [];
  }, cmdSaveLog: function() {
    if (typeof cmdSaveLog2 === "function") cmdSaveLog2();
  }, addDays: addDays2 });
  function cmdHourSave(...a) {
    return HOURS.cmdHourSave(...a);
  }
  function cmdHourList(...a) {
    return HOURS.cmdHourList(...a);
  }
  function cmdHourDel(...a) {
    return HOURS.cmdHourDel(...a);
  }
  function cmdHourClear(...a) {
    return HOURS.cmdHourClear(...a);
  }
  function cmdHourName(...a) {
    return HOURS.cmdHourName(...a);
  }
  function cmdPerWord(...a) {
    return HOURS.cmdPerWord(...a);
  }
  function cmdHourLearn(...a) {
    return HOURS.cmdHourLearn(...a);
  }
  function cmdHourFix(...a) {
    return HOURS.cmdHourFix(...a);
  }
  function cmdNoteOnce(...a) {
    return HOURS.cmdNoteOnce(...a);
  }
  function cmdDays(...a) {
    return FIND.cmdDays(...a);
  }
  function cmdDayPhrase(...a) {
    return FIND.cmdDayPhrase(...a);
  }
  function cmdNoun(...a) {
    return FIND.cmdNoun(...a);
  }
  var FIND = find({ getDay: getDay2, cmdNorm: function(x) {
    return cmdNorm2(x);
  }, cmdDays: function() {
    return FIND.cmdDays();
  }, get days() {
    return days;
  }, addDays: addDays2, todayKey: todayKey2, get cmdDayWord() {
    return cmdDayWord2;
  }, get cmdDateTxt() {
    return cmdDateTxt2;
  } });
  function cmdFind(kind, q, dayHint) {
    return FIND.cmdFind(kind, q, dayHint);
  }
  function cmdPick(list) {
    return FIND.cmdPick(list);
  }
  var PLANW = planWords({ CMD_SECNAME: CMD_SECNAME2, get cmdClockTxt() {
    return cmdClockTxt2;
  }, get cmdClockWords() {
    return cmdClockWords2;
  }, cmdDayPhrase: function(k) {
    return cmdDayPhrase(k);
  }, get cmdDigits() {
    return cmdDigits2;
  }, cmdNoun: function(k) {
    return cmdNoun(k);
  }, get cmdTimeFromMs() {
    return cmdTimeFromMs2;
  }, get cmdTimeFromR() {
    return cmdTimeFromR2;
  }, getDay: getDay2 });
  function cmdItemWords(...a) {
    return PLANW.cmdItemWords(...a);
  }
  function cmdHourHit(...a) {
    return PLANW.cmdHourHit(...a);
  }
  function cmdPlanWords(...a) {
    return PLANW.cmdPlanWords(...a);
  }
  function cmdDoneWords(...a) {
    return PLANW.cmdDoneWords(...a);
  }
  function cmdSharedDay(...a) {
    return PLANW.cmdSharedDay(...a);
  }
  function cmdMultiAsk(...a) {
    return PLANW.cmdMultiAsk(...a);
  }
  var cmdDigits2 = cmdDigits, cmdClockTxt2 = cmdClockTxt, cmdDateTxt2 = cmdDateTxt;
  function cmdDayWord2(k) {
    return cmdDayWord(k, todayKey2());
  }
  var cmdClockWords2 = cmdClockWords, cmdTimeFromR2 = cmdTimeFromR, cmdTimeFromMs2 = cmdTimeFromMs;
  function cmdWhenTxt2(p) {
    return cmdWhenTxt(p, todayKey2());
  }
  var CMDNAV = {
    tasks: function() {
      ui.dayKey = todayKey2();
      setTab("day");
      A_.openpage("tasks");
    },
    notes: function() {
      ui.dayKey = todayKey2();
      setTab("day");
      A_.openpage("notes");
    },
    spend: function() {
      A_.gospend();
    },
    fun: function() {
      A_.gofun();
    },
    cal: function() {
      setTab("cal");
    },
    habits: function() {
      ui.dayKey = todayKey2();
      setTab("day");
      A_.dsub("habits");
    },
    pray: function() {
      ui.dayKey = todayKey2();
      setTab("day");
      A_.dsub("pray");
    },
    week: function() {
      A_.wgo("week");
    },
    moments: function() {
      ui.dayKey = todayKey2();
      setTab("moments");
    },
    goals: function() {
      setTab("goals");
    }
  };
  var EXEC_DEPS = {
    editDay: editDay2,
    commit,
    uid,
    render,
    evSave,
    evDrop,
    getDay: getDay2,
    todayKey: todayKey2,
    cmdDayPhrase,
    num,
    r2,
    cmdDigits: cmdDigits2,
    cmdClockWords: cmdClockWords2,
    cmdTimeFromMs: cmdTimeFromMs2,
    cmdTimeFromR: cmdTimeFromR2,
    cmdWhenTxt: cmdWhenTxt2,
    cmdDays,
    cmdDoneWords,
    cmdSharedDay,
    cmdItemWords,
    cmdDo: function(pl) {
      return cmdDo(pl);
    },
    p2: p22,
    CMD_SECNAME: CMD_SECNAME2,
    CMDNAV,
    get last() {
      return CMDLAST;
    },
    set last(v) {
      CMDLAST = v;
    },
    get batch() {
      return CMDBATCH;
    },
    set batch(v) {
      CMDBATCH = v;
    },
    get pend() {
      return CMDPEND;
    },
    set pend(v) {
      CMDPEND = v;
    }
  };
  function cmdDoOne(p) {
    return runPlan(p, EXEC_DEPS);
  }
  function cmdDo(p) {
    if (p && typeof p.title === "string" && p.title) {
      var _tt = cmdTitleFix(p.title);
      if (!_tt) return { say: "اسم إيه بالظبط؟" };
      p.title = _tt;
    }
    if (!p) return { say: "مش فاهم." };
    if (p.intent === "ask") {
      if (p.kind === "delall" && p.partial) CMDPEND = { kind: "delall", partial: p.partial, q: p.q };
      if (p.kind === "batch" && p.partial) CMDPEND = { kind: "batch", partial: p.partial, q: p.q };
      return { say: p.q };
    }
    if (p.intent !== "multi") return cmdDoOne(p);
    var says = [], undos = [], closed = false, i;
    for (i = 0; i < p.plans.length; i++) {
      var r = cmdDoOne(p.plans[i]);
      if (r.say) says.push(r.say);
      if (r.undo) undos.push(r.undo);
      if (r.close) closed = true;
    }
    return {
      say: says.join("\n"),
      list: says,
      close: closed,
      undo: undos.length ? function() {
        for (var j = undos.length - 1; j >= 0; j--) undos[j]();
        render();
      } : null
    };
  }
  var CMDLOG = [], CMDUNDO = {}, CMDSEQ = 0, CMDGEN = 0, CMDBATCH = null;
  try {
    CMDLOG = JSON.parse(localStorage.getItem("yawmi.cmd") || "[]") || [];
  } catch (e) {
    CMDLOG = [];
  }
  if (!(CMDLOG instanceof Array)) CMDLOG = [];
  var CMDCTX = [];
  try {
    CMDCTX = JSON.parse(localStorage.getItem("yawmi.ctx") || "[]") || [];
  } catch (e) {
    CMDCTX = [];
  }
  if (!(CMDCTX instanceof Array)) CMDCTX = [];
  try {
    var _cl0 = JSON.parse(localStorage.getItem("yawmi.last") || "null");
    if (_cl0 && typeof _cl0 === "object") CMDLAST = _cl0;
  } catch (e) {
  }
  var THREAD_DEPS = {
    get log() {
      return CMDLOG;
    },
    set log(v) {
      CMDLOG = v;
    },
    get ctx() {
      return CMDCTX;
    },
    set ctx(v) {
      CMDCTX = v;
    },
    get undo() {
      return CMDUNDO;
    },
    get seq() {
      return CMDSEQ;
    },
    set seq(v) {
      CMDSEQ = v;
    },
    esc,
    gid,
    cmdChipBtn: function(c) {
      return cmdChipBtn2(c);
    },
    save: function(k, v) {
      try {
        localStorage.setItem(k, v);
      } catch (e) {
      }
    }
  };
  function cmdCtxAdd2(u, a) {
    return cmdCtxAdd(THREAD_DEPS, u, a);
  }
  function cmdSaveLog2() {
    return cmdSaveLog(THREAD_DEPS);
  }
  function cmdLogAdd2(m) {
    return cmdLogAdd(THREAD_DEPS, m);
  }
  function cmdLogLast2() {
    return cmdLogLast(THREAD_DEPS);
  }
  function cmdDrawLog2() {
    return cmdDrawLog(THREAD_DEPS);
  }
  function cmdOptsFor2() {
    return cmdOptsFor(CMDPEND);
  }
  function cmdChipBtn2(c) {
    return cmdChipBtn(c, esc, cmdChipAdd);
  }
  var CMDHITS = {}, CMDHITN = 0;
  var CMDBAR = cmdBar({
    get CMDAMB() {
      return CMDAMB;
    },
    set CMDAMB(v) {
      CMDAMB = v;
    },
    get CMDASK() {
      return CMDASK;
    },
    set CMDASK(v) {
      CMDASK = v;
    },
    get CMDCTX() {
      return CMDCTX;
    },
    set CMDCTX(v) {
      CMDCTX = v;
    },
    get CMDGEN() {
      return CMDGEN;
    },
    set CMDGEN(v) {
      CMDGEN = v;
    },
    get CMDBATCH() {
      return CMDBATCH;
    },
    set CMDBATCH(v) {
      CMDBATCH = v;
    },
    get CMDHITN() {
      return CMDHITN;
    },
    set CMDHITN(v) {
      CMDHITN = v;
    },
    get CMDHITS() {
      return CMDHITS;
    },
    set CMDHITS(v) {
      CMDHITS = v;
    },
    get CMDLAST() {
      return CMDLAST;
    },
    set CMDLAST(v) {
      CMDLAST = v;
    },
    get CMDLOG() {
      return CMDLOG;
    },
    set CMDLOG(v) {
      CMDLOG = v;
    },
    get CMDNOTE() {
      return CMDNOTE;
    },
    set CMDNOTE(v) {
      CMDNOTE = v;
    },
    get CMDPEND() {
      return CMDPEND;
    },
    set CMDPEND(v) {
      CMDPEND = v;
    },
    get CMDSENT() {
      return CMDSENT;
    },
    set CMDSENT(v) {
      CMDSENT = v;
    },
    get CMDSEQ() {
      return CMDSEQ;
    },
    set CMDSEQ(v) {
      CMDSEQ = v;
    },
    get CMDSLEARN() {
      return CMDSLEARN;
    },
    set CMDSLEARN(v) {
      CMDSLEARN = v;
    },
    get CMDUNDO() {
      return CMDUNDO;
    },
    set CMDUNDO(v) {
      CMDUNDO = v;
    },
    cmdCtxAdd: cmdCtxAdd2,
    cmdDo,
    cmdDrawLog: cmdDrawLog2,
    cmdLogAdd: cmdLogAdd2,
    cmdOptsFor: cmdOptsFor2,
    cmdVoiceReady: cmdVoiceReady2,
    gid,
    toast,
    hap
  });
  function cmdChipAdd(...a) {
    return CMDBAR.cmdChipAdd(...a);
  }
  function cmdRunPlan(...a) {
    return CMDBAR.cmdRunPlan(...a);
  }
  function cmdClear(...a) {
    return CMDBAR.cmdClear(...a);
  }
  function cmdClose(...a) {
    return CMDBAR.cmdClose(...a);
  }
  function cmdOpen(...a) {
    return CMDBAR.cmdOpen(...a);
  }
  function cmdWaitClear(...a) {
    return CMDBAR.cmdWaitClear(...a);
  }
  function cmdDone(...a) {
    return CMDBAR.cmdDone(...a);
  }
  function cmdFinish(...a) {
    return CMDBAR.cmdFinish(...a);
  }
  function cmdAiReady(...a) {
    return CMDBAR.cmdAiReady(...a);
  }
  function cmdAiUrl(...a) {
    return CMDBAR.cmdAiUrl(...a);
  }
  var VOICE_DEPS = {
    gid,
    toast,
    cmdSend: function(t) {
      cmdSend(t);
    },
    native: function() {
      return window.YawmiVoice && window.YawmiVoice.start ? window.YawmiVoice : null;
    },
    speechCtor: function() {
      return window.SpeechRecognition || window.webkitSpeechRecognition;
    }
  };
  function cmdWebSpeech2() {
    return cmdWebSpeech(VOICE_DEPS);
  }
  function cmdVoiceReady2() {
    return cmdVoiceReady(VOICE_DEPS);
  }
  function cmdVoice2() {
    return cmdVoice(VOICE_DEPS);
  }
  var CMDAMB = null;
  var SAN_DEPS = {
    CMD_SECNAME: CMD_SECNAME2,
    cmdCat: cmdCat2,
    cmdDayPhrase,
    cmdDigits: cmdDigits2,
    cmdFind,
    cmdHourHit,
    cmdItemWords,
    cmdPick,
    getDay: getDay2,
    todayKey: todayKey2
  };
  function cmdSanDay2(d) {
    return cmdSanDay(d, todayKey2());
  }
  function cmdSanTime2(x) {
    return cmdSanTime(x);
  }
  function cmdSanOld2(j) {
    return cmdSanOld(j, SAN_DEPS);
  }
  var TITLES = titles({ cmdNorm: cmdNorm2, cmdFind, cmdStripRaw: cmdStripRaw2, get CMDSENT() {
    return CMDSENT;
  } });
  var CMD_VERB_SET2 = TITLES.CMD_VERB_SET;
  function cmdFindLoose(kind, ti, k) {
    return TITLES.cmdFindLoose(kind, ti, k);
  }
  function cmdTitleFix(t) {
    return TITLES.cmdTitleFix(t);
  }
  function cmdTitleOk(t, sent) {
    return TITLES.cmdTitleOk(t, sent);
  }
  var PLANS = plans({ getDay: getDay2, cmdFindLoose, cmdAiUrl, cmdDayGuard, cmdDayPhrase, cmdDigits: cmdDigits2, cmdDo, cmdDone, cmdDrawLog: cmdDrawLog2, cmdFind, cmdHourHit, cmdItemWords, cmdLogAdd: cmdLogAdd2, cmdMultiAsk, cmdNorm: cmdNorm2, cmdPeriodGuard, cmdPick, cmdPlanWords, cmdSanDay: cmdSanDay2, cmdSanOld: cmdSanOld2, cmdSanTime: cmdSanTime2, cmdSharedDay, cmdStripRaw: cmdStripRaw2, cmdTimeFromMs: cmdTimeFromMs2, cmdTimeFromR: cmdTimeFromR2, cmdTitleFix, cmdTitleOk, cmdWaitClear, cmdYesNo, gid, p2: p22, todayKey: todayKey2, val, addDays: addDays2, get CMDPEND() {
    return CMDPEND;
  }, set CMDPEND(v) {
    CMDPEND = v;
  }, get CMDLAST() {
    return CMDLAST;
  }, set CMDLAST(v) {
    CMDLAST = v;
  }, get CMDGEN() {
    return CMDGEN;
  }, get CMDCTX() {
    return CMDCTX;
  }, set CMDCTX(v) {
    CMDCTX = v;
  }, get CMDLOG() {
    return CMDLOG;
  }, set CMDLOG(v) {
    CMDLOG = v;
  }, get CMDSENT() {
    return CMDSENT;
  }, set CMDSENT(v) {
    CMDSENT = v;
  }, get CMDASK() {
    return CMDASK;
  }, set CMDASK(v) {
    CMDASK = v;
  }, get CMD_SECNAME() {
    return CMD_SECNAME2;
  }, set CMD_SECNAME(v) {
    CMD_SECNAME2 = v;
  } });
  var CMD_OOS2 = PLANS.CMD_OOS;
  function cmdActPlan(a) {
    return PLANS.cmdActPlan(a);
  }
  function cmdSan(j) {
    return PLANS.cmdSan(j);
  }
  function cmdAiToken() {
    return PLANS.cmdAiToken();
  }
  function cmdDataCtx() {
    return PLANS.cmdDataCtx();
  }
  function cmdAiAsk(raw, retried, withIndex) {
    return PLANS.cmdAiAsk(raw, retried, withIndex);
  }
  function aiRetry(raw, retried, withIndex) {
    return PLANS.aiRetry(raw, retried, withIndex);
  }
  function cmdPlanOk(p, sent) {
    return PLANS.cmdPlanOk(p, sent);
  }
  function cmdStraight(p) {
    return PLANS.cmdStraight(p);
  }
  function cmdPreview(p) {
    return PLANS.cmdPreview(p);
  }
  function cmdSend(txt) {
    return PLANS.cmdSend(txt);
  }
  var GUARDS = guards({ p2: p22, todayKey: todayKey2, addDays: addDays2, cmdNorm: cmdNorm2 });
  var CMDYES2 = GUARDS.CMDYES, CMDNO2 = GUARDS.CMDNO;
  function cmdLatin(x) {
    return GUARDS.cmdLatin(x);
  }
  function cmdDayNorm(x) {
    return GUARDS.cmdDayNorm(x);
  }
  function cmdDayGuard(raw, j) {
    return GUARDS.cmdDayGuard(raw, j);
  }
  function cmdPeriodGuard(raw, j) {
    return GUARDS.cmdPeriodGuard(raw, j);
  }
  function cmdYesNo(raw) {
    return GUARDS.cmdYesNo(raw);
  }
  var SHARE_DEPS = {
    p2: p22,
    todayKey: todayKey2,
    cmdDigits: cmdDigits2,
    gid,
    toast,
    MONTHS: MONTHS2,
    PR: PR2,
    WRD: WRD2,
    days: function() {
      return days;
    },
    goals: function() {
      return goals;
    },
    moms: function() {
      return moms;
    },
    get on() {
      return SHARE_ON2;
    },
    set on(v) {
      SHARE_ON2 = v;
    },
    doc: function() {
      return document;
    },
    nav: function() {
      return navigator;
    }
  };
  var SHARE_SEC2 = SHARE_SEC, SHARE_ON2 = SHARE_ON;
  function shareEmpty2(v) {
    return shareEmpty(v);
  }
  function shareClock2(ms) {
    return shareClock(SHARE_DEPS, ms);
  }
  function shareLine2(f, it) {
    return shareLine(SHARE_DEPS, f, it);
  }
  function shareBuild2() {
    return shareBuild(SHARE_DEPS);
  }
  function shareClose2() {
    return shareClose(SHARE_DEPS);
  }
  function shareDraw2() {
    return shareDraw(SHARE_DEPS);
  }
  function shareOpen2() {
    return shareOpen(SHARE_DEPS);
  }
  function shareGo2() {
    return shareGo(SHARE_DEPS);
  }
  (function() {
    var n = /* @__PURE__ */ new Date();
    gid("todayLabel").textContent = WD2[wIdx2(key2(n))] + " " + n.getDate() + " " + MONTHS2[n.getMonth()];
    var h = location.hash.slice(1);
    if (["day", "month", "review", "goals"].indexOf(h) >= 0) ui.tab = h;
    loadLocal2();
    loadOutbox();
    render();
    addVerLine();
    setStatus("wait", "جاري الاتصال");
    initStore();
    migrateImgs();
    setTimeout(backfill, 4e3);
    try {
      if (st.rideStart && !st.rideEnd) {
        tripLoad();
        tripWatch(false);
      }
    } catch (e) {
    }
    setTimeout(calUpStart, 900);
    setTimeout(feedAuto, 6e3);
    try {
      examsSync();
      examsAuto();
    } catch (e) {
    }
    document.addEventListener("visibilitychange", function() {
      if (!document.hidden && Date.now() - (CAL.wAt || 0) > 3e5) calUpStart();
    });
    setInterval(tripLive, 1e3);
    setInterval(function() {
      if (st.rideStart && !st.rideEnd && tripNative()) tripPull();
    }, 2e3);
    setInterval(function() {
      if (st.rideStart && !st.rideEnd && tripNative()) tripStatus();
    }, 6e3);
  })();
  var SSN_LS = S_LS;
  var SSN_ST = (function() {
    try {
      return ssnNorm(JSON.parse(localStorage.getItem(SSN_LS) || "{}"));
    } catch (e) {
      return ssnNorm({});
    }
  })();
  function ssnGet() {
    return SSN_ST;
  }
  function ssnSet(r) {
    SSN_ST = ssnNorm(r);
    try {
      localStorage.setItem(SSN_LS, JSON.stringify(SSN_ST));
    } catch (e) {
    }
  }
  function ssnAlarmPush(item) {
    try {
      window.__ssnAlarm = item || null;
    } catch (e) {
    }
  }
  var SSN_PAGE = sessionPage({
    now: function() {
      return Date.now();
    },
    todayKey: todayKey2,
    uid,
    key: key2,
    get: ssnGet,
    set: ssnSet,
    editDay: editDay2,
    commit,
    render,
    toast,
    clock,
    esc,
    alarmPush: ssnAlarmPush,
    syncRem: function() {
      try {
        syncRem();
      } catch (e) {
      }
    }
  });
  function sessionView() {
    return SSN_PAGE.sessionView();
  }
  function sessionTick() {
    return SSN_PAGE.tick();
  }
  setInterval(function() {
    try {
      var r = ssnGet();
      if (!r.on) return;
      if (ui.tab === "session") sessionTick();
    } catch (e) {
    }
  }, 1e3);
  document.addEventListener("visibilitychange", function() {
    if (document.visibilityState !== "visible") return;
    try {
      if (ui.tab === "session") render();
    } catch (e) {
    }
  });
  (function() {
    try {
      var r = ssnGet();
      if (r.alarmAt) ssnAlarmPush({ id: "ssn-" + r.alarmAt, date: key2(r.alarmAt), time: (new Date(r.alarmAt).getHours() < 10 ? "0" : "") + new Date(r.alarmAt).getHours() + ":" + (new Date(r.alarmAt).getMinutes() < 10 ? "0" : "") + new Date(r.alarmAt).getMinutes(), title: "⏱ سيشن: " + (r.alarmName || "سيشن"), body: "وقت السيشن اللي حددته", ms: r.alarmAt });
    } catch (e) {
    }
  })();
  Object.assign(A_, {
    ssnstart: function() {
      SSN_PAGE.start();
    },
    ssnstop: function() {
      SSN_PAGE.stop();
    },
    ssnpause: function() {
      SSN_PAGE.pause();
    },
    ssnresume: function() {
      SSN_PAGE.resume();
    },
    ssnlap: function() {
      SSN_PAGE.lap();
    },
    ssnsavename: function() {
      var el = gid("ssnN");
      if (!SSN_PAGE.saveStopped(el ? el.value : "")) toast("اكتب اسم الأول");
    },
    ssnsetalarm: function() {
      SSN_PAGE.setAlarm(val("ssnA"));
    },
    ssnclearalarm: function() {
      SSN_PAGE.clearAlarm();
    }
  });
})();
