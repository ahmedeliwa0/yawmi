/* ---------- الشريط والواجهة ---------- */
var CMDLOG = [], CMDUNDO = {}, CMDSEQ = 0, CMDGEAR = false, CMDBATCH = null;
try { CMDLOG = JSON.parse(localStorage.getItem('yawmi.cmd') || '[]') || [] } catch (e) { CMDLOG = [] }
if (!(CMDLOG instanceof Array)) CMDLOG = [];
var CMDCTX = [];
try { CMDCTX = JSON.parse(localStorage.getItem('yawmi.ctx') || '[]') || [] } catch (e) { CMDCTX = [] }
if (!(CMDCTX instanceof Array)) CMDCTX = [];
try { var _cl0 = JSON.parse(localStorage.getItem('yawmi.last') || 'null'); if (_cl0 && typeof _cl0 === 'object') CMDLAST = _cl0 } catch (e) {}
function cmdCtxAdd(u, a){
  CMDCTX.push({ u: String(u || '').slice(0, 160), a: String(a || '').slice(0, 160) });
  if (CMDCTX.length > 6) CMDCTX = CMDCTX.slice(-6);
  try { localStorage.setItem('yawmi.ctx', JSON.stringify(CMDCTX)) } catch (e) {}
}
function cmdSaveLog(){ try { localStorage.setItem('yawmi.cmd', JSON.stringify(CMDLOG.slice(-200))) } catch (e) {} }
function cmdLogAdd(m){
  if (!m.id) { CMDSEQ++; m.id = 'm' + CMDSEQ + Date.now().toString(36) }
  CMDLOG.push(m);
  if (CMDLOG.length > 200) CMDLOG = CMDLOG.slice(-200);
  cmdSaveLog();
  return m;
}
function cmdLogLast(){ return CMDLOG.length ? CMDLOG[CMDLOG.length - 1] : null }
/* إجابات مقترحة للسؤال المعلّق، على حسب نوعه */
function cmdOptsFor(){
  var p = CMDPEND;
  if (!p || !p.kind) return null;
  if (p.kind === 'period') return ['الصبح', 'بالليل'];
  if (p.kind === 'amount') return ['٢٥', '٥٠', '١٠٠', '٢٠٠'];
  if (p.kind === 'time') return ['٦ الصبح', '١٢ الضهر', '٥ العصر', '٨ بالليل'];
  if (p.kind === 'delall') return [{ t: 'الغي الكل', p: p.partial, label: 'الغي الكل' }, { t: 'سيبهم', p: { intent: 'ask', q: 'تمام، سِبتهم زي ما هم.' }, label: 'سيبهم' }];
  if (p.kind === 'batch') return [{ t: 'أنفذ الكل', p: p.partial, label: 'أنفذ الكل' }, { t: 'سيبها', p: { intent: 'ask', q: 'تمام، مبعتش حاجة.' }, label: 'سيبها' }];
  if (p.kind === 'amb') return ['الصبح', 'بالليل'];
  if (p.kind === 'guess' && p.opts) return p.opts;
  return null;
}
var CMDHITS = {}, CMDHITN = 0;
function cmdChipAdd(p){ CMDHITN++; CMDHITS['h' + CMDHITN] = p; return 'h' + CMDHITN }
function cmdChipBtn(c){
  var label = (c && typeof c === 'object') ? String(c.t || '') : String(c == null ? '' : c);
  var arg = (c && typeof c === 'object' && c.p) ? cmdChipAdd({ p: c.p, label: label }) : label;
  return '<button class="chip" data-act="cmdchip" data-arg="' + esc(arg) + '">' + esc(label) + '</button>';
}
/* الدوسة على زرار بتنفذ الحاجة اللي اتخزنت معاه زي ما هي — مش بتعيد قراءة الكلام */
function cmdRunPlan(p, lbl){
  if (p && p.p && p.label !== undefined) { lbl = p.label; p = p.p }
  CMDPEND = null;
  var label = lbl || (p && p.label) || 'تمام';
  cmdLogAdd({ w: 'u', t: label });
  var res;
  try { res = cmdDo(p) } catch (e) { res = { say: 'مش قدرت أنفذ.' } }
  cmdDone(label, res);
}
function cmdDrawLog(){
  var t = gid('cmdThread');
  if (!t) return;
  var html = '';
  if (!CMDLOG.length) html = '<div class="cbw a"><div class="bub"><span class="sys">اكتب أو اتكلم وأنا أنفذ. جرّب: «بكره ٥ العصر دكتور» أو «صرفت خمسين جنيه أكل».</span></div></div>';
  html += CMDLOG.map(function (m) {
    var u = (m.w === 'u'), inner;
    if (u) inner = esc(m.t);
    else if (m.list && m.list.length > 1) {
      inner = (m.head ? '<div>' + esc(m.head) + '</div>' : '') +
        m.list.map(function (r) { return '<div class="lrow">' + ((m.head || /^[٠-٩0-9]/.test(String(r))) ? '' : '<b>•</b>') + '<span>' + esc(r) + '</span></div>' }).join('');
    } else inner = '<span class="' + (m.sys ? 'sys' : '') + '">' + esc(m.t) + '</span>';
    if (!u && m.opts && m.opts.length) inner += '<div class="bq">' + m.opts.map(cmdChipBtn).join('') + '</div>';
    if (!u && m.act && m.act.kind === 'once') inner += '<div class="bact"><button class="btn sm" data-act="cmdnoteonce" data-arg="' + esc(String(m.act.h) + '|' + (m.act.prev || '')) + '">مرة واحدة بس</button></div>';
    if (!u && m.id && CMDUNDO[m.id]) inner += '<div class="bact"><button class="btn sm" data-act="cmdundo" data-arg="' + esc(m.id) + '">تراجع</button></div>';
    return '<div class="cbw ' + (u ? 'u' : 'a') + '"><div class="bub">' + inner + '</div></div>';
  }).join('');
  t.innerHTML = html;
  t.scrollTop = t.scrollHeight;
  cmdDrawChips();
}
function cmdChips(){
  var last = cmdLogLast(), out = [], seen = {}, i, m, l = cmdLearnList();
  if (last && last.w === 'a' && last.opts && last.opts.length) return last.opts.slice();
  if (!CMDLOG.length) return ['افتح المهمات', 'بكره ٥ العصر دكتور', 'صرفت خمسين جنيه أكل', 'فكرني أذاكر بعد ساعتين'];
  for (i = CMDLOG.length - 1; i >= 0 && out.length < 3; i--) {
    m = CMDLOG[i];
    if (m.w !== 'u' || !m.t || seen[m.t]) continue;
    seen[m.t] = 1; out.push(m.t);
  }
  for (i = 0; i < l.length && out.length < 5; i++) { if (!seen[l[i].raw]) { seen[l[i].raw] = 1; out.push(l[i].raw) } }
  return out;
}
function cmdDrawChips(){
  var el = gid('cmdChips');
  if (!el) return;
  var c = cmdChips();
  el.innerHTML = c.map(cmdChipBtn).join('');
  el.style.display = c.length ? 'flex' : 'none';
}
/* ---------- مسح الشات ----------
   بيمسح اللي شايفه وكمان الحالة المحفوظة اللي بتفضل بعد ما يقفل التطبيق:
   آخر أمر اتنفذ، سياق آخر الأدوار، السؤال المعلّق، والتراجع. من غير كده
   «امسح الشات» بيبقى منظر بس، والرد الجاي لسه شايف اللي قبله. */
