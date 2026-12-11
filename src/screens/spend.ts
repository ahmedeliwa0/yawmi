/* The spend page: the month total, the category groups, and the list. */

export interface SpendDeps {
  SPC: any;
  bikeStats: any;
  dayM: any;
  dayMeters: any;
  getDay: any;
  hrs: any;
  longDate: any;
  lvl: any;
  num: any;
  prayN: any;
  r2: any;
  spGroups: any;
  spTotal: any;
  ui: any;
}

export function spend(P: SpendDeps) {
function spendPage(k,d){
  var ex=d.expenses||[], tot=P.spTotal(d), cat=P.ui.spCat||'transport', by={};
  ex.forEach(function(x){by[x.c]=P.r2((by[x.c]||0)+(+x.a||0))});
  var h='<div class="card"><h2>مصروفات اليوم <small class="num">'+ex.length+' بند</small></h2><div class="score-head" style="margin-bottom:12px"><div class="big num">'+P.num(tot)+'<small>جنيه</small></div><div class="muted" style="font-size:13px">إجمالي اليوم</div></div>';
  var tg=P.SPC.filter(function(x){return by[x[0]]}).map(function(x){return '<span class="tag P.num">'+x[1]+' '+P.num(by[x[0]])+'</span>'}).join('');
  if(tg) h+='<div class="subj-sum" style="margin-top:0">'+tg+'</div>';
  var cash=(typeof d.cash==='number')?d.cash:null, rem=(cash===null)?null:P.r2(cash-tot);
  h+='<div style="border-top:1px solid var(--line);margin-top:14px;padding-top:14px"><div class="row" style="align-items:flex-end"><div style="flex:1 1 120px"><label class="field-label" for="spCash">المبلغ اللي معايا</label><input type="text" id="spCash" inputmode="decimal" placeholder="مثلاً 200" value="'+(cash===null?'':cash)+'" data-enter="setcash" autocomplete="off"></div><button class="btn primary" data-act="setcash">حفظ</button></div>';
  h+=(rem===null)?'':'<div class="score-head" style="margin-top:12px"><div class="big num"'+(rem<0?' style="color:var(--danger)"':'')+'>'+(rem<0?'−':'')+String(Math.abs(rem))+'<small>جنيه</small></div><div class="muted" style="font-size:13px">'+(rem<0?'عجز عن اللي معاك':'المتبقي')+'</div></div>';
  h+='</div>';
  h+='</div><div class="card"><h2>سجّل مصروف</h2><div class="row" style="margin-bottom:12px">'+P.SPC.map(function(x){return '<button class="chip" data-act="spcat" data-arg="'+x[0]+'" aria-pressed="'+(cat===x[0])+'">'+x[1]+'</button>'}).join('')+'</div>'+
    '<div class="addmini"><input type="text" id="spAmt" inputmode="decimal" placeholder="المبلغ بالجنيه" aria-label="المبلغ" data-enter="addspend" autocomplete="off"><button class="btn primary" data-act="addspend">أضف</button></div>'+
    (cat==='other'?'<div class="addmini" style="margin-top:8px"><input type="text" id="spNote" placeholder="إيه المصروف؟ (اختياري)" aria-label="وصف المصروف" data-enter="addspend" autocomplete="off"></div>':'')+'</div>';
  h+='<div class="dh">المصروفات المسجلة <span class="num">'+(ex.length||'')+'</span></div>';
  h+=ex.length?P.spGroups(ex):'<div class="card"><div class="empty">مفيش مصروفات في اليوم ده.</div></div>';
  return h;
}
  return { spendPage };
}
