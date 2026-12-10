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
