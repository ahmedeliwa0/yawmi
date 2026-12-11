/* The edit sheet: one panel that edits whatever he tapped — a task, a note, a goal, an
   expense or a ride. Same markup and the same field ids as before; the actions that save
   it stay in the page. */

export interface SheetDeps {
  gid(id: string): any;
  editDay(k: string): any;
  esc(s: any): string;
  /** the day currently open */
  dayKey(): string;
  /** his goals, for editing a goal */
  goals(): any;
  /** the expense categories */
  SPC: any[][];
  doc(): Document;
}

let edUI: any = null;

export function edState(): any { return edUI }

export function edClose(D: SheetDeps): void {
  const b = D.gid('edBox');
  if (b && b.parentNode) b.parentNode.removeChild(b);
  edUI = null;
}

export function edOpen(D: SheetDeps, kind: string, id: string): void {
  const dayKey = D.dayKey();
  const d = D.editDay(dayKey);
  let it: any = null, h = '', ttl = '';
  const f = (a: any[]) => (a || []).filter((x: any) => x.id === id)[0];
  if (kind === 'task') it = f(d.tasks);
  else if (kind === 'note') it = f(d.notes);
  else if (kind === 'spend') it = f(d.expenses);
  else if (kind === 'bike') it = f(d.bike);
  else if (kind === 'glow') it = (D.goals().g || []).filter((x: any) => x.id === id)[0];
  if (!it) return;
  edClose(D);
  edUI = { kind, id, day: dayKey };
  if (kind === 'task' || kind === 'note' || kind === 'glow') {
    ttl = kind === 'task' ? 'تعديل المهمة' : kind === 'glow' ? 'تعديل الهدف' : 'تعديل الملاحظة';
    h = '<textarea id="edTx" rows="3">' + D.esc(it.t || '') + '</textarea>' +
      ((kind === 'task' || kind === 'glow') ? '<label class="field-label" for="edRm" style="margin-top:10px">وقت التنبيه (اختياري)</label><input type="time" id="edRm" value="' + D.esc(it.r || '') + '">' : '') +
      (kind === 'glow' ? '<label class="field-label" for="edLs" style="margin-top:10px">آخر خطوة وصلتلها</label><input type="text" id="edLs" value="' + D.esc(it.ls || '') + '"><label class="field-label" for="edNx" style="margin-top:10px">الخطوة الجاية</label><input type="text" id="edNx" value="' + D.esc(it.nx || '') + '"><label class="field-label" for="edHz" style="margin-top:10px">نوع الهدف</label><select id="edHz"><option value="">عادي</option><option value="m"' + (it.hz === 'm' ? ' selected' : '') + '>هدف الشهر</option><option value="y"' + (it.hz === 'y' ? ' selected' : '') + '>هدف السنة</option></select><label class="field-label" for="edDl" style="margin-top:10px">آخر ميعاد (اختياري)</label><input type="date" id="edDl" value="' + D.esc(it.dl || '') + '"><label class="field-label" for="edSt" style="margin-top:10px">الخطوات (سطر لكل خطوة)</label><textarea id="edSt" rows="4" placeholder="خطوة 1&#10;خطوة 2">' + D.esc((it.st || []).map((y: any) => y.t).join('\n')) + '</textarea>' : '');
  } else if (kind === 'spend') {
    ttl = 'تعديل المصروف';
    h = '<select id="edCat">' + D.SPC.map((p: any[]) => '<option value="' + p[0] + '"' + (p[0] === it.c ? ' selected' : '') + '>' + p[1] + '</option>').join('') + '</select>' +
      '<div class="fr"><div><label class="field-label" for="edAmt">المبلغ (جنيه)</label><input type="text" id="edAmt" inputmode="decimal" value="' + D.esc(it.a) + '" data-enter="edsave" autocomplete="off"></div></div>' +
      '<input type="text" id="edNote" placeholder="الوصف" value="' + D.esc(it.n || '') + '" data-enter="edsave" autocomplete="off">';
  } else {
    ttl = 'تعديل الرحلة';
    const hh = Math.floor((it.m || 0) / 60), mm = (it.m || 0) % 60;
    h = '<div class="fr"><div><label class="field-label" for="edKm">المسافة (كم)</label><input type="text" id="edKm" inputmode="decimal" value="' + D.esc(it.km) + '" data-enter="edsave" autocomplete="off"></div>' +
      '<div><label class="field-label" for="edH">ساعات</label><input type="text" id="edH" inputmode="decimal" value="' + (hh || '') + '" data-enter="edsave" autocomplete="off"></div>' +
      '<div><label class="field-label" for="edM">دقايق</label><input type="text" id="edM" inputmode="numeric" value="' + (mm || '') + '" data-enter="edsave" autocomplete="off"></div></div>';
  }
  const doc = D.doc();
  const box = doc.createElement('div');
  box.id = 'edBox'; box.className = 'edb'; box.setAttribute('data-act', 'edcancel');
  box.innerHTML = '<div class="sh" data-act="edstop" role="dialog" aria-label="' + ttl + '"><h3>' + ttl + '</h3>' + h + '<div class="acts"><button class="btn primary" data-act="edsave">حفظ</button><button class="btn" data-act="edcancel">إلغاء</button>' + (kind === 'task' ? '<button class="btn" data-act="eddel" style="color:var(--danger)">احذف</button>' : '') + '</div></div>';
  doc.body.appendChild(box);
  const fe: any = box.querySelector('textarea,input');
  if (fe) { fe.focus(); try { const n = fe.value.length; fe.setSelectionRange(n, n); } catch (e) {} }
}
