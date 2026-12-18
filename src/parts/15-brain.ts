/* ---------- المخ: فهم حر ----------
   المخ بيرجّع قايمة أوامر مرتبة، وهنا بنحوّلها لأوامر الإدارة المحلية اللي بتتنفذ
   وبتتأكد وبتتراجع زي ما هي. مفيش أمر بيلمس بياناته قبل الفلتر ده. */
/* البحث اللي المخ بيطلبه: عنوان زي «موعد دكتور» أو «الدكتور» لازم يلاقي «دكتور» */
/* what counts as a title lives in src/bar/titles.ts */
var TITLES = TITLEX.titles({ cmdNorm:cmdNorm, cmdFind:cmdFind, cmdStripRaw:cmdStripRaw, get CMDSENT(){ return CMDSENT } });
var CMD_VERB_SET = TITLES.CMD_VERB_SET;
function cmdFindLoose(kind,ti,k?){ return TITLES.cmdFindLoose(kind,ti,k) }
function cmdTitleFix(t){ return TITLES.cmdTitleFix(t) }
function cmdTitleOk(t,sent){ return TITLES.cmdTitleOk(t,sent) }
/* the plan path lives in src/bar/plans.ts */
var PLANS = PLANX.plans({ getDay:getDay, cmdFindLoose:cmdFindLoose, cmdAiUrl:cmdAiUrl, cmdDayGuard:cmdDayGuard, cmdDayPhrase:cmdDayPhrase, cmdDigits:cmdDigits, cmdDo:cmdDo, cmdDone:cmdDone, cmdDrawLog:cmdDrawLog, cmdFind:cmdFind, cmdHourHit:cmdHourHit, cmdItemWords:cmdItemWords, cmdLogAdd:cmdLogAdd, cmdMultiAsk:cmdMultiAsk, cmdNorm:cmdNorm, cmdPeriodGuard:cmdPeriodGuard, cmdPick:cmdPick, cmdPlanWords:cmdPlanWords, cmdSanDay:cmdSanDay, cmdSanOld:cmdSanOld, cmdSanTime:cmdSanTime, cmdSharedDay:cmdSharedDay, cmdStripRaw:cmdStripRaw, cmdTimeFromMs:cmdTimeFromMs, cmdTimeFromR:cmdTimeFromR, cmdTitleFix:cmdTitleFix, cmdTitleOk:cmdTitleOk, cmdWaitClear:cmdWaitClear, cmdYesNo:cmdYesNo, gid:gid, p2:p2, todayKey:todayKey, val:val, addDays:addDays, get CMDPEND(){ return CMDPEND }, set CMDPEND(v){ CMDPEND=v }, get CMDLAST(){ return CMDLAST }, set CMDLAST(v){ CMDLAST=v }, get CMDGEN(){ return CMDGEN }, get CMDCTX(){ return CMDCTX }, set CMDCTX(v){ CMDCTX=v }, get CMDLOG(){ return CMDLOG }, set CMDLOG(v){ CMDLOG=v }, get CMDSENT(){ return CMDSENT }, set CMDSENT(v){ CMDSENT=v }, get CMDASK(){ return CMDASK }, set CMDASK(v){ CMDASK=v }, get CMD_SECNAME(){ return CMD_SECNAME }, set CMD_SECNAME(v){ CMD_SECNAME=v }, });
var CMD_OOS = PLANS.CMD_OOS;
function cmdActPlan(a){ return PLANS.cmdActPlan(a) }
function cmdSan(j){ return PLANS.cmdSan(j) }
function cmdAiToken(){ return PLANS.cmdAiToken() }
function cmdDataCtx(){ return PLANS.cmdDataCtx() }
function cmdAiAsk(raw,retried,withIndex){ return PLANS.cmdAiAsk(raw,retried,withIndex) }
function aiRetry(raw,retried,withIndex){ return PLANS.aiRetry(raw,retried,withIndex) }
function cmdPlanOk(p,sent){ return PLANS.cmdPlanOk(p,sent) }
function cmdStraight(p){ return PLANS.cmdStraight(p) }
function cmdPreview(p){ return PLANS.cmdPreview(p) }
function cmdSend(txt?){ return PLANS.cmdSend(txt) }

/* Send a compact index only when the model asks for it. */
/* Time period guard: the model may misread «مش الصبح» or guess a bare hour. */
/* the bar's text guards live in src/bar/guards.ts */
var GUARDS = GUARDX.guards({ p2:p2, todayKey:todayKey, addDays:addDays, cmdNorm:cmdNorm });
var CMDYES = GUARDS.CMDYES, CMDNO = GUARDS.CMDNO;
function cmdLatin(x){ return GUARDS.cmdLatin(x) }
function cmdDayNorm(x){ return GUARDS.cmdDayNorm(x) }
function cmdDayGuard(raw,j){ return GUARDS.cmdDayGuard(raw,j) }
function cmdPeriodGuard(raw,j){ return GUARDS.cmdPeriodGuard(raw,j) }
function cmdYesNo(raw){ return GUARDS.cmdYesNo(raw) }
/* Day guard: weekday names and بكره/بعد بكره are resolved here from the real calendar. */
/* المسار السريع: أوامر قصيرة معروفة بالحرف، عشان الدوسة المتكررة تفضل فورية */
/* ---------- الإرسال: مسار واحد للفهم ----------
   كل رسالة بتروح للمخ. مفيش أي رجوع لكلمات مفتاحية تفهم الجملة، ومفيش كتابة
   لو المخ ما فهمش أو وقع. اللي محلي هنا تلات حاجات بس، وكلها تنفيذ مش فهم:
   «تمام»/«سيبها» على خطة اتعرّضت، ودوسة الزرار اللي شايلة خطة جاهزة، والفلتر
   اللي بيرفض عنوان بيقرا كجملة. */
/* العنوان لازم يبقى اسم قصير، مش جملة: لو بياخد كلامه كله أو فيه فعل أمر، مرفوض */
/* الكتابة الواحدة الواضحة بتتنفذ على طول ومعاها زرار تراجع. أي تعديل أو إلغاء
   لبيانات موجودة، وأي خطة متعددة، بتتعرض الأول قبل ما تتكتب. */
