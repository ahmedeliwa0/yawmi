/* ---------- boot ---------- */
(function(){
  var n=new Date();
  gid('todayLabel').textContent=WD[wIdx(key(n))]+' '+n.getDate()+' '+MONTHS[n.getMonth()];
  var h=location.hash.slice(1); if(['day','month','review','goals'].indexOf(h)>=0) ui.tab=h;
  themeLbl(); loadLocal(); loadOutbox(); render(); addVerLine(); setStatus('wait','جاري الاتصال'); initStore(); migrateImgs(); setTimeout(backfill,4000);
  try{ if(st.rideStart&&!st.rideEnd){ tripLoad(); tripWatch(false) } }catch(e){}
  /* the calendar card needs what the calendar page needs, so read it now instead of waiting
     for him to open the calendar tab */
  setTimeout(calUpStart,900);
  setTimeout(feedAuto,6000);
  /* الامتحانات: الموعد في التقويم بيتظبط من القايمة، والرابط بيتحدّث لوحده */
  try{ examsSync(); examsAuto() }catch(e){}
  document.addEventListener('visibilitychange',function(){ if(!document.hidden&&Date.now()-(CAL.wAt||0)>300000) calUpStart() });
  setInterval(tripLive,1000);
  setInterval(function(){ if(st.rideStart&&!st.rideEnd&&tripNative()) tripPull() },2000);
  setInterval(function(){ if(st.rideStart&&!st.rideEnd&&tripNative()) tripStatus() },6000);
})();
