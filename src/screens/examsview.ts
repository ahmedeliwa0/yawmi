/* The exams page: the next exam, the whole schedule as one compact table, the form for an
   exam he types himself, and the calendar link. Reads state; the actions live next door. */

export interface ExamsViewDeps {
  exams(): any[];
  link(): string;
  at(): number;
  err(): string;
  defaultUrl: string;
  nextExam(now: number): any;
  daysTo(from: string, to: string): number;
  esc(s: any): string;
  longDate(k: string): string;
  wd(k: string): string;
  todayKey(): string;
  key(d: Date): string;
  p2(n: number): string;
  agoTxt(ms: number): string;
  ui: any;
}

export function examsPage(P: ExamsViewDeps) {
function xClock(ms: number): string {
  var d = new Date(+ms), h = d.getHours();
  return (h % 12 || 12) + (d.getMinutes() ? ':' + P.p2(d.getMinutes()) : '');
}
function xRange(s: number, e: number): string {
  var a = new Date(+s), b = new Date(+e);
  var t1 = xClock(s), t2 = xClock(e);
  var ap1 = a.getHours() >= 12 ? 'م' : 'ص', ap2 = b.getHours() >= 12 ? 'م' : 'ص';
  return ap1 === ap2 ? (t1 + '–' + t2 + ' ' + ap2) : (t1 + ' ' + ap1 + ' – ' + t2 + ' ' + ap2);
}
function xDay(k: string): string {
  var d = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10), 12);
  return P.wd(k) + ' ' + d.getDate() + '/' + (d.getMonth() + 1);
}
function xCount(n: number): string {
  if (!n) return 'مفيش امتحانات';
  if (n === 1) return 'امتحان واحد';
  if (n === 2) return 'امتحانين';
  return n + ' امتحانات';
}
function xLeft(k: string): string {
  var d = P.daysTo(P.todayKey(), k);
  if (d < 0) return '';
  if (d === 0) return 'النهارده';
  if (d === 1) return 'بكرة';
  if (d === 2) return 'بعد بكرة';
  return 'فاضل ' + d + ' أيام';
}
function xRow(x: any, now: number, nextId: string): string {
  var k = P.key(new Date(+x.s));
  var cls = 'exr' + (x.e < now ? ' past' : '') + (x.id === nextId ? ' next' : '');
  return '<button class="' + cls + '" data-act="xeditopen" data-arg="' + P.esc(x.id) + '">' +
    '<span class="exn">' + P.esc(x.n) + (x.c ? '<small class="excode">' + P.esc(x.c) + '</small>' : '') + '</span>' +
    '<span class="exd num">' + P.esc(xDay(k)) + '</span>' +
    '<span class="ext num">' + P.esc(xRange(+x.s, +x.e)) + '</span></button>';
}
function xForm(): string {
  var id = P.ui.xEdit || '';
  var cur = id ? P.exams().filter(function (x) { return x.id === id })[0] : null;
  var tk = P.todayKey();
  var dk = cur ? P.key(new Date(+cur.s)) : tk;
  var s1 = cur ? (P.p2(new Date(+cur.s).getHours()) + ':' + P.p2(new Date(+cur.s).getMinutes())) : '09:00';
  var e1 = cur ? (P.p2(new Date(+cur.e).getHours()) + ':' + P.p2(new Date(+cur.e).getMinutes())) : '11:00';
  var h = '<div class="card"><h2>' + (cur ? 'عدّل الامتحان' : 'امتحان جديد') + '<small>' + P.esc(P.longDate(dk)) + '</small></h2>' +
    '<label class="field-label" for="xN">المادة</label>' +
    '<input type="text" id="xN" value="' + P.esc(cur ? cur.n : '') + '" placeholder="مثال: الرياضيات (0)" data-enter="xsave" autocomplete="off">' +
    '<div class="row" style="gap:8px;margin-top:10px">' +
    '<div style="flex:1 1 130px"><label class="field-label" for="xD">اليوم</label><input type="date" id="xD" value="' + P.esc(dk) + '"></div>' +
    '<div style="flex:1 1 80px"><label class="field-label" for="xS">من</label><input type="time" id="xS" value="' + P.esc(s1) + '"></div>' +
    '<div style="flex:1 1 80px"><label class="field-label" for="xE">لـ</label><input type="time" id="xE" value="' + P.esc(e1) + '"></div></div>' +
    '<label class="field-label" for="xL" style="margin-top:10px">المكان (اختياري)</label>' +
    '<input type="text" id="xL" value="' + P.esc(cur ? (cur.loc || '') : '') + '" placeholder="مثال: قاعة 3" autocomplete="off">' +
    '<div class="row" style="gap:8px;margin-top:14px">' +
    '<button class="btn primary" style="flex:1" data-act="xsave">حفظ</button>' +
    '<button class="btn" style="flex:1" data-act="xaddclose">إلغاء</button>' +
    (cur ? '<button class="btn" style="color:var(--danger)" data-act="xdel" data-arg="' + P.esc(cur.id) + '">احذف</button>' : '') +
    '</div>' +
    '<div class="muted" style="font-size:12px;margin-top:8px">الامتحان بيتحفظ في الإدارة وبيظهر في التقويم في يومه.</div></div>';
  return h;
}
function examsView(): string {
  var list = P.exams(), now = Date.now(), nx = P.nextExam(now), tk = P.todayKey();
  var h = '<div class="pgh"><b>الامتحانات</b>' + (P.link() ? '<button class="btn sm" data-act="xrefresh">تحديث</button>' : '') + '</div>';
  h += '<div class="pg" style="--pc:var(--accent)">';

  if (nx) {
    var k = P.key(new Date(+nx.s)), lt = xLeft(k);
    h += '<div class="card exnext"><div class="muted" style="font-size:12px">الجاي</div>' +
      '<div class="row" style="justify-content:space-between;align-items:baseline;margin-top:4px;gap:8px">' +
      '<span class="exbig">' + P.esc(nx.n) + (nx.c ? '<small class="excode">' + P.esc(nx.c) + '</small>' : '') + '</span>' +
      (lt ? '<span class="chip num" style="pointer-events:none">' + P.esc(lt) + '</span>' : '') + '</div>' +
      '<div class="muted" style="font-size:13px;margin-top:6px">' + P.esc(P.longDate(k)) + ' · ' + P.esc(xRange(+nx.s, +nx.e)) +
      (nx.loc ? ' · ' + P.esc(nx.loc) : '') + '</div></div>';
  } else {
    h += '<div class="card"><div class="empty">' + (list.length ? 'الامتحانات كلها خلصت.' : 'مفيش امتحانات جاية.') + '</div></div>';
  }

  h += '<div class="card"><h2>الجدول كله <small class="num">' + P.esc(xCount(list.length)) + '</small></h2>';
  if (list.length) {
    h += '<div class="exhead"><span>المادة</span><span>اليوم</span><span>الوقت</span></div>';
    h += list.map(function (x: any) { return xRow(x, now, nx ? nx.id : '') }).join('');
  } else {
    h += '<div class="empty">لسه مفيش امتحانات. استوردهم من الرابط تحت، أو ضيفهم بإيدك.</div>';
  }
  h += '</div>';

  if (P.ui.xAdd) {
    h += xForm();
  } else {
    h += '<div class="card caladd"><button class="btn primary" data-act="xaddopen" style="width:100%">+ ضيف امتحان بإيدك</button></div>';
  }

  var lk = P.link();
  var st = P.at() ? ('آخر تحديث ' + P.agoTxt(P.at())) : 'لسه ما اتحدّثش';
  if (P.err()) st += ' · ' + P.err();
  h += '<div class="card"><b style="font-size:15px">جدول من رابط</b>' +
    '<div class="muted" style="font-size:13px;margin:6px 0 10px">الصق رابط تقويم فيه امتحاناتك (.ics). المواعيد بتنزل في التقويم، والرابط بيتحدّث لوحده كل ما تفتح التطبيق.</div>' +
    '<input type="url" id="xUrl" dir="ltr" value="' + P.esc(lk || P.defaultUrl) + '" placeholder="https://..." autocomplete="off">' +
    '<button class="btn primary" data-act="ximport" style="width:100%;margin-top:10px">استورد من الرابط</button>' +
    (lk ? '<div class="muted" style="font-size:12px;margin-top:10px">' + P.esc(st) + '</div>' +
      '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-act="xrefresh">حدّث دلوقتي</button>' +
      '<button class="btn sm" data-act="xdrop" style="color:var(--danger)">شيل الجدول المستورد</button></div>'
      : '<div class="muted" style="font-size:12px;margin-top:10px">اللي فوق ده رابط جدول المستوى الأول — لو عندك جدول تاني الصق رابطه مكانه.</div>') +
    '</div>';

  h += '<div class="card"><div class="muted" style="font-size:12px">الامتحانات اللي بتستوردها من الرابط بتتحدّث من المصدر، واللي بتضيفها بإيدك بتفضل زي ما هي. الاتنين بيظهروا في التقويم في يومهم.</div></div>';
  h += '</div>';
  return h;
}
  return { examsView };
}
