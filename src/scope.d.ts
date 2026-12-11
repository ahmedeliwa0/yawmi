/* What the build injects at the top of the page scope (see src/build.mjs): the data
   layer's names. They are typed loosely on purpose: the parts that have not moved to
   src/data yet still reach into them, and each migration step tightens its own part. */
declare var days: any;
declare var goals: any;
declare var st: any;
declare var moms: any;
declare var storeNorm: any;
declare var storeGet: any;
declare var storeEdit: any;
declare var storeSave: any;
declare var storeLoad: any;
declare var buildReminders: any;

/* The build drops these module namespaces into the same page scope (src/build.mjs).
   They are typed loosely on purpose: a part that still calls into them is either on its
   way into a module or is glue, and each step tightens its own part. */
declare var P: any;
declare var W: any;
declare var X: any;
declare var C: any;
declare var T: any;
declare var G: any;
declare var S: any;
declare var V: any;
declare var SH: any;
declare var SHX: any;
declare var B: any;
declare var M: any;
declare var K: any;
declare var CMP: any;
declare var ICS: any;
declare var FEED: any;
declare var CALG: any;
declare var APPT: any;
declare var PHONECALX: any;
declare var CALPAGE_X: any;
declare var GUARDX: any;
declare var TITLEX: any;
declare var PLANX: any;
declare var LRN: any;
declare var MET: any;
declare var CALACT: any;
declare var RIDEACT: any;
declare var LISTACT: any;
declare var SPENDACT: any;
declare var NAVACT: any;
declare var STUDYACT: any;
declare var SLEEPACT: any;
declare var CALEVACT: any;
declare var MOMACT: any;
declare var SETACT: any;
declare var FEEDACT: any;
declare var WIRDACT: any;
declare var PERACT: any;
declare var SHEETACT: any;
declare var CMDACT: any;
declare var TRIPX: any;
/* platform bridges the parts reach for */
declare var YawmiNative: any;
declare var YAWMI: any;
declare var edUI: any;
declare var CAMPX: any;
declare var DAYX: any;
declare var CORE: any;
declare var TIME: any;
declare var HOURX: any;
declare var FINDX: any;
declare var PLANWORDS: any;
declare var CHART: any;
declare var REVIEWX: any;
declare var PRAYX: any;
declare var SPENDX: any;
declare var DAYPANELX: any;
declare var DAYVIEWX: any;
declare var MONTHVIEWX: any;
declare var CARRYX: any;
declare var SLEEPX: any;
declare var CAMPVIEWX: any;
declare var HABITSX: any;
declare var HABVIEWX: any;
declare var CAMPSTATSX: any;
declare var WHEREX: any;
declare var SEARCHX: any;
declare var FEEDSVIEWX: any;
declare var STUDY2: any;
declare var STUDYVIEWX: any;
