/* The exciting moments: a line, maybe a photo, filed under the day it happened. */
import type { Moment } from '../data/types';

export interface MomentDeps {
  uid(): string;
  esc(s: any): string;
  longDate(k: string): string;
  /** every moment, keyed by id */
  get moms(): Record<string, any>;
  /** the bits of screen state this needs (open lightbox, edit target, the draft photo) */
  get ui(): any;
  growMom(): void;
  raf(fn: () => void): void;
}

export function normMom(D: MomentDeps, d: any, id: string): any {
  d = d || {};
  return {
    id: String(d.id || id || D.uid()), k: String(d.k || ''), t: String(d.t || ''), at: String(d.at || ''),
    img: (typeof d.img === 'string' && d.img.indexOf('data:image/') === 0) ? d.img : null,
    aid: (typeof d.aid === 'string' && /^[0-9a-f]{32}$/.test(d.aid)) ? d.aid : null,
    u: (typeof d.u === 'number') ? d.u : 0,
  };
}

/** The moments filed under these day keys, oldest first. */
export function momsIn(D: MomentDeps, keys: string[]): any[] {
  const set: Record<string, number> = {};
  keys.forEach((x) => { set[x] = 1 });
  return Object.keys(D.moms).map((i) => D.moms[i]).filter((m) => set[m.k])
    .sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : (a.at < b.at ? -1 : a.at > b.at ? 1 : (a.u - b.u)));
}

export function momItem(D: MomentDeps, m: any, del?: boolean): string {
  return '<li class="ni"><span class="notetime num">' + D.esc(m.at) + '</span><span class="tx">' + (m.t ? '<span class="momtx">' + D.esc(m.t) + '</span>' : '') +
    (m.img ? '<img class="momimg" src="' + m.img + '" alt="صورة اللحظة" data-act="mombig" data-arg="' + m.id + '">' : '') + '</span>' +
    (del ? '<span class="mact"><button class="x" data-act="editmom" data-arg="' + m.id + '" aria-label="تعديل">✎</button><button class="x" data-act="delmom" data-arg="' + m.id + '" aria-label="احذف">×</button></span>' : '') + '</li>';
}

export function momBox(D: MomentDeps): string {
  const ui = D.ui;
  const m = ui.momBig && D.moms[ui.momBig];
  if (!m || !m.img) return '';
  const lbc = ui.lbSeen ? '' : ' lbin'; ui.lbSeen = true;
  return '<div class="lightbox' + lbc + '" data-act="momclose" role="dialog" aria-label="الصورة"><img src="' + ((ui.momBigFor === m.id && ui.momBigSrc) || m.img) + '" alt="صورة اللحظة"></div>';
}

export function momPage(D: MomentDeps, k: string): string {
  const ui = D.ui;
  const list = momsIn(D, [k]);
  const ed = ui.momEdit && D.moms[ui.momEdit];
  let h = '<div class="card">';
  if (!ui.momForm && !ed) {
    h += '<button class="btn primary sm" data-act="momnew">+ أضف الجديد</button>';
  } else {
    D.raf(D.growMom);
    h += '<h2>' + (ed ? 'تعديل اللحظة' : 'لحظة جديدة') + '</h2><textarea id="momTx" rows="1" placeholder="اكتب اللحظة" aria-label="اللحظة">' + (ed ? D.esc(ed.t) : '') + '</textarea>' +
      '<div class="row" style="margin-top:8px"><label class="icon-btn" for="momCam" role="button" aria-label="كاميرا" title="كاميرا"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg></label><label class="icon-btn" for="momImg" role="button" aria-label="المعرض" title="المعرض"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M3 17l5.5-5.5 4 4 2.5-2.5L21 18"/></svg></label><input type="file" id="momCam" accept="image/*" capture="environment" class="vh"><input type="file" id="momImg" accept="image/*" class="vh">' +
      (ui.momImg ? '<button class="icon-btn" data-act="momrmimg" aria-label="شيل الصورة" title="شيل الصورة">✕</button>' : '') + '</div>' +
      (ui.momImg ? '<img class="momprev" src="' + ui.momImg + '" alt="الصورة المختارة">' : '') +
      '<div class="row" style="margin-top:12px"><button class="btn primary" data-act="momsave">حفظ</button><button class="btn" data-act="momcancel">إلغاء</button></div>';
  }
  h += '</div><div class="dh">لحظات اليوم <span class="num">' + (list.length || '') + '</span></div>';
  h += list.length ? list.map((m) => '<div class="card ic mm"><ul class="list nt">' + momItem(D, m, true) + '</ul></div>').join('') : '<div class="card"><div class="empty">مفيش لحظات مسجلة في اليوم ده.</div></div>';
  return h + momBox(D);
}

export function momsReview(D: MomentDeps, keys: string[], title: string): string {
  const all = momsIn(D, keys);
  let h = '<div class="card"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><button class="btn sm" data-act="emback">› رجوع</button><div style="text-align:end"><b style="font-size:19px">لحظات مثيرة</b><div class="muted num" style="font-size:13px">' + title + ' · ' + all.length + ' لحظة</div></div></div></div>';
  if (!all.length) return h + '<div class="card"><div class="empty">مفيش لحظات مسجلة في الفترة دي.</div></div>';
  keys.forEach((dk) => {
    const l = all.filter((m) => m.k === dk);
    if (!l.length) return;
    h += '<div class="dh">' + D.longDate(dk) + ' <span class="num">' + l.length + '</span></div>' + l.map((m) => '<div class="card ic mm"><ul class="list nt">' + momItem(D, m, false) + '</ul></div>').join('');
  });
  return h + momBox(D);
}
