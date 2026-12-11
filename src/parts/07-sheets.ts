/* the edit sheet lives in src/screens/sheet.ts */
var SHEET_DEPS:any = {
  gid:gid, editDay:editDay, esc:esc, dayKey:function(){ return ui.dayKey }, goals:function(){ return goals },
  SPC:SPC, doc:function(){ return document }
};
function edClose(){ return SH.edClose(SHEET_DEPS) }
function edOpen(kind, id){ return SH.edOpen(SHEET_DEPS, kind, id) }
function edState(){ return SH.edState() }
