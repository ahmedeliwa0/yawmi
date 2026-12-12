var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// src/data/store.ts
var LS = "yawmi.v1";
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
    study: Array.isArray(d.study) ? d.study : [],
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
function getDay2(k) {
  return store.days[k] || norm();
}
function editDay(k) {
  if (!store.days[k]) store.days[k] = norm();
  return store.days[k];
}
function saveLocal(onFull) {
  try {
    localStorage.setItem(LS, JSON.stringify({ days: store.days, goals: store.goals, state: store.st }));
  } catch (e) {
    onFull();
  }
  try {
    localStorage.setItem(LS + ".m", JSON.stringify(store.moms));
  } catch (e) {
    onFull();
  }
}
function loadLocal(normMom2) {
  try {
    const mm = JSON.parse(localStorage.getItem(LS + ".m") || "{}");
    Object.keys(mm).forEach((i) => {
      store.moms[i] = normMom2(mm[i], i);
    });
  } catch (e) {
  }
  try {
    const raw = localStorage.getItem(LS);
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
function buildReminders(days2, goals, now, d) {
  const out = [];
  const today = d.key(now);
  Object.keys(days2).forEach((k) => {
    if (k < today) return;
    (days2[k].tasks || []).forEach((t) => {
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
  for (let pi = 0; pi < 3; pi++) {
    const pk = d.addDays(today, pi);
    const PT = d.ptimes(pk);
    const pd = d.getDay(pk);
    d.PR.forEach((p) => {
      if (pd.pray && pd.pray[p[0]]) return;
      const tm = d.hhmm(PT[p[0]]);
      if (pi === 0 && passed(tm, now, d.remMins)) return;
      out.push({ id: "p-" + pk + "-" + p[0], date: pk, time: tm, title: "🕌 " + p[1], body: "وقت صلاة " + p[1] + " · مطاي" });
    });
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

// src/core/dates.ts
var dates_exports = {};
__export(dates_exports, {
  MONTHS: () => MONTHS,
  WD: () => WD,
  WDS: () => WDS,
  addDays: () => addDays,
  dayNum: () => dayNum,
  daysIn: () => daysIn,
  key: () => key,
  longDate: () => longDate,
  monthOf: () => monthOf,
  monthWeeks: () => monthWeeks,
  p2: () => p22,
  parse: () => parse2,
  rangeLabel: () => rangeLabel,
  todayKey: () => todayKey2,
  wIdx: () => wIdx,
  weekStart: () => weekStart
});
var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
var WD = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
var WDS = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
function p22(n) {
  return n < 10 ? "0" + n : "" + n;
}
function key(d) {
  return d.getFullYear() + "-" + p22(d.getMonth() + 1) + "-" + p22(d.getDate());
}
function parse2(k) {
  var a = k.split("-");
  return new Date(+a[0], +a[1] - 1, +a[2], 12);
}
function addDays(k, n) {
  var d = parse2(k);
  d.setDate(d.getDate() + n);
  return key(d);
}
function wIdx(k) {
  return (parse2(k).getDay() + 1) % 7;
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
function todayKey2() {
  return key(/* @__PURE__ */ new Date());
}
function longDate(k) {
  var d = parse2(k);
  return WD[wIdx(k)] + " " + d.getDate() + " " + MONTHS[d.getMonth()];
}
function rangeLabel(a, b) {
  var da = parse2(a), db = parse2(b);
  if (da.getMonth() === db.getMonth()) return da.getDate() + " – " + db.getDate() + " " + MONTHS[db.getMonth()];
  return da.getDate() + " " + MONTHS[da.getMonth()] + " – " + db.getDate() + " " + MONTHS[db.getMonth()];
}
function monthWeeks(y, m) {
  var first = y + "-" + p22(m + 1) + "-01", last = y + "-" + p22(m + 1) + "-" + p22(daysIn(y, m));
  var s = weekStart(first), out = [];
  while (s <= last) {
    out.push(s);
    s = addDays(s, 7);
  }
  return out;
}

// src/core/time.ts
var time_exports = {};
__export(time_exports, {
  hhmm: () => hhmm,
  remMins: () => remMins,
  remPad: () => remPad,
  remPassed: () => remPassed
});
function hhmm(h, fxm) {
  var v = fxm(h + 0.5 / 60, 24), H = Math.floor(v);
  return p22(H) + ":" + p22(Math.floor((v - H) * 60));
}
function remPad(t) {
  var a = String(t).split(":");
  return p22(+a[0]) + ":" + p22(+a[1]);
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
var parse_exports = {};
__export(parse_exports, {
  CMD_NOUNS: () => CMD_NOUNS,
  CMD_NUMW: () => CMD_NUMW,
  CMD_SECNAME: () => CMD_SECNAME,
  CMD_SECS: () => CMD_SECS,
  CMD_STOP: () => CMD_STOP,
  CMD_WDS: () => CMD_WDS,
  cmdCat: () => cmdCat,
  cmdLoose: () => cmdLoose,
  cmdNumConvert: () => cmdNumConvert,
  cmdRe: () => cmdRe,
  cmdStripRaw: () => cmdStripRaw
});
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
  ["study", "الدراسه|المذاكره|المواد|الامتحانات|الكورسات"],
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
  study: "الدراسة",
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
var hours_exports = {};
__export(hours_exports, {
  hours: () => hours
});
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
var find_exports = {};
__export(find_exports, {
  find: () => find
});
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
    var t = todayKey(), best = list[0], bi = 1e9, i;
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
var planwords_exports = {};
__export(planwords_exports, {
  planWords: () => planWords
});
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
var when_exports = {};
__export(when_exports, {
  cmdClockTxt: () => cmdClockTxt2,
  cmdClockWords: () => cmdClockWords2,
  cmdDateTxt: () => cmdDateTxt2,
  cmdDayWord: () => cmdDayWord2,
  cmdDigits: () => cmdDigits2,
  cmdTimeFromMs: () => cmdTimeFromMs2,
  cmdTimeFromR: () => cmdTimeFromR2,
  cmdWhenTxt: () => cmdWhenTxt
});
var MONTH = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
var WDAY = ["الأحد", "الاتنين", "التلات", "الأربع", "الخميس", "الجمعة", "السبت"];
function cmdDigits2(x) {
  return String(x).replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩".charAt(+d));
}
function cmdClockTxt2(t) {
  return t ? (t.h % 12 || 12) + ":" + (t.mi < 10 ? "0" + t.mi : t.mi) + " " + (t.h >= 12 ? "م" : "ص") : "";
}
function cmdDateTxt2(k) {
  const d = /* @__PURE__ */ new Date(k + "T00:00:00");
  return cmdDigits2(d.getDate()) + " " + MONTH[d.getMonth()];
}
function cmdDayWord2(k, today) {
  if (k === today) return "النهارده";
  const diff = Math.round(((/* @__PURE__ */ new Date(k + "T00:00:00")).getTime() - (/* @__PURE__ */ new Date(today + "T00:00:00")).getTime()) / 864e5);
  if (diff === 1) return "بكره";
  if (diff === 2) return "بعد بكره";
  const d = /* @__PURE__ */ new Date(k + "T00:00:00");
  if (diff > 2 && diff < 7) return "يوم " + WDAY[d.getDay()];
  return "";
}
function cmdClockWords2(t) {
  if (!t) return "";
  const h = +t.h, mi = +t.mi || 0;
  if (h === 0) return "الساعة نص الليل";
  if (h === 12) return "الساعة ١٢ الضهر";
  const per = h >= 12 ? "بالليل" : "الصبح", hh = h % 12;
  return "الساعة " + cmdDigits2(hh) + (mi ? ":" + cmdDigits2(mi < 10 ? "0" + mi : mi) : "") + " " + per;
}
function cmdTimeFromR2(r) {
  if (!r) return null;
  const q = String(r).split(":");
  return { h: +q[0], mi: +q[1] };
}
function cmdTimeFromMs2(ms) {
  const d = new Date(ms);
  return { h: d.getHours(), mi: d.getMinutes() };
}
function cmdWhenTxt(p, today) {
  const dw = cmdDayWord2(p.k, today);
  let out = (dw ? dw + " " : "") + cmdDateTxt2(p.k);
  if (p.time) out += " " + cmdClockWords2(p.time);
  return out;
}

// src/bar/sanitize.ts
var sanitize_exports = {};
__export(sanitize_exports, {
  cmdSanDay: () => cmdSanDay,
  cmdSanOld: () => cmdSanOld,
  cmdSanTime: () => cmdSanTime
});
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

// src/bar/guards.ts
var guards_exports = {};
__export(guards_exports, {
  guards: () => guards
});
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
        a[tk] = p2(Math.floor(pick / 60)) + ":" + p2(pick % 60);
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
var titles_exports = {};
__export(titles_exports, {
  titles: () => titles
});
var CMD_VERB_SET = {};
(function() {
  var w = "ضيف اضف اضيف زود حط حطلي سجل سجللي اعمل خلي فكرني ذكرني نبهني امسح امسحي شيل شيلها احذف الغي الغى الغيه كنسل خلصت خلص علم غير عدل اجل مد قدم افتح افتحلي وريني وديني خدني صرفت دفعت اشتريت روح خش".split(" ");
  for (var i = 0; i < w.length; i++) CMD_VERB_SET[w[i]] = 1;
})();
function titles(P) {
  function cmdFindLoose2(kind, ti, k) {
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
  return { cmdFindLoose: cmdFindLoose2, cmdTitleFix, cmdTitleOk, CMD_VERB_SET };
}

// src/bar/plans.ts
var plans_exports = {};
__export(plans_exports, {
  plans: () => plans
});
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
    if (op === "settings") return { intent: "gear" };
    if (op === "list" || op === "query") return { intent: "brief", k, kind };
    var scopeDay = String(a.scope || "") === "day", hit = [];
    if (kind === "expense") hit = cmdFindLoose("expense", ti || note, k);
    else if (ti) {
      hit = cmdFindLoose(kind || "event", ti, k);
      if (!hit.length) hit = cmdFindLoose(kind || "event", ti).concat(cmdFindLoose("task", ti)).concat(cmdFindLoose("event", ti));
    }
    if (!hit.length && tm && kind !== "expense") {
      hit = P.cmdHourHit(kind || "event", tm, k);
      if (!hit.length) hit = P.cmdHourHit("event", tm, k);
    }
    if (scopeDay && !ti && !tm) {
      var arr = kind === "task" ? (getDay(k).tasks || []).filter(function(x) {
        return !x.d;
      }) : (getDay(k).evs || []).filter(function(x) {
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
      d = getDay(k) || {};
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
    if (inp) inp.value = "";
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
    cmdAiAsk(raw).then(function(out) {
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

// src/screens/share.ts
var share_exports = {};
__export(share_exports, {
  SHARE_ON: () => SHARE_ON,
  SHARE_SEC: () => SHARE_SEC,
  shareBuild: () => shareBuild,
  shareClock: () => shareClock,
  shareClose: () => shareClose,
  shareDraw: () => shareDraw,
  shareEmpty: () => shareEmpty,
  shareGo: () => shareGo,
  shareLine: () => shareLine,
  shareOpen: () => shareOpen
});
var SHARE_SEC = [
  ["cal", "التقويم والمهام", ["evs", "tasks"]],
  ["spend", "المصاريف", ["expenses", "cash"]],
  ["trips", "الرحلات", ["bike"]],
  ["pray", "الصلاة والأذكار", ["pray", "wd"]],
  ["habits", "العادات والأهداف", ["hb", "glow", "cg"]],
  ["study", "الدراسة", ["study"]],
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
  if (f === "study") return "دراسة " + Object.keys(it || {}).filter(function(x) {
    return x !== "id" && it[x] !== "" && it[x] != null;
  }).map(function(x) {
    return x + ": " + it[x];
  }).join("، ");
  if (f === "ev") return "حدث " + (it.k || "") + (it.at ? " " + shareClock(D, it.at) : "");
  return JSON.stringify(it);
}
function shareBuild(D) {
  var chosen = SHARE_SEC.filter(function(x) {
    return D.on[x[0]];
  }), tk = D.todayKey(), out = { app: "يومي", exportedAt: (/* @__PURE__ */ new Date()).toISOString(), upTo: tk, sections: chosen.map(function(x) {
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
  lines.push("بيانات يومي لحد " + tk, "اتصدّرت: " + (/* @__PURE__ */ new Date()).toLocaleString("ar-EG"), "الأقسام: " + chosen.map(function(x) {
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
      navigator.share({ files, title: "بيانات يومي لحد " + tk }).then(done).catch(function(er) {
        if (er && er.name === "AbortError") return;
        dl();
      });
      return;
    }
  } catch (er) {
  }
  dl();
}

// src/screens/chart.ts
var chart_exports = {};
__export(chart_exports, {
  frame: () => frame,
  topRound: () => topRound
});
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
var review_exports = {};
__export(review_exports, {
  review: () => review
});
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
    return '<div class="card"><h2>خريطة الالتزام <small class="num">' + n + ' يوم نشط في 18 أسبوع</small></h2><div style="overflow-x:auto;direction:ltr"><div style="display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,14px);grid-auto-columns:14px;gap:3px;width:max-content">' + c + '</div></div><div class="muted" style="font-size:12px;margin-top:8px">الصلاة + الورد والأذكار + العادات</div></div>';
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
    if (!cnt) return '<div class="card"><h2>الطاقة والمزاج والتركيز</h2><div class="empty">سجّل مراجعة يومك وهيظهر الرسم هنا.</div></div>';
    var g = "";
    for (var j = 1; j <= 5; j++) g += '<line x1="5" x2="295" y1="' + (110 - (j - 1) * 25) + '" y2="' + (110 - (j - 1) * 25) + '" stroke="var(--grid)"/>';
    return '<div class="card"><h2>الطاقة والمزاج والتركيز <small class="num">آخر 30 يوم · التقييم من 1 لـ 5</small></h2><div style="direction:ltr"><svg viewBox="0 0 300 120" width="100%" role="img" aria-label="الطاقة والمزاج والتركيز">' + g + sv + '</svg></div><div class="row" style="gap:14px;margin-top:8px;font-size:13px">' + S.map(function(s) {
      return '<span><i class="dot" style="background:var(' + s[2] + ')"></i> ' + s[1] + ' <b class="num">' + s[3] + "</b></span>";
    }).join("") + "</div></div>";
  }
  return { heatReview, moodReview };
}

// src/screens/pray.ts
var pray_exports = {};
__export(pray_exports, {
  pray: () => pray
});
function pray(P) {
  function prayPage(k, d) {
    return prayPage0(k, d) + (k === P.todayKey() ? P.sleepBox() : "");
  }
  function prayPage0(k, d) {
    var n = P.prayN(d), PT = P.ptimes(k);
    var h = '<div class="card"><h2>الصلوات <small class="num">' + n + " من 5</small></h2>" + P.nextP(k, PT) + '<div class="track" style="margin-bottom:4px"><span style="width:' + n / 5 * 100 + '%;background:var(--pc)"></span></div><ul class="list prl">' + P.PR.map(function(p) {
      var on = !!(d.pray && d.pray[p[0]]);
      return '<li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="togglepray" data-arg="' + p[0] + '" aria-label="' + p[1] + '">' + (on ? "✓" : "") + '</button><span class="tx"' + (on ? ' style="color:var(--ink)"' : ' style="color:var(--ink2)"') + ">" + p[1] + '</span><span class="meta num">' + P.pf(PT[p[0]]) + (on ? " · تمت" : "") + "</span></li>";
    }).join("") + "</ul></div>";
    h += wirdCard(k, d);
    var ws = P.weekStart(k), tot = 0, row = "", wk = [];
    for (var i = 0; i < 7; i++) {
      var dk = P.addDays(ws, i), c = P.prayN(P.getDay(dk));
      tot += c;
      wk.push(dk);
      row += '<button class="dc' + (dk === P.todayKey() ? " today" : "") + '" data-act="openday" data-arg="' + dk + '" aria-pressed="' + (dk === k) + '" aria-label="' + P.longDate(dk) + '"><span class="w">' + P.WDS[i] + '</span><span class="d num">' + c + '</span><span class="bar"><i style="width:' + c / 5 * 100 + '%;background:var(--pc)"></i></span></button>';
    }
    h += '<div class="card"><h2>الأسبوع <small class="num">' + tot + " من " + (P.elapsedN(wk) || 7) * 5 + ' صلاة</small></h2><div class="daysrow">' + row + "</div></div>";
    return h;
  }
  function wirdCard(k, d) {
    var n = P.wdN(d), WRv = P.goals.wr && typeof P.goals.wr === "object" ? P.goals.wr : {}, anyT = false;
    var rows = P.WRD.map(function(w) {
      var on = !!(d.wd && d.wd[w[0]]), tv = WRv[w[0]] || "";
      if (tv) anyT = true;
      return '<li><button class="check" role="checkbox" aria-checked="' + on + '" data-act="togglewd" data-arg="' + w[0] + '" aria-label="' + w[1] + '">' + (on ? "✓" : "") + '</button><span class="tx"' + (on ? ' style="color:var(--ink)"' : ' style="color:var(--ink2)"') + ">" + w[1] + '</span><input type="time" class="wrt' + (tv ? " has" : "") + '" id="wrt-' + w[0] + '" data-wr="' + w[0] + '" value="' + P.esc(tv) + '" step="60" title="وقت التذكير (اختياري)" aria-label="وقت تذكير ' + w[1] + '"><span class="meta">' + (on ? "تم" : "") + "</span></li>";
    }).join("");
    return '<div class="card"><h2>الورد والأذكار <small class="num">' + n + " من " + P.WRD.length + '</small></h2><div class="track" style="margin-bottom:4px"><span style="width:' + n / P.WRD.length * 100 + '%;background:var(--pc)"></span></div><ul class="list prl">' + rows + "</ul>" + (anyT ? "" : '<div class="muted" style="font-size:12px;margin-top:8px">حطّ وقت جنب أي ورد يوصلك تذكير بيه</div>') + "</div>";
  }
  return { prayPage, prayPage0, wirdCard };
}

// src/screens/spend.ts
var spend_exports = {};
__export(spend_exports, {
  spend: () => spend
});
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
var daypanel_exports = {};
__export(daypanel_exports, {
  dayPanel: () => dayPanel
});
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
var dayview_exports = {};
__export(dayview_exports, {
  dayView: () => dayView
});
function dayView(P) {
  function dayView2() {
    var k = P.ui.dayKey, d = P.getDay(k), m = P.dayM(k), isToday = k === P.todayKey();
    var h = "";
    h += '<div class="card"><div class="datenav">' + '<button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">›</button>'.replace("dnext", "dprev") + '<div class="t"><b>' + P.longDate(k) + "</b><span>" + (isToday ? "النهارده" : "") + '&nbsp;</span></div><button class="icon-btn" data-act="dnext" aria-label="اليوم اللي بعده">‹</button></div>' + (isToday ? "" : '<div style="text-align:center;margin-top:8px"><button class="btn sm" data-act="dtoday">ارجع للنهارده</button></div>') + "</div>";
    var hNav = h;
    h = "";
    hNav += '<button class="card cmdbar" data-act="cmdopen" aria-label="أوامر يومي"><span class="cb-i" aria-hidden="true">💬</span><span class="cb-t">اكتبلي أمرك… «بكره ٥ العصر دكتور»</span></button>';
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
        if (t.a && t.z) bits.push("من " + P.clock(t.a) + " ← " + P.clock(t.z) + (t.z - t.a >= 6e4 ? " · " + P.dur(t.z - t.a) : ""));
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
var monthview_exports = {};
__export(monthview_exports, {
  monthView: () => monthView
});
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
      var d = parse(anchor), y = d.getFullYear(), m = d.getMonth();
      for (var j = 1; j <= P.daysIn(y, m); j++) out.push(y + "-" + P.p2(m + 1) + "-" + P.p2(j));
    }
    return out;
  }
  function shiftAnchor(anchor, mode, dir) {
    if (mode === "day") return P.addDays(anchor, dir);
    if (mode === "week") return P.addDays(anchor, 7 * dir);
    if (mode === "year") return +anchor.slice(0, 4) + dir + "-01-01";
    var d = parse(anchor);
    d.setDate(1);
    d.setMonth(d.getMonth() + dir);
    return P.key(d);
  }
  return { monthView: monthView2, evalKeys, shiftAnchor };
}

// src/screens/carry.ts
var carry_exports = {};
__export(carry_exports, {
  carry: () => carry
});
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
    var h = '<div class="card"><button class="fold" data-act="carrytog" aria-expanded="' + op + '" style="padding:0 0 4px"><span class="fold-t"><b>المهام المتراكمة</b><small class="num">' + und + " من " + tot + '</small></span><i class="chev' + (op ? " open" : "") + '">‹</i></button><div class="muted" style="font-size:13px;margin-bottom:8px">اتأجّلت: ' + mvd + " · لسه مفتوحة: " + open + (op ? "" : " · اضغط لعرض التفاصيل") + "</div>";
    if (mode !== "day" && ord.length > 1) h += ord.map(function(g) {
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
var sleep_exports = {};
__export(sleep_exports, {
  sleep: () => sleep
});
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
    if (!S.n) return '<div class="card"><h2>النوم</h2><div class="empty">مفيش نوم متسجل في الفترة دي.</div></div>';
    var av = S.t / S.n, d = "";
    if (P2.n && mode !== "day") {
      var df = av - P2.t / P2.n;
      if (Math.abs(df) >= 6e4) d = '<small class="num" style="color:var(' + (df > 0 ? "--pc-pray" : "--danger") + ')">' + (df > 0 ? "+" : "−") + P2.dur(Math.abs(df)) + "</small>";
    }
    return '<div class="card"><h2>النوم</h2><ul class="list"><li><span class="tx">إجمالي النوم</span><span class="meta num" style="font-size:16px;color:var(--ink)">' + P2.dur(S.t) + "</span></li>" + (mode === "day" ? "" : '<li><span class="tx">متوسط الليلة <small class="num">' + S.n + " ليلة</small></span>" + d + '<span class="meta num" style="font-size:16px;color:var(--ink)">' + P2.dur(av) + "</span></li>") + "</ul></div>";
  }
  return { openSleep, slTxt, sleepBox, sleepTot, sleepReview };
}

// src/screens/campview.ts
var campview_exports = {};
__export(campview_exports, {
  campView: () => campView
});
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
var habits_exports = {};
__export(habits_exports, {
  habits: () => habits
});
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
var campstats_exports = {};
__export(campstats_exports, {
  campStats: () => campStats
});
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
var whereview_exports = {};
__export(whereview_exports, {
  where: () => where
});
function where(P) {
  function whereView() {
    var tk = P.todayKey(), K = function(n, off) {
      var a = [];
      for (var i = 0; i < n; i++) a.push(P.addDays(tk, -(i + off)));
      return a;
    };
    var a7 = P.agg(K(7, 0)), p7 = P.agg(K(7, 7)), a30 = P.agg(K(30, 0));
    var dd = a7.avg != null && p7.avg != null ? Math.round(a7.avg - p7.avg) : null;
    var row = function(l, v, act) {
      return (act ? '<button class="row" data-act="' + act + '" style="width:100%;background:none;border:0;border-top:1px solid var(--line);color:inherit;font:inherit;text-align:inherit;justify-content:space-between;padding:9px 0;cursor:pointer">' : '<div class="row" style="justify-content:space-between;padding:9px 0;border-top:1px solid var(--line)">') + '<span class="muted">' + l + '</span><b class="num">' + v + (act ? " ‹" : "") + "</b>" + (act ? "</button>" : "</div>");
    };
    var cl = P.carryList().length, ci = P.campInfo(), st = null, sa = 0;
    (P.goals.g || []).forEach(function(x) {
      if (P.glowC(x)) return;
      var a = Math.round((P.parse(tk) - P.parse(x.lt || x.s || tk)) / 864e5);
      if (a >= 7 && a > sa) {
        sa = a;
        st = x;
      }
    });
    var stN = (P.goals.g || []).filter(function(x) {
      return !P.glowC(x) && Math.round((P.parse(tk) - P.parse(x.lt || x.s || tk)) / 864e5) >= 7;
    }).length;
    return '<div class="pg" style="--pc:var(--task)"><div class="card"><h2>أنا فين دلوقتي</h2><div class="score-head"><div class="big num">' + (a7.avg == null ? "—" : Math.round(a7.avg)) + '<small>%</small></div><div><div class="muted" style="font-size:13px">متوسط درجة اليوم (مهام + صلاة) · آخر 7 أيام</div>' + (dd == null ? "" : '<div class="delta ' + (dd >= 0 ? "up" : "down") + ' num">' + (dd === 0 ? "زي الأسبوع اللي قبله" : (dd > 0 ? "▲ أحسن بـ " + dd + " نقطة" : "▼ أقل بـ " + Math.abs(dd) + " نقطة") + " من الأسبوع اللي قبله") + "</div>") + "</div></div>" + row("درجة آخر 30 يوم", (a30.avg == null ? "—" : Math.round(a30.avg) + "%") + " · " + a30.tracked + " من 30 مسجل") + row("المهام (آخر 7 أيام)", a7.done + " من " + a7.total) + row("الصلوات (آخر 7 أيام)", a7.pray + " من " + (P.elapsedN(K(7, 0)) || 7) * 5) + row("مهام متراكمة", cl, "gocarry") + (ci ? row("المعسكر", "يوم " + Math.min(ci.n, ci.c.d) + " من " + ci.c.d, "gocamp") : "") + row("أهداف واقفة من 7+ أيام", stN, "goglow") + (st ? '<div class="muted" style="font-size:13px;margin-top:6px">أقدمهم: ' + P.esc(st.t) + " · من " + sa + " يوم" + (st.nx ? " · الجاية: " + P.esc(st.nx) : "") + "</div>" : "") + "</div></div>";
  }
  return { whereView };
}

// src/screens/search.ts
var search_exports = {};
__export(search_exports, {
  search: () => search
});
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
    var sd = P.studyData();
    sd.subs.forEach(function(s) {
      if (hit(s.name)) add("", "مادة", s.name, s.exam ? P.longDate(s.exam) : "", "sgstudy", "");
    });
    sd.files.forEach(function(f) {
      if (hit(f.name)) add("", "ملف", f.name, P.stSize(f.size), "sgstudy", "");
    });
    return out.sort(function(a, b) {
      return (b.k || "") < (a.k || "") ? -1 : (b.k || "") > (a.k || "") ? 1 : 0;
    }).slice(0, 80);
  }
  function searchBody(q) {
    if (sqNorm(q).length < 2) return '<div class="card srlist"><div class="srnote">اكتب حرفين على الأقل. البحث بيلف على كل المهام والملاحظات والمواعيد والمصروفات واللحظات والمواد، من أول يوم لآخر يوم.</div></div>';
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
    return '<div class="pgh"><b>بحث</b></div><div class="card"><div class="sqbox"><span class="si"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg></span><input type="search" id="sq" value="' + P.esc(q) + '" placeholder="مهمة، ملاحظة، موعد، ملف…" autocomplete="off" enterkeyhint="search"></div></div><div id="sres">' + searchBody(q) + "</div>";
  }
  return { sqNorm, searchHits, searchBody, searchView };
}

// src/screens/feedsview.ts
var feedsview_exports = {};
__export(feedsview_exports, {
  feedsPage: () => feedsPage
});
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
    h += '<div class="card"><div class="muted" style="font-size:12px">مواعيد المستورد بتتحدّث من المصدر كل ما تفتح التطبيق، وأي تعديل عليها في يومي بيرجع زي ما هو في المصدر. حذف التقويم بيشيل مواعيده كلها مرة واحدة.</div></div>';
    h += "</div>";
    return h;
  }
  return { feedsView };
}

// src/data/study.ts
var study_exports = {};
__export(study_exports, {
  study: () => study
});
function study(P) {
  function studyData() {
    if (!P.goals.study || typeof P.goals.study !== "object") P.goals.study = {};
    var s = P.goals.study;
    if (!Array.isArray(s.subs)) s.subs = [];
    if (!Array.isArray(s.files)) s.files = [];
    s.subs = s.subs.filter(function(x) {
      return x && x.id;
    }).map(function(x) {
      return { id: String(x.id), name: String(x.name || "مادة"), exam: /^\d{4}-\d{2}-\d{2}$/.test(String(x.exam || "")) ? x.exam : "", note: String(x.note || "") };
    });
    s.files = s.files.filter(function(x) {
      return x && x.id && x.sub;
    }).map(function(x) {
      return { id: String(x.id), sub: String(x.sub), name: String(x.name || "ملف"), size: +x.size || 0, added: +x.added || 0 };
    });
    return s;
  }
  function stSub(id) {
    return studyData().subs.filter(function(x) {
      return x.id === String(id);
    })[0] || null;
  }
  function stFileRec(id) {
    return studyData().files.filter(function(x) {
      return x.id === String(id);
    })[0] || null;
  }
  function stFilesOf(sub) {
    return studyData().files.filter(function(x) {
      return x.sub === String(sub);
    }).sort(function(a, b) {
      return b.added - a.added;
    });
  }
  function stLeft(k) {
    if (!k) return null;
    return Math.round((P.parse(k) - P.parse(P.todayKey())) / 864e5);
  }
  function stDays(n) {
    if (n === 1) return "يوم واحد";
    if (n === 2) return "يومين";
    if (n >= 3 && n <= 10) return n + " أيام";
    return n + " يوم";
  }
  function stLeftTxt(n) {
    if (n === null) return "من غير يوم";
    if (n === 0) return "النهارده";
    if (n === 1) return "بكرة";
    if (n === 2) return "بعد بكرة";
    if (n > 0) return "باقي " + stDays(n);
    if (n === -1) return "كان امبارح";
    return "عدّى من " + stDays(Math.abs(n));
  }
  function stDisp(n) {
    return String(n || "").replace(/\.pdf$/i, "");
  }
  function stSorted() {
    return studyData().subs.slice().sort(function(a, b) {
      if (!a.exam && !b.exam) return a.name < b.name ? -1 : 1;
      if (!a.exam) return 1;
      if (!b.exam) return -1;
      return a.exam < b.exam ? -1 : a.exam > b.exam ? 1 : 0;
    });
  }
  function stNearest() {
    var tk = P.todayKey(), best = null;
    stSorted().forEach(function(s) {
      if (!s.exam || s.exam < tk) return;
      if (!best || s.exam < best.exam) best = s;
    });
    return best;
  }
  function stSize(n) {
    if (!n) return "";
    if (n < 1048576) return Math.max(1, Math.round(n / 1024)) + " كيلو";
    return Math.round(n / 1048576 * 10) / 10 + " ميجا";
  }
  return { studyData, stSub, stFileRec, stFilesOf, stLeft, stDays, stLeftTxt, stDisp, stSorted, stNearest, stSize };
}

// src/screens/studyview.ts
var studyview_exports = {};
__export(studyview_exports, {
  studyView: () => studyView
});
function studyView(P) {
  function stEdit(id) {
    var s = id ? P.stSub(id) : null;
    P.stUI = { id: id || "", name: s ? s.name : "", exam: s && s.exam || "", note: s && s.note || "", ym: s && s.exam ? s.exam.slice(0, 7) : P.todayKey().slice(0, 7), pick: false };
    stEditDraw();
  }
  function stCalHtml() {
    var u = P.stUI, ym = u.ym || P.todayKey().slice(0, 7), y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1;
    var lead = P.wIdx(y + "-" + P.p2(m + 1) + "-01"), n = P.daysIn(y, m), tk = P.todayKey(), h = "";
    h += '<div class="h"><button type="button" class="btn ghost sm" data-act="dpPrev" aria-label="الشهر اللي قبله">›</button><b>' + P.MONTHS[m] + " " + y + '</b><button type="button" class="btn ghost sm" data-act="dpNext" aria-label="الشهر اللي بعده">‹</button></div><div class="g">';
    ["سبت", "أحد", "اثن", "ثلا", "أرب", "خمي", "جمع"].forEach(function(w) {
      h += '<span class="wd">' + w + "</span>";
    });
    for (var i = 0; i < lead; i++) h += "<span></span>";
    for (var d = 1; d <= n; d++) {
      var k = y + "-" + P.p2(m + 1) + "-" + P.p2(d);
      h += '<button type="button" class="d' + (k === u.exam ? " on" : "") + (k === tk ? " today" : "") + '" data-act="dpPick" data-arg="' + k + '" aria-label="' + P.longDate(k) + '">' + d + "</button>";
    }
    h += "</div>" + (u.exam ? '<div class="foot"><button type="button" class="btn ghost sm" data-act="dpClear">امسح اليوم</button></div>' : "");
    return h;
  }
  function dpPaint() {
    var u = P.stUI;
    if (!u) return;
    var b = P.gid("stE");
    if (b) b.innerHTML = "<b>" + (u.exam ? P.longDate(u.exam) : "اختار اليوم") + "</b><span>" + (u.exam ? u.exam : "من غير يوم") + "</span>";
    var c = P.gid("stCal");
    if (c) c.innerHTML = u.pick ? '<div class="dpcal">' + stCalHtml() + "</div>" : "";
  }
  function stEditDraw() {
    var old = P.gid("stBox");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var u = P.stUI;
    if (!u) return;
    var box = document.createElement("div");
    box.id = "stBox";
    box.className = "edb";
    box.innerHTML = '<div class="sh" role="dialog" aria-label="مادة"><h3>' + (u.id ? "تعديل المادة" : "مادة جديدة") + '</h3><div class="bd"><div><label class="field-label" for="stN">اسم المادة</label><input type="text" id="stN" value="' + P.esc(u.name) + '" placeholder="مثال: فيزياء ١" autocomplete="off"></div><div><span class="field-label">يوم الامتحان</span><button type="button" class="dp" id="stE" data-act="dpOpen"><b>—</b><span></span></button><div id="stCal"></div></div><div><label class="field-label" for="stM">ملاحظة (اختياري)</label><input type="text" id="stM" value="' + P.esc(u.note) + '" placeholder="الوقت أو اللجنة"></div></div><div class="acts"><button class="btn primary" data-act="stsave">حفظ</button><button class="btn" data-act="stcancel">إلغاء</button>' + (u.id ? '<button class="btn" data-act="stdelsub" style="color:var(--danger)">احذف</button>' : "") + "</div></div>";
    document.body.appendChild(box);
    dpPaint();
  }
  function studyView2() {
    P.stSeed();
    var subs = P.stSorted(), near = P.stNearest(), h = "";
    h += '<div class="pgh"><b>الدراسة</b><button class="btn sm" data-act="stnewsub">+ مادة</button></div>';
    if (near) {
      var nn = P.stLeft(near.exam), nf = P.stFilesOf(near.id).length;
      h += '<div class="card stband"><div class="stband-h"><span class="tag">أقرب امتحان</span><b class="num">' + P.stLeftTxt(nn) + '</b></div><div class="stband-n">' + P.esc(near.name) + '</div><div class="stband-m">' + P.longDate(near.exam) + (near.note ? " · " + P.esc(near.note) : "") + (nf ? " · " + nf + " ملف" : " · مفيش ملفات") + "</div></div>";
    }
    if (!subs.length) {
      h += '<div class="card"><div class="muted" style="font-size:14px;line-height:1.6">ابدأ بمادة واحدة: اسمها ويوم امتحانها، وبعد كده ارفع ملفاتها.</div><button class="btn primary" data-act="stnewsub" style="width:100%;margin-top:12px">+ مادة جديدة</button></div>';
    }
    subs.forEach(function(s) {
      var fs = P.stFilesOf(s.id), n = P.stLeft(s.exam);
      h += '<div class="card stsub"><div class="stsub-h"><div style="min-width:0"><b>' + P.esc(s.name) + '</b><span class="stsub-m' + (n !== null && n >= 0 && n <= 3 ? " soon" : "") + '">' + (s.exam ? P.longDate(s.exam) + " · " + P.stLeftTxt(n) : "من غير يوم امتحان") + (s.note ? " · " + P.esc(s.note) : "") + '</span></div><span class="stbadge num">' + (fs.length ? fs.length + " ملف" : "فاضي") + "</span></div>";
      if (fs.length) {
        h += '<ul class="list stfiles">' + fs.map(function(f) {
          return '<li><span class="pdfi">PDF</span><button class="tx" data-act="stopen" data-arg="' + f.id + '" style="background:none;border:0;padding:0;text-align:right;color:inherit;font:inherit;flex:1;min-width:0"><b>' + P.esc(P.stDisp(f.name)) + "</b><small>" + (P.stSize(f.size) || "ملف") + '</small></button><button class="x" data-act="stdel" data-arg="' + f.id + '" aria-label="احذف الملف">×</button></li>';
        }).join("") + "</ul>";
      }
      h += '<div class="row" style="gap:8px;margin-top:' + (fs.length ? "8px" : "12px") + '"><button class="btn sm" data-act="stpick" data-arg="' + s.id + '">+ ارفع PDF</button><button class="btn ghost sm" data-act="stedit" data-arg="' + s.id + '">تعديل</button></div><input class="stfile" type="file" accept="application/pdf,.pdf" id="stf-' + s.id + '"></div>';
    });
    h += '<div class="muted" style="font-size:11.5px;line-height:1.6;padding:2px 4px">الملفات محفوظة على الجهاز اللي رفعتها منه. المواد وأيام الامتحانات وقايمة الملفات بتتزامن مع كل أجهزتك.</div>';
    return h;
  }
  return { stEdit, stCalHtml, dpPaint, stEditDraw, studyView: studyView2 };
}

// src/screens/habitsview.ts
var habitsview_exports = {};
__export(habitsview_exports, {
  habitsView: () => habitsView
});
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
        var dn2 = Math.min(x.n, Math.round((parse(k) - parse(x.s)) / 864e5) + 1);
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
    return (P.cgIn(k) ? P.cgPage(k, d) : "") + habitsPage0(k, d);
  }
  function habsxView() {
    var f = P.ui.hf = P.ui.hf || { perm: true, n: 30, lv: false, t: "", lvs: [], q: false }, ed = P.ui.hedit, tk = P.todayKey();
    var h = '<div class="pgh"><b style="color:var(--camp)">العادات</b></div>';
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
        var passed2 = Math.max(0, Math.min(x.n, Math.round((parse(tk) - parse(x.s)) / 864e5) + 1)), left = Math.max(0, x.n - passed2);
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

// src/data/calc.ts
var calc_exports = {};
__export(calc_exports, {
  PR: () => PR,
  SPC: () => SPC,
  WRD: () => WRD,
  calcDsc: () => calcDsc,
  calcFxm: () => calcFxm,
  calcNextP: () => calcNextP,
  calcPf: () => calcPf,
  calcPrayN: () => calcPrayN,
  calcPtimes: () => calcPtimes,
  calcSpGroups: () => calcSpGroups,
  calcSpName: () => calcSpName,
  calcSpTotal: () => calcSpTotal,
  calcWdN: () => calcWdN
});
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
var WRD = [["quran", "ورد القرآن"], ["am", "أذكار الصباح"], ["pm", "أذكار المساء"], ["sl", "أذكار النوم"], ["sn", "السنن الرواتب"], ["du", "الضحى"], ["wt", "الوتر"]];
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
var camp_exports = {};
__export(camp_exports, {
  EVT: () => EVT,
  campEnd: () => campEnd,
  campGStat: () => campGStat,
  campInfo: () => campInfo,
  campKeysFor: () => campKeysFor,
  campProg: () => campProg,
  campSum: () => campSum,
  campSumLine: () => campSumLine,
  carryList: () => carryList,
  cgIn: () => cgIn,
  evName: () => evName,
  hl: () => hl
});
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
var ics_exports = {};
__export(ics_exports, {
  icsDate: () => icsDate,
  icsParse: () => icsParse,
  icsProp: () => icsProp,
  icsRepeat: () => icsRepeat,
  icsText: () => icsText,
  icsUn: () => icsUn
});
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
var feeds_exports = {};
__export(feeds_exports, {
  feedErr: () => feedErr,
  feedEvId: () => feedEvId,
  feedFetch: () => feedFetch,
  feedHost: () => feedHost,
  feedMoodleFix: () => feedMoodleFix,
  feedStore: () => feedStore,
  h32: () => h32
});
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

// src/data/calgrid.ts
var calgrid_exports = {};
__export(calgrid_exports, {
  calGrid: () => calGrid
});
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
var appts_exports = {};
__export(appts_exports, {
  appointments: () => appointments
});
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
        P.toast("الإشعارات مقفولة ليومي — الموعد مش هينبّهك. الإعدادات › التطبيقات › يومي › الإشعارات");
        return;
      }
      if (s.exact === false) {
        if (first && confirm("عشان التنبيه يجي في ميعاد الموعد بالظبط، لازم تسمح لـ يومي بـ«المنبهات والتذكيرات». أفتحلك الإعدادات؟"))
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
var phonecal_exports = {};
__export(phonecal_exports, {
  phoneCal: () => phoneCal
});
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

// src/data/learn.ts
var learn_exports = {};
__export(learn_exports, {
  cmdForget: () => cmdForget,
  cmdForgetAll: () => cmdForgetAll,
  cmdLearnGet: () => cmdLearnGet,
  cmdLearnList: () => cmdLearnList,
  cmdNorm: () => cmdNorm2
});
function cmdNorm2(s) {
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
  const k = cmdNorm2(s);
  return k ? D.learn[k] || null : null;
}
function cmdLearnList(D) {
  return Object.keys(D.learn).map((k) => ({ k, raw: D.learn[k].raw || k, t: D.learn[k].t || 0 })).sort((a, b) => b.t - a.t);
}
function cmdForget(D, k) {
  delete D.learn[k];
}
function cmdForgetAll(D) {
  D.learn = {};
}

// src/screens/calendar.ts
var calendar_exports = {};
__export(calendar_exports, {
  calendarPage: () => calendarPage
});
function calendarPage(P) {
  function calView() {
    P.calEnsure();
    var y = P.ui.cY, m = P.ui.cM, tk = P.todayKey(), ks = P.calCells(), sel = P.ui.cSel || tk;
    if (P.monthOf(sel) !== m || +sel.slice(0, 4) !== y) sel = y === (/* @__PURE__ */ new Date()).getFullYear() && m === (/* @__PURE__ */ new Date()).getMonth() ? tk : y + "-" + P.p2(m + 1) + "-01";
    var h = '<div class="pgh"><b>التقويم</b>' + (P.calNative() && P.CAL.granted ? '<button class="btn sm" data-act="calrefresh">تحديث</button>' : "") + "</div>";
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
    if (!P.calNative()) h += '<div class="calnote">تقويم الموبايل بيظهر جوه تطبيق أندرويد بس. اللي هنا مواعيد يومي.</div>';
    else if (P.CAL.err) h += '<div class="calnote">' + P.esc(P.CAL.err) + "</div>";
    h += "</div>";
    h += '<div class="card calday"><h2>' + P.longDate(sel) + "</h2>";
    var evList = P.calAll(sel);
    if (evList.length) h += '<ul class="list calev">' + evList.map(function(e) {
      var mt = P.calMeta(e);
      return '<li data-act="calev" data-arg="' + P.esc(String(e.eventId || "")) + "|" + (+e.begin || 0) + "|" + P.esc(e.recId || "") + "|" + P.esc(e.recDay || "") + '"><span class="tx"><span class="l1"><span class="cdot" style="background:' + P.esc(e.color || "var(--accent)") + '"></span><b>' + P.esc(e.title) + '</b><small class="num">' + P.calTime(e) + "</small></span>" + (mt ? '<em class="l2">' + mt + "</em>" : "") + "</span></li>";
    }).join("") + "</ul>";
    else if (P.calNative() && P.CAL.granted) h += '<div class="empty">' + (P.CAL.busy ? "بنجيب مواعيد اليوم…" : "مفيش مواعيد في اليوم ده.") + "</div>";
    h += '<div class="own-h">مواعيد يومي · توقيت مطاي</div><ul class="list calev">' + P.calOwnTimes(sel).map(function(o) {
      return '<li><span class="tx"><span class="l1"><span class="cdot" style="background:var(--accent)"></span><b>' + P.esc(o.n) + '</b><small class="num">' + P.pf(o.t) + "</small></span></span></li>";
    }).join("") + "</ul></div>";
    h += '<button class="card mcard" data-act="feedopen"><span class="mc-h"><span class="fold-t"><b>استيراد تقويم</b><small class="num">' + (P.feeds().length || "") + '</small></span><i class="chev" aria-hidden="true">‹</i></span><span class="fold-pv">مواعيد Moodle أو أي ملف ics</span></button>';
    if (!P.calNative()) {
      h += '<div class="card"><div class="muted" style="font-size:13px">إضافة موعد للتقويم متاحة في تطبيق أندرويد.</div></div>';
    } else if (!P.CAL.granted) {
      h += '<div class="card"><b style="font-size:16px">محتاجين إذن التقويم</b><div class="muted" style="font-size:13px;margin-top:6px">يومي بيقرا مواعيد فونك ويعرضها هنا، ويقدر يضيف موعد جديد. مفيش حاجة بتطلع من الفون.</div><button class="btn primary" data-act="calask" style="margin-top:12px;width:100%">' + (P.CAL.asked ? "جرّب تسمح تاني" : "اسمح بالتقويم") + '</button><div class="muted" style="font-size:12px;margin-top:8px">لو شاشة الإذن مش ظاهرة: الإعدادات › التطبيقات › يومي › الأذونات › التقويم.</div></div>';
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
    h += '<div class="muted" style="font-size:13px">التقويم: ' + P.esc(c ? P.calLabel(c) : "يومي") + "</div>" + (rec && rec.feed ? '<div class="muted" style="font-size:12px">مستورد من: ' + P.esc(P.feedLabel(rec.feed) || "تقويم") + "</div>" : "") + (P.calNative() ? "" : '<div class="muted" style="font-size:12px">التعديل هنا في يومي، وبيتزامن مع تقويم الفون أول ما تفتح التطبيق.</div>') + '<div class="acts"><button class="btn primary" data-act="calevsave">حفظ</button><button class="btn" data-act="calevcancel">إلغاء</button><button class="btn" data-act="calevdel" style="color:var(--danger)">احذف</button></div>';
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

// <stdin>
(function() {
  "use strict";
  function gid(id) {
    return document.getElementById(id);
  }
  function tgt(e) {
    return e && e.target;
  }
  var LS2 = "yawmi.v1";
  var APP_VER = { name: "0.1.95" };
  var MONTHS2 = MONTHS, WD2 = WD, WDS2 = WDS;
  function p23(n) {
    return p22(n);
  }
  function key2(d) {
    return key(d);
  }
  function parse3(k) {
    return parse2(k);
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
  function todayKey3() {
    return todayKey2();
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
    dayKey: todayKey3(),
    mY: (/* @__PURE__ */ new Date()).getFullYear(),
    mM: (/* @__PURE__ */ new Date()).getMonth(),
    sel: {},
    cY: (/* @__PURE__ */ new Date()).getFullYear(),
    cM: (/* @__PURE__ */ new Date()).getMonth(),
    cSel: todayKey3(),
    cs: {},
    eMode: "week",
    eAnchor: todayKey3(),
    gMode: "week",
    gAnchor: todayKey3(),
    dsub: "pray"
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
    return (h % 12 || 12) + ":" + p23(d.getMinutes()) + " " + (h >= 12 ? "م" : "ص");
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
  var norm2 = norm, getDay3 = getDay2, editDay2 = editDay;
  function saveLocal2() {
    saveLocal(lsFull);
  }
  function loadLocal2() {
    loadLocal(normMom);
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
  var QK = LS2 + ".q", retry = { n: 0 };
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
  var CMD_NUMW2 = CMD_NUMW, CMD_SECS2 = CMD_SECS, CMD_SECNAME2 = CMD_SECNAME, CMD_WDS2 = CMD_WDS;
  var cmdNumConvert2 = cmdNumConvert, cmdLoose2 = cmdLoose, cmdRe2 = cmdRe, cmdCat2 = cmdCat, cmdStripRaw2 = cmdStripRaw;
  var HOURS = hours({ get CMDLOG() {
    return typeof CMDLOG !== "undefined" ? CMDLOG : [];
  }, cmdSaveLog: function() {
    if (typeof cmdSaveLog === "function") cmdSaveLog();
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
  var FIND = find({ getDay: getDay3, cmdNorm: function(x) {
    return cmdNorm(x);
  }, cmdDays: function() {
    return FIND.cmdDays();
  }, get days() {
    return days;
  }, addDays: addDays2, todayKey: todayKey3, get cmdDayWord() {
    return cmdDayWord;
  }, get cmdDateTxt() {
    return cmdDateTxt;
  } });
  function cmdFind(kind, q, dayHint) {
    return FIND.cmdFind(kind, q, dayHint);
  }
  function cmdPick(list) {
    return FIND.cmdPick(list);
  }
  var CMD_VLEX = [
    "الغي",
    "الغى",
    "الغاء",
    "الغيه",
    "كنسل",
    "كانسل",
    "امسح",
    "امسحي",
    "احذف",
    "شيل",
    "شيلها",
    "ضيف",
    "ضيفلي",
    "اضف",
    "اضيف",
    "زود",
    "زودلي",
    "حط",
    "حطلي",
    "سجل",
    "سجللي",
    "اعمل",
    "خلي",
    "عايز",
    "عاوز",
    "فكرني",
    "ذكرني",
    "نبهني",
    "افتكرني",
    "خلصت",
    "خلص",
    "علم",
    "عملتها",
    "تم",
    "غير",
    "عدل",
    "اجل",
    "مد",
    "قدم",
    "افتح",
    "افتحلي",
    "وريني",
    "وديني",
    "خدني",
    "روح",
    "خش",
    "ادخل",
    "اذهب",
    "صرفت",
    "دفعت",
    "اشتريت",
    "صرف",
    "دفع",
    "عرض"
  ];
  var CMD_WLEX = ["النهارده", "بكره", "امبارح", "غدا"];
  var PLANW = planWords({ CMD_SECNAME: CMD_SECNAME2, get cmdClockTxt() {
    return cmdClockTxt;
  }, get cmdClockWords() {
    return cmdClockWords;
  }, cmdDayPhrase: function(k) {
    return cmdDayPhrase(k);
  }, get cmdDigits() {
    return cmdDigits;
  }, cmdNoun: function(k) {
    return cmdNoun(k);
  }, get cmdTimeFromMs() {
    return cmdTimeFromMs;
  }, get cmdTimeFromR() {
    return cmdTimeFromR;
  }, getDay: getDay3 });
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
  globalThis.__yawmi = { p2: p23, key: key2, parse: parse3, addDays: addDays2, wIdx: wIdx2, weekStart: weekStart2, daysIn: daysIn2, dayNum: dayNum2, longDate: longDate2, rangeLabel: rangeLabel2, monthWeeks: monthWeeks2, digits, r2, esc, norm: norm2, cmdNumConvert: cmdNumConvert2, cmdHourName, cmdLoose: cmdLoose2, P: parse_exports, W: when_exports, S: sanitize_exports, SHX: share_exports, K: calc_exports, CMP: camp_exports, ICS: ics_exports, FEED: feeds_exports, CALG: calgrid_exports, APPT: appts_exports, PHONECALX: phonecal_exports, CALPAGE_X: calendar_exports, GUARDX: guards_exports, TITLEX: titles_exports, PLANX: plans_exports, CORE: dates_exports, TIME: time_exports, HOURX: hours_exports, FINDX: find_exports, PLANWORDS: planwords_exports, CHART: chart_exports, REVIEWX: review_exports, PRAYX: pray_exports, SPENDX: spend_exports, DAYPANELX: daypanel_exports, DAYVIEWX: dayview_exports, MONTHVIEWX: monthview_exports, CARRYX: carry_exports, SLEEPX: sleep_exports, CAMPVIEWX: campview_exports, HABITSX: habits_exports, HABVIEWX: habitsview_exports, CAMPSTATSX: campstats_exports, WHEREX: whereview_exports, SEARCHX: search_exports, FEEDSVIEWX: feedsview_exports, STUDY2: study_exports, STUDYVIEWX: studyview_exports, LRN: learn_exports, buildReminders, store, storeNorm: norm, storeGet: getDay2, storeEdit: editDay, storeSave: saveLocal, storeLoad: loadLocal };
})();
