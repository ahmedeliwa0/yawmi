/* The review charts: the eighteen-week commitment map, and the last thirty days of energy,
   mood and focus as three lines. */

export interface ReviewDeps {
  todayKey(): string;
  addDays(k: string, n: number): string;
  weekStart(k: string): string;
  dsc(k: string): number;
  days: any;
}

export function review(P: ReviewDeps) {
function heatReview(){
  var tk=P.todayKey(), st=P.addDays(P.weekStart(tk),-119), c='', n=0;
  for(var i=0;i<126;i++){var k=P.addDays(st,i); if(k>tk){c+='<i style="visibility:hidden"></i>'; continue}
    var s=P.dsc(k), l=s<=0?0:s<.34?1:s<.67?2:s<1?3:4; if(l) n++;
    c+='<i title="'+k+'" style="border-radius:3px;background:'+(l?'color-mix(in srgb,var(--accent) '+(l*25)+'%,transparent)':'var(--grid)')+(k===tk?';outline:1px solid var(--ink2)':'')+'"></i>'}
  return '<div class="card"><div class="yc-hd"><b>خريطة الالتزام</b><span class="num">'+n+' يوم نشط · 18 أسبوع</span></div><div style="overflow-x:auto;direction:ltr"><div style="display:grid;grid-auto-flow:column;grid-template-rows:repeat(7,14px);grid-auto-columns:14px;gap:3px;width:max-content">'+c+'</div></div><div class="muted" style="font-size:11.5px;margin-top:6px">الصلاة + الورد والأذكار + العادات</div></div>';
}
function moodReview(){
  var tk=P.todayKey(), S=[['e','الطاقة','--score'],['m','المزاج','--pc'],['f','التركيز','--glow']], cnt=0, sv='';
  var ks=[]; for(var i=29;i>=0;i--) ks.push(P.addDays(tk,-i));
  S.forEach(function(s){var pth='',pen=false,sum=0,c=0;
    ks.forEach(function(k,i){var v=P.days[k]&&P.days[k].rv?P.days[k].rv[s[0]]:0; if(v>=1&&v<=5){pth+=(pen?'L':'M')+(5+i/29*290).toFixed(1)+' '+(110-(v-1)*25)+' '; pen=true; sum+=v; c++; cnt++}else pen=false});
    s.push(c?(sum/c).toFixed(1):'-'); sv+='<path d="'+pth+'" fill="none" stroke="var('+s[2]+')" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'});
  if(!cnt) return '<div class="card"><div class="yc-hd"><b>الطاقة والمزاج والتركيز</b><span>آخر 30 يوم</span></div><div class="yc-ln">سجّل مراجعة يومك وهيظهر الرسم هنا.</div></div>';
  var g=''; for(var j=1;j<=5;j++) g+='<line x1="5" x2="295" y1="'+(110-(j-1)*25)+'" y2="'+(110-(j-1)*25)+'" stroke="var(--grid)"/>';
  return '<div class="card"><div class="yc-hd"><b>الطاقة والمزاج والتركيز</b><span>آخر 30 يوم · من 1 لـ 5</span></div><div style="direction:ltr"><svg viewBox="0 0 300 120" width="100%" role="img" aria-label="الطاقة والمزاج والتركيز">'+g+sv+'</svg></div><div class="row" style="gap:12px;margin-top:4px;font-size:12.5px">'+S.map(function(s){return '<span><i class="dot" style="background:var('+s[2]+')"></i> '+s[1]+' <b class="num">'+s[3]+'</b></span>'}).join('')+'</div></div>';
}
  return { heatReview, moodReview };
}
