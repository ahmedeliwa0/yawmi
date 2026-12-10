/* ---------- generic edit sheet ---------- */
var edUI=null;
function edClose(){var b=gid('edBox'); if(b&&b.parentNode) b.parentNode.removeChild(b); edUI=null}
function edOpen(kind,id){
  var d=editDay(ui.dayKey), it=null, h='', ttl='';
  function f(a){return (a||[]).filter(function(x){return x.id===id})[0]}
  if(kind==='task') it=f(d.tasks); else if(kind==='note') it=f(d.notes); else if(kind==='spend') it=f(d.expenses); else if(kind==='bike') it=f(d.bike); else if(kind==='glow') it=(goals.g||[]).filter(function(x){return x.id===id})[0];
  if(!it) return;
  edClose(); edUI={kind:kind,id:id,day:ui.dayKey};
  if(kind==='task'||kind==='note'||kind==='glow'){
    ttl=kind==='task'?'تعديل المهمة':kind==='glow'?'تعديل الهدف':'تعديل الملاحظة';
    h='<textarea id="edTx" rows="3">'+esc(it.t||'')+'</textarea>'+((kind==='task'||kind==='glow')?'<label class="field-label" for="edRm" style="margin-top:10px">وقت التنبيه (اختياري)</label><input type="time" id="edRm" value="'+esc(it.r||'')+'">':'')+(kind==='glow'?'<label class="field-label" for="edLs" style="margin-top:10px">آخر خطوة وصلتلها</label><input type="text" id="edLs" value="'+esc(it.ls||'')+'"><label class="field-label" for="edNx" style="margin-top:10px">الخطوة الجاية</label><input type="text" id="edNx" value="'+esc(it.nx||'')+'"><label class="field-label" for="edHz" style="margin-top:10px">نوع الهدف</label><select id="edHz"><option value="">عادي</option><option value="m"'+(it.hz==="m"?' selected':'')+'>هدف الشهر</option><option value="y"'+(it.hz==="y"?' selected':'')+'>هدف السنة</option></select><label class="field-label" for="edDl" style="margin-top:10px">آخر ميعاد (اختياري)</label><input type="date" id="edDl" value="'+esc(it.dl||'')+'"><label class="field-label" for="edSt" style="margin-top:10px">الخطوات (سطر لكل خطوة)</label><textarea id="edSt" rows="4" placeholder="خطوة 1&#10;خطوة 2">'+esc((it.st||[]).map(function(y){return y.t}).join('\n'))+'</textarea>':'');
  }else if(kind==='spend'){
    ttl='تعديل المصروف';
    h='<select id="edCat">'+SPC.map(function(p){return '<option value="'+p[0]+'"'+(p[0]===it.c?' selected':'')+'>'+p[1]+'</option>'}).join('')+'</select>'+
      '<div class="fr"><div><label class="field-label" for="edAmt">المبلغ (جنيه)</label><input type="text" id="edAmt" inputmode="decimal" value="'+esc(it.a)+'" data-enter="edsave" autocomplete="off"></div></div>'+
      '<input type="text" id="edNote" placeholder="الوصف" value="'+esc(it.n||'')+'" data-enter="edsave" autocomplete="off">';
  }else{
    ttl='تعديل الرحلة';
    var hh=Math.floor((it.m||0)/60), mm=(it.m||0)%60;
    h='<div class="fr"><div><label class="field-label" for="edKm">المسافة (كم)</label><input type="text" id="edKm" inputmode="decimal" value="'+esc(it.km)+'" data-enter="edsave" autocomplete="off"></div>'+
      '<div><label class="field-label" for="edH">ساعات</label><input type="text" id="edH" inputmode="decimal" value="'+(hh||'')+'" data-enter="edsave" autocomplete="off"></div>'+
      '<div><label class="field-label" for="edM">دقايق</label><input type="text" id="edM" inputmode="numeric" value="'+(mm||'')+'" data-enter="edsave" autocomplete="off"></div></div>';
  }
  var box=document.createElement('div'); box.id='edBox'; box.className='edb'; box.setAttribute('data-act','edcancel');
  box.innerHTML='<div class="sh" data-act="edstop" role="dialog" aria-label="'+ttl+'"><h3>'+ttl+'</h3>'+h+'<div class="acts"><button class="btn primary" data-act="edsave">حفظ</button><button class="btn" data-act="edcancel">إلغاء</button>'+(kind==='task'?'<button class="btn" data-act="eddel" style="color:var(--danger)">احذف</button>':'')+'</div></div>';
  document.body.appendChild(box);
  var fe=box.querySelector('textarea,input'); if(fe){fe.focus(); try{var n=fe.value.length; fe.setSelectionRange(n,n)}catch(e){}}
}