function cmdClear(){
  if (typeof confirm === 'function' && !confirm('تمسح المحادثة كلها؟')) return;
  CMDLOG = []; CMDPEND = null; CMDLAST = null; CMDCTX = []; CMDUNDO = {}; CMDSEQ = 0;
  CMDSLEARN = null; CMDNOTE = null; CMDAMB = null; CMDSENT = ''; CMDASK = null; CMDHITS = {}; CMDHITN = 0;
  try {
    localStorage.removeItem('yawmi.cmd');
    localStorage.removeItem('yawmi.ctx');
    localStorage.removeItem('yawmi.last');
  } catch (e) {}
  cmdDrawLog();
  toast('مسحت المحادثة.');
}
function cmdClose(){ var b = gid('cmdPage'); if (b && b.parentNode) b.parentNode.removeChild(b); CMDGEAR = false }
function cmdGearToggle(){ CMDGEAR = !CMDGEAR; cmdDrawLearn() }
function cmdDrawLearn(){
  var el = gid('cmdLearn');
  if (!el) return;
  if (!CMDGEAR) { el.hidden = true; el.innerHTML = ''; return }
  var list = cmdLearnList(), hrs = cmdHourList();
  el.hidden = false;
  el.innerHTML = '<div class="lsheet">' +
    '<div class="chathead"><button class="ic" data-act="cmdgear" aria-label="اقفل">✕</button><div class="tt">اللي اتعلمته منك</div></div>' +
    '<div class="lbody">' +
      '<div class="lsec">الساعات' + (hrs.length ? '<button class="lnk" data-act="cmdhourclear">امسح الساعات</button>' : '') + '</div>' +
      (hrs.length ? hrs.map(function (x) {
        return '<div class="l"><span>الساعة ' + esc(cmdHourName(x.h)) + ' ' + esc(cmdPerWord(x.per)) + '</span><button class="x" data-act="cmdhourdel" data-arg="' + esc(String(x.h)) + '" aria-label="امسح الساعة">×</button></div>';
      }).join('') : '<div class="muted" style="padding:6px 0">لسه مفيش ساعة محفوظة. لما تقول «بالليل» أو «الصبح» مع ساعة، هحفظها وأبطل أسأل.</div>') +
      '<div class="lsec">جمل اتعلمتها (' + list.length + ')</div>' +
      (list.length ? list.map(function (x) {
        return '<div class="l"><span>' + esc(x.raw) + '</span><button class="x" data-act="cmdforget" data-arg="' + esc(x.k) + '" aria-label="امسح الجملة">×</button></div>';
      }).join('') : '<div class="muted" style="padding:6px 0">لسه مفيش حاجة. أول مرة أسألك وتجاوب، أحفظ الجملة هنا.</div>') +
    '</div>' +
    (list.length ? '<div class="lfoot"><button class="btn" data-act="cmdforgetall">امسح الجمل</button></div>' : '') +
    '</div>';
}
function cmdWebSpeech(){ try { var R = window.SpeechRecognition || window.webkitSpeechRecognition; return R ? new R() : null } catch (e) { return null } }
function cmdVoiceReady(){ return !!(window.YawmiVoice && window.YawmiVoice.start) || !!cmdWebSpeech() }
function cmdOpen(){
  cmdClose();
  var mic = cmdVoiceReady() ? '<button class="btn" id="cmdMic" data-act="cmdvoice" aria-label="اتكلم بدل ما تكتب" style="min-width:48px;font-size:18px">🎤</button>' : '';
  var box = document.createElement('div');
  box.id = 'cmdPage'; box.className = 'chatpg'; box.setAttribute('dir', 'rtl');
  box.innerHTML =
    '<div class="chathead"><button class="ic" data-act="cmdclose" aria-label="اقفل">✕</button><div class="tt">يومي</div><button class="ic" data-act="cmdclear" aria-label="امسح المحادثة">🗑</button><button class="ic" data-act="cmdgear" aria-label="جمل اتعلمتها">⚙</button></div>' +
    '<div class="thread" id="cmdThread"></div>' +
    '<div class="lpanel" id="cmdLearn" hidden></div>' +
    '<div class="chatbar"><div class="qr" id="cmdChips"></div>' +
    '<div class="row"><input id="cmdIn" type="text" placeholder="اكتب أو قول أمرك" data-enter="cmdsend" autocomplete="off">' +
    '<button class="btn primary" data-act="cmdsend">نفّذ</button>' + mic + '</div></div>';
  document.body.appendChild(box);
  cmdDrawLog();
  cmdDrawLearn();
  setTimeout(function () { var i = gid('cmdIn'); if (i) { i.focus(); try { i.selectionStart = i.selectionEnd = i.value.length } catch (e) {} } }, 80);
}
function cmdVoice(){
  var btn = gid('cmdMic');
  function reset(){ if (btn) btn.textContent = '🎤' }
  if (!cmdVoiceReady()) { toast('الصوت مش متاح هنا. اكتب الأمر دلوقتي.'); return }
  if (!(window.YawmiVoice && window.YawmiVoice.start)) {
    var r = cmdWebSpeech();
    if (!r) { toast('الصوت مش متاح هنا. اكتب الأمر دلوقتي.'); return }
    if (btn) btn.textContent = '…';
    r.lang = 'ar-EG';
    r.maxAlternatives = 3;
    r.interimResults = false;
    r.onresult = function (ev) {
      reset();
      var t = (ev.results && ev.results[0] && ev.results[0][0]) ? ev.results[0][0].transcript : '';
      t = String(t || '').trim();
      if (!t) { toast('مسمعتش حاجة، جرّب تاني.'); return }
      var inp0 = gid('cmdIn'); if (inp0) inp0.value = t;
      cmdSend(t);
    };
    r.onerror = function () { reset(); toast('مفيش تعرّف صوت شغال دلوقتي. اكتبها وأنا أنفذ.') };
    r.onend = function () { reset() };
    try { r.start(); return } catch (e) { reset() }
    toast('الصوت مش متاح دلوقتي.');
    return;
  }
  if (btn) btn.textContent = '…';
  try {
    window.YawmiVoice.start().then(function (txt) {
      reset();
      txt = String(txt || '').trim();
      if (!txt) { toast('مسمعتش حاجة، جرّب تاني.'); return }
      var i = gid('cmdIn');
      if (i) i.value = txt;
      cmdSend(txt);
    }).catch(function () {
      reset();
      var i = gid('cmdIn'); if (i) i.focus();
      toast('مفيش تعرّف صوت شغال على الجهاز ده. اكتبها وأنا أنفذ.');
    });
  } catch (e) { reset(); toast('الصوت مش متاح دلوقتي.') }
}
var CMDAMB = null;
/* سطر مؤقت بيقول إنه بيفكر، عشان الشريط ما يبقاش ساكت والمستخدم يفتكره واقف */
function cmdWaitClear() {
  for (var i = CMDLOG.length - 1; i >= 0; i--) if (CMDLOG[i] && CMDLOG[i].wait) CMDLOG.splice(i, 1);
}
function cmdDone(raw, res){
  try { cmdCtxAdd(raw, (res && res.say) || '') } catch (e) {}
  cmdFinish(res);
}
function cmdFinish(res){
  cmdWaitClear();
  var say = String(res.say || '');
  var m = { w: 'a', t: say };
  if (res.list && res.list.length > 1) { m.list = res.list.slice(); m.head = res.head || ''; m.t = '' }
  var opts = cmdOptsFor();
  if (opts) m.opts = opts;
  cmdLogAdd(m);
  if (res.undo) CMDUNDO[m.id] = res.undo;
  if (CMDSLEARN) { cmdLogAdd({ w: 'a', t: 'حفظت الجملة دي — المرة الجاية هنفذها على طول.', sys: 1 }); CMDSLEARN = null }
  if (CMDNOTE) { cmdLogAdd({ w: 'a', t: CMDNOTE.t, sys: 1, act: CMDNOTE.act }); CMDNOTE = null }
  try { localStorage.setItem('yawmi.last', JSON.stringify(CMDLAST)) } catch (e) {}
  cmdDrawLog();
  if (CMDGEAR) cmdDrawLearn();
  if (res.close) { cmdClose(); toast(say || 'تمام'); return }
  try { hap(12) } catch (e) {}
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
function cmdSanDay(d){
  var t = todayKey();
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    var diff = (new Date(d + 'T00:00:00').getTime() - new Date(t + 'T00:00:00').getTime()) / 86400000;
    if (diff >= -1 && diff <= 120) return d;
  }
  return t;
}
function cmdSanTime(x){
  if (typeof x !== 'string' || !/^\d{1,2}:\d{2}$/.test(x)) return null;
  var p = x.split(':'), h = +p[0], mi = +p[1];
  if (h > 23 || mi > 59) return null;
  return { h: h, mi: mi };
}
/* أي أمر راجع من برّه بيتفلتر هنا قبل ما يلمس بيانات يومي */
function cmdSanOld(j){
  if (!j || typeof j !== 'object') return null;
  var it = String(j.intent || '');
  if (it === 'open' || it === 'spend' || it === 'gear') return null;
  if (it === 'open') { var sec = String(j.sec || ''); return CMD_SECNAME[sec] ? { intent: 'open', sec: sec } : null }
  if (it === 'spend') {
    var a = +j.amount;
    if (!(a > 0 && a < 1000000)) return null;
    var note = String(j.note || '').slice(0, 80);
    return { intent: 'spend', k: cmdSanDay(j.day), dayLabel: null, amount: a, note: note, cat: cmdCat(note) };
  }
  if (it === 'task' || it === 'event') {
    var t = String(j.title || '').trim().slice(0, 80);
    if (!t) return null;
    var k = cmdSanDay(j.day), tm = cmdSanTime(j.time);
    if (it === 'event') { if (!tm) return null; return { intent: 'event', k: k, dayLabel: null, title: t, time: tm } }
    return { intent: 'task', k: k, dayLabel: null, title: t, time: tm, remind: !!tm };
  }
  /* الإلغاء راجع من المخ: بنحلّه بنفس محرّك القواعد عشان التأكيد والتراجع يبقوا زي بعض */
  if (it === 'cancel' || it === 'del') {
    var ckind = /^(event|task|expense)$/.test(String(j.kind || '')) ? String(j.kind) : 'event';
    var ck = cmdSanDay(j.day), ct = cmdSanTime(j.time), cti = String(j.title || '').trim().slice(0, 80);
    var ch = cti ? cmdFind(ckind, cti, ck) : [];
    if (!ch.length && ct) ch = cmdHourHit(ckind, ct, ck);
    if (!ch.length) {
      var dayArr = ckind === 'event' ? (getDay(ck).evs || []).filter(function (x) { return !x.del })
        : ckind === 'task' ? (getDay(ck).tasks || []).filter(function (x) { return !x.d })
        : (getDay(ck).expenses || []);
      var nounC = ckind === 'event' ? 'مواعيد' : ckind === 'task' ? 'مهام' : 'مصاريف';
      if (!dayArr.length) return { intent: 'ask', q: 'مفيش ' + nounC + ' ' + cmdDayPhrase(ck) + ' — مفيش حاجة ألغيها.' };
      if (dayArr.length === 1) return { intent: 'del', kind: ckind, k: ck, id: dayArr[0].id, name: dayArr[0].t || dayArr[0].n || '', others: 0 };
      return {
        intent: 'ask', kind: 'delall',
        partial: { intent: 'delall', kind: ckind, k: ck, ids: dayArr.map(function (x) { return x.id }) },
        q: 'عندك ' + cmdDigits(dayArr.length) + ' ' + nounC + ' ' + cmdDayPhrase(ck) + ': ' + dayArr.slice(0, 8).map(function (x) { return cmdItemWords(ckind, x, ck) }).join(' · ') + '. ألغيهم كلهم؟'
      };
    }
    var cp = cmdPick(ch);
    return { intent: 'del', kind: cp.kind, k: cp.k, id: cp.it.id, name: cp.it.t || cp.it.n || '', others: ch.length - 1 };
  }
  return null;
}
