/* The gear panel: what the bar has learned from him. The hours it stopped asking about,
   and the sentences it picked up from his corrections, each with a way to forget it. */

export interface GearDeps {
  gid(id: string): any;
  esc(s: any): string;
  cmdLearnList(): any[];
  cmdHourList(): any[];
  cmdHourName(h: any): string;
  cmdPerWord(per: any): string;
  get gear(): boolean;
  set gear(v: boolean);
}

export function cmdGearToggle(D: GearDeps): void {
  D.gear = !D.gear;
  cmdDrawLearn(D);
}

export function cmdDrawLearn(D: GearDeps): void {
  const el = D.gid('cmdLearn');
  if (!el) return;
  if (!D.gear) { el.hidden = true; el.innerHTML = ''; return }
  const list = D.cmdLearnList(), hrs = D.cmdHourList();
  el.hidden = false;
  el.innerHTML = '<div class="lsheet">' +
    '<div class="chathead"><button class="ic" data-act="cmdgear" aria-label="اقفل">✕</button><div class="tt">اللي اتعلمته منك</div></div>' +
    '<div class="lbody">' +
      '<div class="lsec">الساعات' + (hrs.length ? '<button class="lnk" data-act="cmdhourclear">امسح الساعات</button>' : '') + '</div>' +
      (hrs.length ? hrs.map((x: any) => {
        return '<div class="l"><span>الساعة ' + D.esc(D.cmdHourName(x.h)) + ' ' + D.esc(D.cmdPerWord(x.per)) + '</span><button class="x" data-act="cmdhourdel" data-arg="' + D.esc(String(x.h)) + '" aria-label="امسح الساعة">×</button></div>';
      }).join('') : '<div class="muted" style="padding:6px 0">لسه مفيش ساعة محفوظة. لما تقول «بالليل» أو «الصبح» مع ساعة، هحفظها وأبطل أسأل.</div>') +
      '<div class="lsec">جمل اتعلمتها (' + list.length + ')</div>' +
      (list.length ? list.map((x: any) => {
        return '<div class="l"><span>' + D.esc(x.raw) + '</span><button class="x" data-act="cmdforget" data-arg="' + D.esc(x.k) + '" aria-label="امسح الجملة">×</button></div>';
      }).join('') : '<div class="muted" style="padding:6px 0">لسه مفيش حاجة. أول مرة أسألك وتجاوب، أحفظ الجملة هنا.</div>') +
    '</div>' +
    (list.length ? '<div class="lfoot"><button class="btn" data-act="cmdforgetall">امسح الجمل</button></div>' : '') +
    '</div>';
}
