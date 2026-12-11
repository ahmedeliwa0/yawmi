(function(){
  function p2(n){return n<10?'0'+n:''+n}
  function key(d){return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
  var now=new Date(), t=key(now), y=new Date(now.getTime()-86400000), tm=key(y);
  function day(o){o=o||{};return {u:0,study:[],tasks:[],notes:[],bike:[],expenses:[],cash:null,pray:{},glow:{},ev:[],evs:[],hb:{},cg:{},wd:{},rv:{},_:(o)}
  }
  function mk(o){
    return {u:0,
      study:o.study||[], tasks:o.tasks||[], notes:o.notes||[], bike:o.bike||[], expenses:o.expenses||[],
      cash:o.cash===undefined?null:o.cash, pray:o.pray||{}, glow:o.glow||{}, ev:o.ev||[], evs:o.evs||[],
      hb:o.hb||{}, cg:o.cg||{}, wd:o.wd||{}, rv:o.rv||{}}
  }
  var days={};
  days[t]=mk({
    evs:[{id:'a1',t:'عيادة الأسنان',s:new Date(t+'T11:00:00').getTime(),e:new Date(t+'T11:30:00').getTime(),cal:'',pid:'',loc:'',w:'app'},{id:'a2',t:'مكالمة مع أحمد',s:new Date(t+'T18:00:00').getTime(),e:new Date(t+'T18:30:00').getTime(),cal:'',pid:'',loc:'',w:'app'}],
    tasks:[{id:'t1',t:'أراجع الفاتورة',d:false,r:0},{id:'t2',t:'أشتري حاجة من الصيدلية',d:true,r:1}],
    expenses:[{id:'x1',t:'قهوة',a:35},{id:'x2',t:'مواصلات',a:20}],
    cash:400,
    pray:{fajr:true,dhuhr:true},
    notes:[{id:'n1',t:'فكرة: أرتب ملفات الشغل'}],
    study:[{id:'s1',t:'مراجعة فصل ٣',m:45}],
    bike:[{id:'b1',d:6.4,m:22}],
    hb:{water:4},
    wd:{x:1}
  });
  days[tm]=mk({evs:[{id:'a3',t:'درس',s:new Date(tm+'T09:00:00').getTime(),e:new Date(tm+'T10:00:00').getTime(),cal:'',pid:'',loc:'',w:'app'}],tasks:[{id:'t3',t:'أدفع الكهربا',d:true,r:0}],expenses:[{id:'x3',t:'عشاء',a:120}],pray:{fajr:true,dhuhr:true,asr:true,maghrib:true,isha:true}});
  var payload={days:days,goals:{gs:['أخلص المشروع','أتمرن ٣ مرات في الأسبوع'],gv:{},
  habs:[{id:'h1',t:'قراية',n:30,s:t},{id:'h2',t:'امتناع',q:1,s:t,n:10}],
  camp:{n:'معسكر',s:t,d:5,t:'',p:20,gs:[{id:'g1',t:'هدف',s:t}]}},state:{}};
  try{ localStorage.setItem('yawmi.v1', JSON.stringify(payload)); localStorage.setItem('yawmi.v1.m','{}'); }catch(e){ document.title='SEED FAIL '+e }
})();
