/* ---------- Share: export chosen sections up to today ---------- */
var SHARE_SEC = [
  ['cal', 'التقويم والمهام', ['evs', 'tasks']],
  ['spend', 'المصاريف', ['expenses', 'cash']],
  ['trips', 'الرحلات', ['bike']],
  ['pray', 'الصلاة والأذكار', ['pray', 'wd']],
  ['habits', 'العادات والأهداف', ['hb', 'glow', 'cg']],
  ['study', 'الدراسة', ['study']],
  ['notes', 'الملاحظات واللحظات', ['notes']],
  ['perf', 'الأداء والمراجعة', ['rv']],
  ['events', 'الأحداث (نوم وأكل وغيره)', ['ev']]
];
var SHARE_ON:any = {};
function shareEmpty(v){ return v == null || v === '' || (v instanceof Array && !v.length) || (typeof v === 'object' && !(v instanceof Array) && !Object.keys(v).length) }
function shareClock(ms){ var d = new Date(ms); return p2(d.getHours()) + ':' + p2(d.getMinutes()) }
function shareLine(f, it){
  if (f === 'evs') return it.del ? '' : 'موعد ' + shareClock(it.s) + ' ' + (it.t || '');
  if (f === 'tasks') return 'مهمة ' + (it.d ? '[تمت] ' : '') + (it.t || '') + (it.r ? ' ' + it.r : '');
  if (f === 'expenses') return 'مصروف ' + (it.a || 0) + ' جنيه ' + (it.n || it.c || '') + (it.at ? ' ' + it.at : '');
  if (f === 'bike') return 'رحلة ' + (it.km || 0) + ' كم في ' + (it.m || 0) + ' دقيقة' + (it.s ? ' من ' + it.s + ' لـ ' + (it.e || '') : '');
  if (f === 'notes') return 'ملاحظة ' + (it.at ? it.at + ' ' : '') + (it.t || '');
  if (f === 'study') return 'دراسة ' + Object.keys(it || {}).filter(function (x) { return x !== 'id' && it[x] !== '' && it[x] != null }).map(function (x) { return x + ': ' + it[x] }).join('، ');
  if (f === 'ev') return 'حدث ' + (it.k || '') + (it.at ? ' ' + shareClock(it.at) : '');
  return JSON.stringify(it);
}
function shareBuild(){
  var chosen = SHARE_SEC.filter(function (x) { return SHARE_ON[x[0]] }), tk = todayKey(), out = { app: 'يومي', exportedAt: new Date().toISOString(), upTo: tk, sections: chosen.map(function (x) { return x[0] }), days: {} };
  var fields = {}, lines = [], keys = Object.keys(days).filter(function (k) { return k <= tk }).sort(), i, j, c;
  chosen.forEach(function (x) { x[2].forEach(function (f) { fields[f] = x[0] }) });
  lines.push('بيانات يومي لحد ' + tk, 'اتصدّرت: ' + new Date().toLocaleString('ar-EG'), 'الأقسام: ' + chosen.map(function (x) { return x[1] }).join('، '), '');
  keys.forEach(function (k) {
    var d = days[k] || {}, rec = {}, ls = [];
    Object.keys(fields).forEach(function (f) {
      var v = d[f]; if (shareEmpty(v)) return;
      if (f === 'bike') v = v.map(function (b) { var o = {}; Object.keys(b).forEach(function (q) { if (q !== 'p') o[q] = b[q] }); return o });
      rec[f] = v;
      if (v instanceof Array) v.forEach(function (it) { var l = shareLine(f, it); if (l) ls.push(l) });
      else if (f === 'cash') ls.push('الكاش ' + v);
      else if (f === 'pray') ls.push('الصلاة: ' + PR.filter(function (x) { return v[x[0]] }).map(function (x) { return x[1] }).join('، '));
      else if (f === 'wd') ls.push('الأذكار والورد: ' + WRD.filter(function (x) { return v[x[0]] }).map(function (x) { return x[1] }).join('، '));
      else if (f === 'rv') ls.push('المراجعة: الطاقة ' + (v.e || '-') + '/5، المزاج ' + (v.m || '-') + '/5، التركيز ' + (v.f || '-') + '/5' + (v.l ? ' · ' + v.l : ''));
      else ls.push(f + ': ' + Object.keys(v).map(function (q) { return q + '=' + (typeof v[q] === 'object' ? JSON.stringify(v[q]) : v[q]) }).join('، '));
    });
    if (Object.keys(rec).length) { out.days[k] = rec; lines.push('== ' + k + ' ==', ls.join('\n'), '') }
  });
  if (SHARE_ON.habits) out.goals = goals;
  if (SHARE_ON.notes) { out.moments = Object.keys(moms).map(function (i2) { var m = moms[i2]; return { k: m.k, at: m.at, t: m.t } }).filter(function (m) { return m.k <= tk }); out.moments.forEach(function (m) { lines.push('لحظة ' + m.k + ' ' + (m.at || '') + ': ' + (m.t || '')) }) }
  var n = Object.keys(out.days).length;
  lines.splice(3, 0, 'عدد الأيام: ' + n);
  return { json: JSON.stringify(out, null, 1), text: lines.join('\n'), days: n };
}
function shareClose(){ var e = gid('shareSheet'); if (e) e.remove() }
function shareDraw(){
  var e = gid('shareSheet'); if (!e) return;
  var all = SHARE_SEC.every(function (x) { return SHARE_ON[x[0]] });
  var h = '<div class="shp" role="dialog" aria-label="مشاركة البيانات"><div class="shh"><b>مشاركة البيانات</b><button type="button" data-act="shareclose" aria-label="إغلاق">✕</button></div>' +
    '<div class="shd">كل اللي اتسجل لحد النهارده ' + cmdDigits(new Date().getDate()) + ' ' + MONTHS[new Date().getMonth()] + '. بتختار تبعته فين بنفسك.</div>' +
    '<button type="button" class="shi" data-act="shareall" aria-pressed="' + all + '"><span class="shk">' + (all ? '✓' : '') + '</span>كل البيانات</button><div class="shs">';
  SHARE_SEC.forEach(function (x) { h += '<button type="button" class="shi" data-act="sharetog" data-arg="' + x[0] + '" aria-pressed="' + !!SHARE_ON[x[0]] + '"><span class="shk">' + (SHARE_ON[x[0]] ? '✓' : '') + '</span>' + x[1] + '</button>' });
  h += '</div><button type="button" class="shg" data-act="sharego"' + (SHARE_SEC.some(function (x) { return SHARE_ON[x[0]] }) ? '' : ' disabled') + '>مشاركة</button></div>';
  e.innerHTML = h;
}
function shareOpen(){
  shareClose(); SHARE_SEC.forEach(function (x) { SHARE_ON[x[0]] = true });
  var e = document.createElement('div'); e.id = 'shareSheet'; document.body.appendChild(e); shareDraw();
}
function shareGo(){
  var b = shareBuild(), tk = todayKey(), nm = 'yawmi-' + tk;
  var files = [new File([b.text], nm + '.txt', { type: 'text/plain' }), new File([b.json], nm + '.json', { type: 'application/json' })];
  var done = function () { toast('تمت المشاركة'); shareClose() };
  var dl = function () {
    files.forEach(function (f, i) { setTimeout(function () { var u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u) }, 4000) }, i * 400) });
    toast('نزّلت الملفين'); shareClose();
  };
  try {
    if (navigator.canShare && navigator.canShare({ files: files })) { navigator.share({ files: files, title: 'بيانات يومي لحد ' + tk }).then(done).catch(function (er) { if (er && er.name === 'AbortError') return; dl() }); return }
  } catch (er) {}
  dl();
}
