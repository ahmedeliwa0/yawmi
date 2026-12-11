/* ---------- small html builders ---------- */
/* the meters and the moments live in src/screens/bits.ts and src/screens/moments.ts */
var BIT_DEPS:any = { gw:gw, prayN:prayN, dayKey:function(){ return ui.dayKey } };
var MOM_DEPS:any = {
  uid:uid, esc:esc, longDate:longDate,
  get moms(){ return moms }, get ui(){ return ui },
  growMom:function(){ growMom() }, raf:function(fn){ requestAnimationFrame(fn) }
};
function meter(a,b,c,d){ return B.meter(a,b,c,d) }
function dayMeters(m,d,k?){ return B.dayMeters(BIT_DEPS,m,d,k) }
function normMom(d,id){ return M.normMom(MOM_DEPS,d,id) }
function momsIn(keys){ return M.momsIn(MOM_DEPS,keys) }
function momItem(m,del){ return M.momItem(MOM_DEPS,m,del) }
function momBox(){ return M.momBox(MOM_DEPS) }
function momPage(k){ return M.momPage(MOM_DEPS,k) }
function momsReview(keys,title){ return M.momsReview(MOM_DEPS,keys,title) }
var IMGX = IMGX_M.imgStore({
  astP:astP,
  dirty:dirty,
  idbP:idbP,
  migrating:migrating,
  get moms(){ return moms },
  queue:queue,
  render:render,
  saveLocal:saveLocal,
  toast:toast,
  upBusy:upBusy,
  get upQ(){ return upQ },
  upWarned:upWarned,
  ver:ver
});
function readImg(...a:any[]){ return (IMGX.readImg as any)(...a) }
function idb(...a:any[]){ return (IMGX.idb as any)(...a) }
function idbDo(...a:any[]){ return (IMGX.idbDo as any)(...a) }
function imgPut(...a:any[]){ return (IMGX.imgPut as any)(...a) }
function imgGet(...a:any[]){ return (IMGX.imgGet as any)(...a) }
function imgDel(...a:any[]){ return (IMGX.imgDel as any)(...a) }
function scaleImg(...a:any[]){ return (IMGX.scaleImg as any)(...a) }
function readImg2(...a:any[]){ return (IMGX.readImg2 as any)(...a) }
function assetsNs(...a:any[]){ return (IMGX.assetsNs as any)(...a) }
function delAsset(...a:any[]){ return (IMGX.delAsset as any)(...a) }
function dataBlob(...a:any[]){ return (IMGX.dataBlob as any)(...a) }
function packFull(...a:any[]){ return (IMGX.packFull as any)(...a) }
function pumpUp(...a:any[]){ return (IMGX.pumpUp as any)(...a) }
function backfill(...a:any[]){ return (IMGX.backfill as any)(...a) }
function blobData(...a:any[]){ return (IMGX.blobData as any)(...a) }
function fullPhoto(...a:any[]){ return (IMGX.fullPhoto as any)(...a) }
function collectPhotos(...a:any[]){ return (IMGX.collectPhotos as any)(...a) }
function migrateImgs(...a:any[]){ return (IMGX.migrateImgs as any)(...a) }
function commitMom(...a:any[]){ return (IMGX.commitMom as any)(...a) }

/* ---------- moment photos: full image in IndexedDB, small thumbnail inside the synced doc ---------- */
var idbP=null, migrating={};
/* full photos shared across devices through the artifact's asset store: one small file per photo, quota-checked, one upload at a time */
var astP=null, upQ=[], upBusy=false, upWarned=false;
/* old moments kept a big base64 image in localStorage: move it to IndexedDB and keep only a thumbnail */
