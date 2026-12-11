/* The moments: opening, writing, editing and deleting one, and the big photo view. */
export interface MomentsActionDeps {
  commitMom: any;
  delAsset: any;
  gid: any;
  imgDel: any;
  imgGet: any;
  imgPut: any;
  p2: any;
  pumpUp: any;
  render: any;
  swap: any;
  toast: any;
  ui: any;
  uid: any;
  upQ: any;
  val: any;
  moms: any;
  gone: any;
}

export function momentsActions(D: MomentsActionDeps) {
  return {
  editmom:function(a){var m=D.moms[a]; if(!m) return; D.ui.momEdit=a; D.ui.momForm=false; D.ui.momImg=m.img||null; var el=D.gid('momTx'); if(el) el.value=m.t; D.render(); window.scrollTo(0,0); el=D.gid('momTx'); if(el) el.focus()},
  momnew:function(){D.ui.momEdit=null; D.ui.momImg=null; var el0=D.gid('momTx'); if(el0) el0.value=''; D.ui.momForm=true; D.render(); var el=D.gid('momTx'); if(el) el.focus()},
  momcancel:function(){D.ui.momForm=false; D.ui.momEdit=null; D.ui.momImg=null; D.render()},
  momrmimg:function(){D.ui.momImg=null; D.render()},
  momsave:function(){
    var t=D.val('momTx').trim();
    if(!t&&!D.ui.momImg){D.toast('اكتب اللحظة أو أضف صورة'); var el=D.gid('momTx'); if(el) el.focus(); return}
    if(D.ui.momEdit&&D.moms[D.ui.momEdit]){
      var em=D.moms[D.ui.momEdit]; em.t=t; em.img=D.ui.momImg||null; em.u=Date.now();
      var fl=(D.ui.momFull&&D.ui.momFullOf===D.ui.momImg)?D.ui.momFull:null, oa=em.aid;
      if(fl){D.imgPut(D.ui.momEdit,fl); em.aid=null; if(oa) D.delAsset(oa); D.upQ.push(D.ui.momEdit); D.pumpUp()}
      else if(!D.ui.momImg){D.imgDel(D.ui.momEdit); em.aid=null; if(oa) D.delAsset(oa)}
      var eid=D.ui.momEdit; D.ui.momEdit=null; D.ui.momForm=false; D.ui.momImg=null; D.commitMom(eid);  return;
    }
    var n=new Date(), id=D.uid();
    var fl=(D.ui.momFull&&D.ui.momFullOf===D.ui.momImg)?D.ui.momFull:null; if(fl){D.imgPut(id,fl); D.upQ.push(id); D.pumpUp()}
    D.moms[id]={id:id,k:D.ui.dayKey,t:t,at:D.p2(n.getHours())+':'+D.p2(n.getMinutes()),img:D.ui.momImg||null,u:Date.now()};
    D.ui.momForm=false; D.ui.momImg=null; D.commitMom(id); 
  },
  delmom:function(a){var m=D.moms[a]; if(!m) return; D.gone[a]=true; delete D.moms[a]; if(D.ui.momBig===a) D.ui.momBig=null; D.commitMom(a);
    var dt=setTimeout(function(){if(m.aid) D.delAsset(m.aid); D.imgDel(a)},3000);
    D.toast('اتحذفت اللحظة',function(){clearTimeout(dt); delete D.gone[a]; m.u=Date.now(); D.moms[a]=m; D.commitMom(a)})},
  mombig:function(a){D.ui.momBig=a; D.ui.lbSeen=false; D.ui.momBigSrc=null; D.render(); D.imgGet(a).then(function(u){ var m=D.moms[a]; if(!u&&m&&m.aid) u='/_blob/'+m.aid; if(u&&D.ui.momBig===a){D.ui.momBigSrc=u; D.ui.momBigFor=a; D.render()} })},
  momclose:function(){D.ui.momBig=null; D.ui.lbSeen=false; D.render()},
  emoms:function(){D.ui.eMom=true; D.render(); window.scrollTo(0,0); D.swap()},
  };
}
