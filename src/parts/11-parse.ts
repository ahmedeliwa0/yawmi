/* the word tables and the pure matchers now live in src/bar/parse.ts; the build puts
   their names in this scope before the parser below runs */
var CMD_NUMW = P.CMD_NUMW, CMD_SECS = P.CMD_SECS, CMD_SECNAME = P.CMD_SECNAME, CMD_WDS = P.CMD_WDS;
var cmdNumConvert = P.cmdNumConvert, cmdLoose = P.cmdLoose, cmdRe = P.cmdRe, cmdCat = P.cmdCat, cmdStripRaw = P.cmdStripRaw;

/* ---------- الأرقام بالكلام: خمسين، خمسة وعشرين، مية، ألف، تلاتة آلاف ---------- */
/* ---------- الأقسام ---------- */
/* ---------- الأيام ---------- */
/* ---------- المدة: بعد ساعة، بعد نص ساعة، بعد ٣ أيام، بعد أسبوع ---------- */
/* ---------- الوقت ---------- */
/* ---------- الساعة من غير صباح/مساء ----------
   مش بنسأل «الصبح ولا بالليل» كل مرة: بنشوف تفضيله المحفوظ للساعة،
   وإلا ناخد أقرب وقت جاي. التفضيل بيتعلم من كلامه الصريح ومن أي جواب. */
/* the learned hour lives in src/bar/hours.ts */
/* CMDLOG and cmdSaveLog belong to the bar, which is not in the test bundle: reach them only
   when they are there, so the parser can be tested on its own. */
var HOURS = HOURX.hours({ get CMDLOG(){ return (typeof CMDLOG !== 'undefined') ? CMDLOG : [] }, cmdSaveLog:function(){ if(typeof cmdSaveLog === 'function') cmdSaveLog() }, addDays:addDays });
function cmdHourSave(...a){ return HOURS.cmdHourSave(...a) }
function cmdHourList(...a){ return HOURS.cmdHourList(...a) }
function cmdHourDel(...a){ return HOURS.cmdHourDel(...a) }
function cmdHourClear(...a){ return HOURS.cmdHourClear(...a) }
function cmdHourName(...a){ return HOURS.cmdHourName(...a) }
function cmdPerWord(...a){ return HOURS.cmdPerWord(...a) }
function cmdHourLearn(...a){ return HOURS.cmdHourLearn(...a) }
function cmdHourFix(...a){ return HOURS.cmdHourFix(...a) }
function cmdNoteOnce(...a){ return HOURS.cmdNoteOnce(...a) }
/* «مرة واحدة بس»: يرجّع الساعة زي ما كانت، والجملة اللي فاتت تفضل زي ما هي */
/* بيتعلم من كلامه: «بكرة ٨ بالليل» معناها إن ٨ عنده بالليل. بيرجّع true أول مرة بس */
/* يحوّل ساعة ناقصة لساعة كاملة. بيرجّع {tm, k} وممكن k يتغيّر لبكره لو الساعة عدّت */
/* ---------- اللي بيتشال من العنوان ---------- */
/* ---------- البحث عن حاجة موجودة (للمسح والتعديل) ---------- */
function cmdDays(...a){ return FIND.cmdDays(...a) }
function cmdDayPhrase(...a){ return FIND.cmdDayPhrase(...a) }
function cmdNoun(...a){ return FIND.cmdNoun(...a) }
/* finding an item lives in src/bar/find.ts */
var FIND = FINDX.find({ getDay:getDay, cmdNorm:function(x){ return cmdNorm(x) }, cmdDays:function(){ return FIND.cmdDays() }, get days(){ return days }, addDays:addDays, todayKey:todayKey, get cmdDayWord(){ return cmdDayWord }, get cmdDateTxt(){ return cmdDateTxt } });
function cmdFind(kind,q,dayHint){ return FIND.cmdFind(kind,q,dayHint) }
function cmdPick(list){ return FIND.cmdPick(list) }

