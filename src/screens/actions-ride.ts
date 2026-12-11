/* The ride box's buttons: starting and ending a GPS ride, saving it, showing a saved ride's
   map, and logging a ride by hand. The trip state and the day store stay on the page. */
export interface RideActionDeps {
  st: any;
  TRIP: any;
  ui: any;
  days: any;
  commit: any;
  toast: any;
  tripSave: any;
  tripWatch: any;
  tripEnd: any;
  tripZeroWhy: any;
  tripStop: any;
  finishRide: any;
  numval: any;
  gid: any;
  val: any;
  rideCheck: any;
  editDay: any;
  uid: any;
  r2: any;
  hrs: any;
  num: any;
  speed: any;
  hm: any;
  longDate: any;
  undoDay: any;
  YawmiMap: any;
  YawmiTrip: any;
}

export function rideActions(D: RideActionDeps) {
  return {
    startride:function(){
      D.st.rideStart=Date.now(); D.st.rideEnd=null;
      D.TRIP.dist=0; D.TRIP.last=null; D.TRIP.pts=0; D.TRIP.acc=null; D.TRIP.fixAt=0; D.TRIP.err=''; D.TRIP.path=[]; D.TRIP.npath='';
      D.tripSave(); D.commit('state'); D.tripWatch(true); D.toast('بدأت الرحلة. سلامتك');
    },
    endride:function(){
      D.st.rideEnd=Date.now(); D.tripSave();
      D.tripEnd(function(){
        D.commit('state');
        if(!(D.TRIP.dist>5)) D.toast(D.tripZeroWhy()+' اكتب المسافة بإيدك.');
      });
    },
    saveride:function(){
      var km=D.numval('rdKm');
      if(!(km>0)){var el=D.gid('rdKm'); if(el) el.focus(); D.toast('اكتب المسافة بالكيلو'); return}
      D.finishRide(km);
    },
    bikemap:function(id){
      var d=D.days[D.ui.dayKey]||{}, b=(d.bike||[]).filter(function(x){return x.id===id})[0];
      if(!b||!b.p||!D.YawmiMap){ D.toast('مفيش مسار مسجل للرحلة دي'); return }
      var pts=[]; try{ pts=D.YawmiMap.dec(b.p) }catch(e){}
      if(pts.length<2){ D.toast('مفيش مسار مسجل للرحلة دي'); return }
      var km=+b.km||0, mn=+b.m||0;
      D.YawmiMap.open({pts:pts,meta:D.longDate(D.ui.dayKey)+' · '+D.num(km)+' كم'+(mn?' · '+D.hrs(mn)+' · '+D.speed(km,mn)+' كم/س':'')+(b.s&&b.e?' · '+D.hm(b.s)+' – '+D.hm(b.e):'')});
    },
    openloc:function(){ if(D.YawmiTrip&&D.YawmiTrip.openLocationSettings) D.YawmiTrip.openLocationSettings() },
    cancelride:function(){D.tripStop(); D.st.rideStart=null; D.st.rideEnd=null; D.TRIP.dist=0; D.TRIP.last=null; D.TRIP.pts=0; D.TRIP.fixAt=0; D.TRIP.path=[]; D.TRIP.npath=''; D.tripSave(); D.commit('state')},
    bkkm:function(a){var el=D.gid('bkKm'); if(el){el.value=a; el.focus()}},
    bkmin:function(a){var h=D.gid('bkH'), m=D.gid('bkM'); a=+a; if(h) h.value=Math.floor(a/60)||''; if(m) m.value=(a%60)||''},
    addbike:function(){
      var km=D.numval('bkKm'), h=D.numval('bkH')||0, mn=D.numval('bkM')||0, tot=Math.round(h*60+mn), s=D.val('bkS'), e=D.val('bkE');
      if(s&&e&&!tot){var pa=s.split(':'), pb=e.split(':'), df=(+pb[0]*60+(+pb[1]))-(+pa[0]*60+(+pa[1])); if(df<=0) df+=1440; tot=df}
      var bad=D.rideCheck(km,tot); if(bad){D.toast(bad); return}
      if(!(km>0)){var el=D.gid('bkKm'); if(el) el.focus(); D.toast('اكتب المسافة بالكيلو'); return}
      D.editDay(D.ui.dayKey).bike.push({id:D.uid(),km:D.r2(Math.min(km,1000)),m:Math.max(0,Math.min(tot,1440)),s:(s&&e)?s:null,e:(s&&e)?e:null});
      ['bkKm','bkH','bkM','bkS','bkE'].forEach(function(i){var el=D.gid(i); if(el) el.value=''});
      D.commit(D.ui.dayKey);
    },
    delbike:function(a){var k=D.ui.dayKey, d=D.editDay(k), sn=JSON.stringify(d); d.bike=d.bike.filter(function(x){return x.id!==a}); D.commit(k); D.undoDay(k,sn)}
  };
}
