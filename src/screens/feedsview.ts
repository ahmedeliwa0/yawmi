/* The import-a-calendar page: a link, a file, or pasted text, and the imported calendars with
   their last refresh. */

export interface FeedsViewDeps {
  feeds(): any[];
  esc(s: any): string;
  agoTxt(ms: number): string;
}

export function feedsPage(P: FeedsViewDeps) {
function feedsView(){
  var fs=P.feeds(), h='<div class="pgh"><button class="btn sm" data-act="pageback">› رجوع</button><b>استيراد تقويم</b></div>';
  h+='<div class="pg" style="--pc:var(--accent)">';
  h+='<div class="card"><b style="font-size:15px">رابط تقويم</b>'+
    '<div class="muted" style="font-size:13px;margin:6px 0 10px">من Moodle: التقويم › تصدير › «كل المواعيد»، وخد الرابط اللي فيه authtoken. الرابط بيفضل يتحدّث لوحده.</div>'+
    '<input type="url" id="fUrl" dir="ltr" placeholder="https://lms.example.edu/calendar/export_execute.php?..." autocomplete="off">'+
    '<button class="btn primary" data-act="feedadd" style="width:100%;margin-top:10px">استورد من الرابط</button></div>';
  h+='<div class="card"><b style="font-size:15px">ملف .ics</b>'+
    '<input type="file" id="fFile" accept=".ics,text/calendar,text/plain" aria-label="ملف التقويم" style="margin-top:10px;width:100%">'+
    '<div class="field-label" style="margin-top:12px">أو الزق محتوى الملف</div>'+
    '<textarea id="fTxt" rows="3" dir="ltr" placeholder="BEGIN:VCALENDAR ..." style="margin-top:6px;font-size:12px"></textarea>'+
    '<button class="btn" data-act="feedpaste" style="width:100%;margin-top:8px">استورد اللي مكتوب</button></div>';
  if(fs.length){
    h+='<div class="card"><b style="font-size:15px">التقاويم المستوردة</b>';
    fs.forEach(function(f){
      var st=f.at?('آخر تحديث '+P.agoTxt(f.at)):'لسه ما اتحدّثش';
      if(f.empty) st+=' · آخر مرة رجعت فاضية';
      if(f.err) st+=' · '+f.err;
      h+='<div style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px">'+
        '<div class="row" style="justify-content:space-between;align-items:baseline"><b>'+P.esc(f.name||'تقويم')+'</b><small class="num muted">'+((+f.n||0)+' موعد')+'</small></div>'+
        '<div class="muted" style="font-size:12px;margin-top:4px">'+P.esc(st)+'</div>'+
        '<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" data-act="feedrefresh" data-arg="'+P.esc(f.id)+'">حدّث</button>'+
        '<button class="btn sm" data-act="feeddel" data-arg="'+P.esc(f.id)+'" style="color:var(--danger)">احذفه ومعه مواعيده</button></div></div>';
    });
    h+='</div>';
  }else{
    h+='<div class="card"><div class="empty">مفيش تقويم مستورد لسه.</div></div>';
  }
  h+='<div class="card"><div class="muted" style="font-size:12px">مواعيد المستورد بتتحدّث من المصدر كل ما تفتح التطبيق، وأي تعديل عليها في الإدارة بيرجع زي ما هو في المصدر. حذف التقويم بيشيل مواعيده كلها مرة واحدة.</div></div>';
  h+='</div>';
  return h;
}
  return { feedsView };
}