/* ---------- تصحيح الكلمة المكتوبة غلط ----------
   «الغلي» معناها «الغي»، و«النهاردم» معناها «النهارده». بنصلّح بس لما الكلمة قريبة
   جدًا من كلمة أمر معروفة، وفعل قريب بنصلّحه بس لو في أول الجملة أو بعد رابط،
   عشان مانلمسش اسم زي «شاي غلي». */
var CMD_VLEX = ['الغي', 'الغى', 'الغاء', 'الغيه', 'كنسل', 'كانسل', 'امسح', 'امسحي', 'احذف', 'شيل', 'شيلها',
  'ضيف', 'ضيفلي', 'اضف', 'اضيف', 'زود', 'زودلي', 'حط', 'حطلي', 'سجل', 'سجللي', 'اعمل', 'خلي', 'عايز', 'عاوز',
  'فكرني', 'ذكرني', 'نبهني', 'افتكرني', 'خلصت', 'خلص', 'علم', 'عملتها', 'تم', 'غير', 'عدل', 'اجل', 'مد', 'قدم',
  'افتح', 'افتحلي', 'وريني', 'وديني', 'خدني', 'روح', 'خش', 'ادخل', 'اذهب', 'صرفت', 'دفعت', 'اشتريت', 'صرف', 'دفع', 'عرض'];
var CMD_WLEX = ['النهارده', 'بكره', 'امبارح', 'غدا'];
/* عنوان مهمة/موعد مينفعش يكون كلمة أمر أو قريبة منها: «ضيف الغلي» مش مهمة اسمها الغلي */
/* how a plan is worded lives in src/bar/planwords.ts */
var PLANW = PLANWORDS.planWords({ CMD_SECNAME:CMD_SECNAME, get cmdClockTxt(){ return cmdClockTxt }, get cmdClockWords(){ return cmdClockWords }, cmdDayPhrase:function(k){ return cmdDayPhrase(k) }, get cmdDigits(){ return cmdDigits }, cmdNoun:function(k){ return cmdNoun(k) }, get cmdTimeFromMs(){ return cmdTimeFromMs }, get cmdTimeFromR(){ return cmdTimeFromR }, getDay:getDay });
function cmdItemWords(...a){ return PLANW.cmdItemWords(...a) }
function cmdHourHit(...a){ return PLANW.cmdHourHit(...a) }
function cmdPlanWords(...a){ return PLANW.cmdPlanWords(...a) }
function cmdDoneWords(...a){ return PLANW.cmdDoneWords(...a) }
function cmdSharedDay(...a){ return PLANW.cmdSharedDay(...a) }
function cmdMultiAsk(...a){ return PLANW.cmdMultiAsk(...a) }
/* مواعيد الساعة كذا في يوم معيّن (بنجرّب الصبح والليل لو الساعة مش محدّدة) */
/* لما الكلام يبان إلغاء بس مش مفهوم: نقول له إحنا فاهمين إيه ونقترحه كزرار */
/* ---------- جملة واحدة → خطة ---------- */
/* ---------- تقسيم الجملة المركبة ---------- */
/* ---------- الرد على السؤال المعلّق ---------- */
/* ---------- كلامه عن الشريط نفسه، مش أمر ----------
   «انت ما تحفظش النص بتاع الجمله انت افهم المراد» مش أمر بيتنفذ في بياناته،
   ده تصحيح لطريقة شغلي. لازم يتفهم هنا محليًا حتى لو النت قطع، ويتنفذ فعلًا:
   وقف حفظ الجمل وامسح اللي اتحفظ. */
/* ---------- خطة من أكتر من خطوة ----------
   لو الجملة فيها كذا حاجة («ضيف ٦ مهام والغي المهام الحالية») بنعرض الخطة كلها
   الأول من غير ما نلمس بياناته، وبعد التأكيد بتنفذ مرة واحدة بتراجع واحد. */
/* السطر بيقول الحاجة بس — اليوم بيتكتب مرة واحدة فوق */
/* سطر الملخص بعد التنفيذ: اللي اتعمل، برضه من غير تاريخ */
/* اليوم المشترك: لو كل الخطوات في نفس اليوم بيتكتب مرة واحدة في العنوان */
/* <<< cmd-core */
