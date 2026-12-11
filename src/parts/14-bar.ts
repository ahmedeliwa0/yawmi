/* ---------- الشريط والواجهة ---------- */
var CMDLOG = [], CMDUNDO = {}, CMDSEQ = 0, CMDGEAR = false, CMDBATCH = null;
try { CMDLOG = JSON.parse(localStorage.getItem('yawmi.cmd') || '[]') || [] } catch (e) { CMDLOG = [] }
if (!(CMDLOG instanceof Array)) CMDLOG = [];
var CMDCTX = [];
try { CMDCTX = JSON.parse(localStorage.getItem('yawmi.ctx') || '[]') || [] } catch (e) { CMDCTX = [] }
if (!(CMDCTX instanceof Array)) CMDCTX = [];
try { var _cl0 = JSON.parse(localStorage.getItem('yawmi.last') || 'null'); if (_cl0 && typeof _cl0 === 'object') CMDLAST = _cl0 } catch (e) {}
/* the thread lives in src/bar/thread.ts; the state stays here and is reached through
   getters so clearing the chat or reloading still writes the same keys */
var THREAD_DEPS:any = {
  get log(){ return CMDLOG }, set log(v){ CMDLOG = v },
  get ctx(){ return CMDCTX }, set ctx(v){ CMDCTX = v },
  get undo(){ return CMDUNDO },
  get seq(){ return CMDSEQ }, set seq(v){ CMDSEQ = v },
  esc:esc, gid:gid, cmdChipBtn:function(c){ return cmdChipBtn(c) }, cmdDrawChips:function(){ cmdDrawChips() },
  save:function(k,v){ try { localStorage.setItem(k,v) } catch(e) {} }
};
function cmdCtxAdd(u, a){ return T.cmdCtxAdd(THREAD_DEPS, u, a) }
function cmdSaveLog(){ return T.cmdSaveLog(THREAD_DEPS) }
function cmdLogAdd(m){ return T.cmdLogAdd(THREAD_DEPS, m) }
function cmdLogLast(){ return T.cmdLogLast(THREAD_DEPS) }
function cmdDrawLog(){ return T.cmdDrawLog(THREAD_DEPS) }
/* إجابات مقترحة للسؤال المعلّق، على حسب نوعه */
/* the chips and the pending-question options live in src/bar/chips.ts */
function cmdOptsFor(){ return C.cmdOptsFor(CMDPEND) }
function cmdChips(){ return C.cmdChips(CMDLOG, cmdLearnList()) }
function cmdChipBtn(c){ return C.cmdChipBtn(c, esc, cmdChipAdd) }
var CMDHITS = {}, CMDHITN = 0;
function cmdChipAdd(p){ CMDHITN++; CMDHITS['h' + CMDHITN] = p; return 'h' + CMDHITN }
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
/* the gear panel lives in src/bar/gear.ts */
var GEAR_DEPS:any = {
  gid:gid, esc:esc, cmdLearnList:cmdLearnList, cmdHourList:cmdHourList, cmdHourName:cmdHourName, cmdPerWord:cmdPerWord,
  get gear(){ return CMDGEAR }, set gear(v){ CMDGEAR = v }
};
function cmdGearToggle(){ return G.cmdGearToggle(GEAR_DEPS) }
function cmdDrawLearn(){ return G.cmdDrawLearn(GEAR_DEPS) }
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
/* the sanitizers live in src/bar/sanitize.ts */
var SAN_DEPS:any = {
  CMD_SECNAME:CMD_SECNAME, cmdCat:cmdCat, cmdDayPhrase:cmdDayPhrase, cmdDigits:cmdDigits, cmdFind:cmdFind,
  cmdHourHit:cmdHourHit, cmdItemWords:cmdItemWords, cmdPick:cmdPick, getDay:getDay, todayKey:todayKey
};
function cmdSanDay(d){ return S.cmdSanDay(d, todayKey()) }
function cmdSanTime(x){ return S.cmdSanTime(x) }
function cmdSanOld(j){ return S.cmdSanOld(j, SAN_DEPS) }
