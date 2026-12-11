/* The bar's conversation: the log of what he said and what the bar answered, the
   bubble markup, and the undo buttons under a reply. The state lives in the page and is
   reached through getters and setters, so clearing the chat or reloading keeps working
   exactly as before. */

export interface ThreadDeps {
  get log(): any[];
  set log(v: any[]);
  get ctx(): any[];
  set ctx(v: any[]);
  get undo(): Record<string, any>;
  get seq(): number;
  set seq(v: number);
  esc(s: any): string;
  gid(id: string): any;
  cmdChipBtn(c: any): string;
  cmdDrawChips(): void;
  save(key: string, value: string): void;
}

/** Keeps the last few turns of context for the model, and saves them for the next open. */
export function cmdCtxAdd(D: ThreadDeps, u: any, a: any): void {
  D.ctx.push({ u: String(u || '').slice(0, 160), a: String(a || '').slice(0, 160) });
  if (D.ctx.length > 6) D.ctx = D.ctx.slice(-6);
  try { D.save('yawmi.ctx', JSON.stringify(D.ctx)); } catch (e) {}
}

export function cmdSaveLog(D: ThreadDeps): void {
  try { D.save('yawmi.cmd', JSON.stringify(D.log.slice(-200))); } catch (e) {}
}

export function cmdLogAdd(D: ThreadDeps, m: any): any {
  if (!m.id) { D.seq = D.seq + 1; m.id = 'm' + D.seq + Date.now().toString(36); }
  D.log.push(m);
  if (D.log.length > 200) D.log = D.log.slice(-200);
  cmdSaveLog(D);
  return m;
}

export function cmdLogLast(D: ThreadDeps): any {
  return D.log.length ? D.log[D.log.length - 1] : null;
}

/** Draws the whole conversation, then refreshes the chips under it. */
export function cmdDrawLog(D: ThreadDeps): void {
  const t = D.gid('cmdThread');
  if (!t) return;
  let html = '';
  if (!D.log.length) html = '<div class="cbw a"><div class="bub"><span class="sys">اكتب أو اتكلم وأنا أنفذ. جرّب: «بكره ٥ العصر دكتور» أو «صرفت خمسين جنيه أكل».</span></div></div>';
  html += D.log.map((m: any) => {
    const u = (m.w === 'u');
    let inner;
    if (u) inner = D.esc(m.t);
    else if (m.list && m.list.length > 1) {
      inner = (m.head ? '<div>' + D.esc(m.head) + '</div>' : '') +
        m.list.map((r: any) => '<div class="lrow">' + ((m.head || /^[٠-٩0-9]/.test(String(r))) ? '' : '<b>•</b>') + '<span>' + D.esc(r) + '</span></div>').join('');
    } else inner = '<span class="' + (m.sys ? 'sys' : '') + '">' + D.esc(m.t) + '</span>';
    if (!u && m.opts && m.opts.length) inner += '<div class="bq">' + m.opts.map(D.cmdChipBtn).join('') + '</div>';
    if (!u && m.act && m.act.kind === 'once') inner += '<div class="bact"><button class="btn sm" data-act="cmdnoteonce" data-arg="' + D.esc(String(m.act.h) + '|' + (m.act.prev || '')) + '">مرة واحدة بس</button></div>';
    if (!u && m.id && D.undo[m.id]) inner += '<div class="bact"><button class="btn sm" data-act="cmdundo" data-arg="' + D.esc(m.id) + '">تراجع</button></div>';
    return '<div class="cbw ' + (u ? 'u' : 'a') + '"><div class="bub">' + inner + '</div></div>';
  }).join('');
  t.innerHTML = html;
  t.scrollTop = t.scrollHeight;
  D.cmdDrawChips();
}
