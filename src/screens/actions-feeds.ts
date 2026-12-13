/* Imported calendars: adding one from a link, pasting one in, refreshing, and deleting. */
export interface FeedsActionDeps {
  feedAddFromUrl: any;
  feedAddFromText: any;
  feedById: any;
  feedDrop: any;
  feedRefresh: any;
  render: any;
  toast: any;
  val: any;
}

export function feedsActions(D: FeedsActionDeps) {
  return {
  feedadd:function(){D.feedAddFromUrl(D.val('fUrl'))},
  feedpaste:function(){D.feedAddFromText(D.val('fTxt'),'ملف مستورد')},
  feedrefresh:function(a){D.feedRefresh(a,true)},
  feeddel:function(a){
    var f=D.feedById(a); if(!f) return;
    if(!confirm('تحذف «'+(f.name||'التقويم')+'» وكل مواعيده؟')) return;
    D.feedDrop(a); D.render(); D.toast('اتحذف التقويم ومواعيده');
  },
  };
}
