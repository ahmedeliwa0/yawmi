/* The calendar grid: date maths for the month cells, the span an event covers, the events
   of one day, and how an event or a calendar is labelled. No rendering, no storage. */

export interface CalGridDeps {
  parse: any;
  key: any;
  addDays: any;
  monthWeeks: any;
  ui: any;
  hm: any;
  p2: any;
  esc: any;
  feedLabel: any;
  CAL: any;
}

export function calGrid(P: CalGridDeps) {
function calMs(k,hh,mm){var d=P.parse(k); d.setHours(hh||0,mm||0,0,0); return d.getTime()}
function calCells(){
  var out=[], w=P.monthWeeks(P.ui.cY,P.ui.cM);
  w.forEach(function(s){for(var i=0;i<7;i++) out.push(P.addDays(s,i))});
  return out;
}
function calSpan(e){
  var out=[], k, end, g=0;
  if(e.allDay&&e.d0){k=e.d0; end=e.d1||e.d0}
  else{k=P.key(new Date(+e.begin)); end=P.key(new Date(Math.max(+e.begin,+e.end-1)))}
  while(k<=end&&g<40){out.push(k); k=P.addDays(k,1); g++}
  return out;
}
function calFor(k){
  var out=[];
  P.CAL.ev.forEach(function(e){if(calSpan(e).indexOf(k)>=0) out.push(e)});
  return out;
}
function calTime(e){
  if(e.allDay) return 'طوال اليوم';
  var d=new Date(+e.begin);
  return P.hm(P.p2(d.getHours())+':'+P.p2(d.getMinutes()));
}
function calSub(e){
  var out=[calTime(e)], nm=String(e.calName||'').trim();
  if(nm&&nm.indexOf('@')<0) out.push(P.esc(nm));
  if(e.loc) out.push(P.esc(e.loc));
  return out.join(' · ');
}
function calMeta(e){
  var out=[], nm=String(e.calName||'').trim();
  if(nm&&nm.indexOf('@')<0) out.push(P.esc(nm));
  if(e.cat) out.push(P.esc(e.cat));
  if(e.feed) out.push('من '+P.esc(P.feedLabel(e.feed)||'تقويم مستورد'));
  if(e.loc) out.push(P.esc(e.loc));
  return out.join(' · ');
}
function calIsShared(c){return !!(c&&c.owner&&c.account&&String(c.owner).toLowerCase()!==String(c.account).toLowerCase())}
function calLabel(c){
  if(!c) return '';
  var nm=String(c.name||'').trim()||'تقويم', bits=[];
  if(calIsShared(c)) bits.push('مشترك');
  else if(nm.indexOf('@')>=0) bits.push('حسابك');
  else if(/^Holidays in /i.test(nm)||/^Birthday calendar$/i.test(nm)) bits.push('جاهز من جوجل');
  bits.push(nm);
  if(!c.writable) bits.push('للقراءة بس');
  return bits.join(' · ');
}
  return { calMs, calCells, calSpan, calFor, calTime, calSub, calMeta, calIsShared, calLabel };
}
