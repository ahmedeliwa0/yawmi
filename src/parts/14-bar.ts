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
var CMDBAR = CMDBAR_M.cmdBar({
  get CMDAMB(){ return CMDAMB }, set CMDAMB(v){ CMDAMB = v },
  get CMDASK(){ return CMDASK }, set CMDASK(v){ CMDASK = v },
  get CMDCTX(){ return CMDCTX }, set CMDCTX(v){ CMDCTX = v },
  get CMDGEAR(){ return CMDGEAR }, set CMDGEAR(v){ CMDGEAR = v },
  CMDHITN:CMDHITN,
  CMDHITS:CMDHITS,
  get CMDLAST(){ return CMDLAST }, set CMDLAST(v){ CMDLAST = v },
  get CMDLOG(){ return CMDLOG }, set CMDLOG(v){ CMDLOG = v },
  get CMDNOTE(){ return CMDNOTE }, set CMDNOTE(v){ CMDNOTE = v },
  get CMDPEND(){ return CMDPEND }, set CMDPEND(v){ CMDPEND = v },
  get CMDSENT(){ return CMDSENT }, set CMDSENT(v){ CMDSENT = v },
  get CMDSEQ(){ return CMDSEQ }, set CMDSEQ(v){ CMDSEQ = v },
  get CMDSLEARN(){ return CMDSLEARN }, set CMDSLEARN(v){ CMDSLEARN = v },
  get CMDUNDO(){ return CMDUNDO }, set CMDUNDO(v){ CMDUNDO = v },
  cmdChipBtn:cmdChipBtn,
  cmdChips:cmdChips,
  cmdCtxAdd:cmdCtxAdd,
  cmdDo:cmdDo,
  cmdDrawLearn:cmdDrawLearn,
  cmdDrawLog:cmdDrawLog,
  cmdLogAdd:cmdLogAdd,
  cmdOptsFor:cmdOptsFor,
  cmdVoiceReady:cmdVoiceReady,
  gid:gid,
  toast:toast,
  hap:hap
});
function cmdChipAdd(...a:any[]){ return (CMDBAR.cmdChipAdd as any)(...a) }
function cmdRunPlan(...a:any[]){ return (CMDBAR.cmdRunPlan as any)(...a) }
function cmdDrawChips(...a:any[]){ return (CMDBAR.cmdDrawChips as any)(...a) }
function cmdClear(...a:any[]){ return (CMDBAR.cmdClear as any)(...a) }
function cmdClose(...a:any[]){ return (CMDBAR.cmdClose as any)(...a) }
function cmdOpen(...a:any[]){ return (CMDBAR.cmdOpen as any)(...a) }
function cmdWaitClear(...a:any[]){ return (CMDBAR.cmdWaitClear as any)(...a) }
function cmdDone(...a:any[]){ return (CMDBAR.cmdDone as any)(...a) }
function cmdFinish(...a:any[]){ return (CMDBAR.cmdFinish as any)(...a) }
function cmdAiReady(...a:any[]){ return (CMDBAR.cmdAiReady as any)(...a) }
function cmdAiUrl(...a:any[]){ return (CMDBAR.cmdAiUrl as any)(...a) }

/* الدوسة على زرار بتنفذ الحاجة اللي اتخزنت معاه زي ما هي — مش بتعيد قراءة الكلام */
/* ---------- مسح الشات ----------
   بيمسح اللي شايفه وكمان الحالة المحفوظة اللي بتفضل بعد ما يقفل التطبيق:
   آخر أمر اتنفذ، سياق آخر الأدوار، السؤال المعلّق، والتراجع. من غير كده
   «امسح الشات» بيبقى منظر بس، والرد الجاي لسه شايف اللي قبله. */
/* the gear panel lives in src/bar/gear.ts */
var GEAR_DEPS:any = {
  gid:gid, esc:esc, cmdLearnList:cmdLearnList, cmdHourList:cmdHourList, cmdHourName:cmdHourName, cmdPerWord:cmdPerWord,
  get gear(){ return CMDGEAR }, set gear(v){ CMDGEAR = v }
};
function cmdGearToggle(){ return G.cmdGearToggle(GEAR_DEPS) }
function cmdDrawLearn(){ return G.cmdDrawLearn(GEAR_DEPS) }
/* the voice helpers live in src/bar/voice.ts */
var VOICE_DEPS:any = {
  gid:gid, toast:toast, cmdSend:function(t){ cmdSend(t) },
  native:function(){ return (window.YawmiVoice && window.YawmiVoice.start) ? window.YawmiVoice : null },
  speechCtor:function(){ return window.SpeechRecognition || window.webkitSpeechRecognition }
};
function cmdWebSpeech(){ return V.cmdWebSpeech(VOICE_DEPS) }
function cmdVoiceReady(){ return V.cmdVoiceReady(VOICE_DEPS) }
function cmdVoice(){ return V.cmdVoice(VOICE_DEPS) }
var CMDAMB = null;
/* سطر مؤقت بيقول إنه بيفكر، عشان الشريط ما يبقاش ساكت والمستخدم يفتكره واقف */
/* the sanitizers live in src/bar/sanitize.ts */
var SAN_DEPS:any = {
  CMD_SECNAME:CMD_SECNAME, cmdCat:cmdCat, cmdDayPhrase:cmdDayPhrase, cmdDigits:cmdDigits, cmdFind:cmdFind,
  cmdHourHit:cmdHourHit, cmdItemWords:cmdItemWords, cmdPick:cmdPick, getDay:getDay, todayKey:todayKey
};
function cmdSanDay(d){ return S.cmdSanDay(d, todayKey()) }
function cmdSanTime(x){ return S.cmdSanTime(x) }
function cmdSanOld(j){ return S.cmdSanOld(j, SAN_DEPS) }
