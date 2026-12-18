/* The bar's own page: opening and closing it, running a stored plan, the thinking line, and clearing the conversation. */
export interface CmdBarDeps {
  CMDAMB: any;
  CMDASK: any;
  CMDBATCH: any;
  CMDGEN: number;
  CMDCTX: any;
  CMDHITN: any;
  CMDHITS: any;
  CMDLAST: any;
  CMDLOG: any;
  CMDNOTE: any;
  CMDPEND: any;
  CMDSENT: any;
  CMDSEQ: any;
  CMDSLEARN: any;
  CMDUNDO: any;
  cmdCtxAdd: any;
  cmdDo: any;
  cmdDrawLog: any;
  cmdLogAdd: any;
  cmdOptsFor: any;
  cmdVoiceReady: any;
  gid: any;
  toast: any;
  hap: any;
}

export function cmdBar(D: CmdBarDeps) {
function cmdChipAdd(p){ D.CMDHITN++; D.CMDHITS['h' + D.CMDHITN] = p; return 'h' + D.CMDHITN }
function cmdRunPlan(p, lbl?){
  if (p && p.p && p.label !== undefined) { lbl = p.label; p = p.p }
  D.CMDPEND = null;
  var label = lbl || (p && p.label) || 'تمام';
  D.cmdLogAdd({ w: 'u', t: label });
  var res;
  try { res = D.cmdDo(p) } catch (e) { res = { say: 'مش قدرت أنفذ.' } }
  cmdDone(label, res);
}
function cmdClear(){
  if (typeof confirm === 'function' && !confirm('تمسح المحادثة كلها؟')) return;
  // Clear only this conversation; learned hours and phrases live in separate stores.
  D.CMDGEN++;
  D.CMDLOG = []; D.CMDBATCH = null; D.CMDPEND = null; D.CMDLAST = null; D.CMDCTX = []; D.CMDUNDO = {}; D.CMDSEQ = 0;
  D.CMDSLEARN = null; D.CMDNOTE = null; D.CMDAMB = null; D.CMDSENT = ''; D.CMDASK = null; D.CMDHITS = {}; D.CMDHITN = 0;
  try {
    localStorage.removeItem('yawmi.cmd');
    localStorage.removeItem('yawmi.ctx');
    localStorage.removeItem('yawmi.last');
  } catch (e) {}
  D.cmdDrawLog();
  D.toast('مسحت المحادثة.');
}
let unwatchChatViewport: (() => void) | null = null;
function cmdClose(){
  if (unwatchChatViewport) { unwatchChatViewport(); unwatchChatViewport = null; }
  var b = D.gid('cmdPage'); if (b && b.parentNode) b.parentNode.removeChild(b);
}
function watchChatViewport(box: HTMLElement, field: HTMLElement){
  const thread = box.querySelector<HTMLElement>('#cmdThread')!;
  const viewport = window.visualViewport;
  let frame = 0;
  function update(){
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      // A soft keyboard may shrink just the visual viewport, not the fixed page.
      // Leave the normal page geometry alone while the user is pinch-zoomed.
      if (viewport && Math.abs(viewport.scale - 1) > 0.01) return;
      if (viewport) {
        const top = Math.max(0, viewport.offsetTop);
        const bottom = Math.max(0, document.documentElement.clientHeight - viewport.height - top);
        box.style.top = top ? top + 'px' : '';
        box.style.bottom = bottom ? bottom + 'px' : '';
      }
      thread.scrollTop = thread.scrollHeight;
    });
  }
  field.addEventListener('focus', update);
  window.addEventListener('resize', update);
  viewport?.addEventListener('resize', update);
  viewport?.addEventListener('scroll', update);
  update();
  return () => {
    if (frame) cancelAnimationFrame(frame);
    field.removeEventListener('focus', update);
    window.removeEventListener('resize', update);
    viewport?.removeEventListener('resize', update);
    viewport?.removeEventListener('scroll', update);
  };
}
function cmdOpen(){
  cmdClose();
  var lineIcon = (shape: string) => '<svg class="chat-icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+shape+'</svg>';
  var mic = D.cmdVoiceReady() ? '<button class="btn" id="cmdMic" data-act="cmdvoice" aria-label="اتكلم بدل ما تكتب" style="min-width:48px;font-size:18px">'+lineIcon('<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6"/>')+'</button>' : '';
  var box = document.createElement('div');
  box.id = 'cmdPage'; box.className = 'chatpg'; box.setAttribute('dir', 'rtl');
  box.innerHTML =
    '<div class="chathead"><button class="ic" data-act="cmdclose" aria-label="اقفل">'+lineIcon('<path d="m6 6 12 12M18 6 6 18"/>')+'</button><div class="tt">الإدارة</div><button class="ic" data-act="cmdclear" aria-label="امسح المحادثة">'+lineIcon('<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>')+'</button></div>' +
    '<div class="thread" id="cmdThread"></div>' +
    '<div class="chatbar">' +
    '<div class="row"><textarea id="cmdIn" rows="1" placeholder="اكتب أو قول أمرك" enterkeyhint="enter" autocomplete="off"></textarea>' +
    '<button class="btn primary" data-act="cmdsend">نفّذ</button>' + mic + '</div></div>';
  document.body.appendChild(box);
  const field = box.querySelector<HTMLTextAreaElement>('#cmdIn')!;
  const thread = box.querySelector<HTMLElement>('#cmdThread')!;
  field.addEventListener('input', () => {
    const pinned = thread.scrollHeight - thread.clientHeight - thread.scrollTop <= 2;
    field.style.height = '';
    if (field.value) field.style.height = field.scrollHeight + 2 + 'px';
    if (pinned) thread.scrollTop = thread.scrollHeight;
  });
  unwatchChatViewport = watchChatViewport(box, field);
  D.cmdDrawLog();
  setTimeout(() => { if (box.isConnected) { field.focus(); field.setSelectionRange(field.value.length, field.value.length); } }, 80);
}
function cmdWaitClear() {
  for (var i = D.CMDLOG.length - 1; i >= 0; i--) if (D.CMDLOG[i] && D.CMDLOG[i].wait) D.CMDLOG.splice(i, 1);
}
function cmdDone(raw, res){
  try { D.cmdCtxAdd(raw, (res && res.say) || '') } catch (e) {}
  cmdFinish(res);
}
function cmdFinish(res){
  cmdWaitClear();
  var say = String(res.say || '');
  var m: any = { w: 'a', t: say };
  if (res.list && res.list.length > 1) { m.list = res.list.slice(); m.head = res.head || ''; m.t = '' }
  var opts = D.cmdOptsFor();
  if (opts) m.opts = opts;
  D.cmdLogAdd(m);
  if (res.undo) D.CMDUNDO[m.id] = res.undo;
  if (D.CMDSLEARN) { D.cmdLogAdd({ w: 'a', t: 'حفظت الجملة دي — المرة الجاية هنفذها على طول.', sys: 1 }); D.CMDSLEARN = null }
  if (D.CMDNOTE) { D.cmdLogAdd({ w: 'a', t: D.CMDNOTE.t, sys: 1, act: D.CMDNOTE.act }); D.CMDNOTE = null }
  try { localStorage.setItem('yawmi.last', JSON.stringify(D.CMDLAST)) } catch (e) {}
  D.cmdDrawLog();
  if (res.close) { cmdClose(); D.toast(say || 'تمام'); return }
  try { D.hap(12) } catch (e) {}
}
function cmdAiReady(){
  try { return localStorage.getItem('yawmi.ai') !== '0' && !!cmdAiUrl() } catch (e) { return false }
}
function cmdAiUrl(){
  try {
    var u = localStorage.getItem('yawmi.ai.url');
    if (u) return u;
    var w = (window.YAWMI && window.YAWMI.worker) || '';
    return w ? w.replace(/\/+$/, '') + '/ai' : '';
  } catch (e) { return '' }
}
  return { cmdChipAdd, cmdRunPlan, cmdClear, cmdClose, cmdOpen, cmdWaitClear, cmdDone, cmdFinish, cmdAiReady, cmdAiUrl };
}
