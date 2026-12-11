/* The study page's buttons: the subject sheet, the exam date picker, and the file list (pick, open, close, page, delete). */
export interface StudyActionDeps {
  A_: any;
  STV: any;
  commit: any;
  dpPaint: any;
  fileDel: any;
  gid: any;
  p2: any;
  stEdit: any;
  stFileRec: any;
  stFilesOf: any;
  stSub: any;
  stUI: any;
  studyData: any;
  stvClose: any;
  stvOpen: any;
  stvPage: any;
  toast: any;
  uid: any;
}

export function studyActions(D: StudyActionDeps) {
  return {
  stnewsub:function(){D.stEdit('')},
  dpOpen:function(){ if(!D.stUI) return; D.stUI.pick=!D.stUI.pick; if(D.stUI.exam) D.stUI.ym=D.stUI.exam.slice(0,7); D.dpPaint() },
  dpPrev:function(){ var u=D.stUI; if(!u) return; var y=+u.ym.slice(0,4), m=+u.ym.slice(5,7)-2; if(m<0){m=11;y--} u.ym=y+'-'+D.p2(m+1); D.dpPaint() },
  dpNext:function(){ var u=D.stUI; if(!u) return; var y=+u.ym.slice(0,4), m=+u.ym.slice(5,7); if(m>11){m=0;y++} u.ym=y+'-'+D.p2(m+1); D.dpPaint() },
  dpPick:function(a){ var u=D.stUI; if(!u) return; u.exam=String(a||''); u.ym=u.exam.slice(0,7); u.pick=false; D.dpPaint() },
  dpClear:function(){ var u=D.stUI; if(!u) return; u.exam=''; u.pick=false; D.dpPaint() },
  stedit:function(a){D.stEdit(a)},
  stcancel:function(){D.stUI=null; var b=D.gid('stBox'); if(b&&b.parentNode) b.parentNode.removeChild(b)},
  stsave:function(){
    var u=D.stUI; if(!u) return;
    var n=D.gid('stN'), m=D.gid('stM');
    var name=((n&&n.value)||'').trim();
    if(!name){ D.toast('اكتب اسم المادة'); return }
    var s=D.studyData(), exam=u.exam||'', note=((m&&m.value)||'').trim();
    if(u.id){ var x=D.stSub(u.id); if(x){ x.name=name; x.exam=exam; x.note=note } }
    else s.subs.push({id:D.uid(),name:name,exam:exam,note:note});
    D.A_.stcancel(); D.commit('goals'); D.toast('اتحفظت');
  },
  stdelsub:function(){
    var u=D.stUI; if(!u||!u.id) return;
    var sub=D.stSub(u.id), nf=D.stFilesOf(u.id).length;
    if(!confirm('تحذف مادة «'+((sub&&sub.name)||'')+'»؟\n\nهيتشال معاها '+nf+' ملف محفوظ على الجهاز، والحذف مش بيترجع.')) return;
    var s=D.studyData();
    s.files.filter(function(f){return f.sub===u.id}).forEach(function(f){ D.fileDel(f.id) });
    s.files=s.files.filter(function(f){return f.sub!==u.id});
    s.subs=s.subs.filter(function(x){return x.id!==u.id});
    D.A_.stcancel(); D.commit('goals'); D.toast('اتشالت');
  },
  stpick:function(a){ var el=D.gid('stf-'+a); if(el) el.click() },
  stopen:function(a){ D.stvOpen(a) },
  stclose:function(){ D.stvClose() },
  stprev:function(){ if(D.STV.doc) D.stvPage(D.STV.page-1) },
  stnext:function(){ if(D.STV.doc) D.stvPage(D.STV.page+1) },
  stdel:function(a){
    var f=D.stFileRec(a); if(!f) return;
    var s=D.studyData();
    s.files=s.files.filter(function(x){return x.id!==f.id});
    D.fileDel(f.id); D.commit('goals'); D.toast('اتشال: '+f.name);
  },
  };
}
