/* The exams page's buttons: opening the form, saving one, deleting it, and the link. */
export interface ExamsActionDeps {
  exams: any;
  ui: any;
  val: any;
  gid: any;
  toast: any;
  render: any;
  todayKey: any;
  parse: any;
  uid: any;
}

/* الورقة بتفتح تحت الجدول، فبنوّدي العين عليها بدل ما يدوّر عليها */
function xScroll(D: any) {
  setTimeout(function () {
    try { var f = D.gid('xN'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'center', behavior: 'smooth' }) } catch (e) {}
  }, 80);
}

export function examsActions(D: ExamsActionDeps) {
  return {
    xaddopen: function () { D.ui.xEdit = null; D.ui.xAdd = true; D.render(); xScroll(D) },
    xaddclose: function () { D.ui.xAdd = false; D.ui.xEdit = null; D.render() },
    xeditopen: function (a) { D.ui.xEdit = String(a || ''); D.ui.xAdd = true; D.render(); xScroll(D) },
    xsave: function () {
      var n = String(D.val('xN') || '').trim();
      if (!n) { var f = D.gid('xN'); if (f) f.focus(); D.toast('اكتب اسم المادة'); return }
      var dk = D.val('xD') || D.todayKey();
      var t1 = String(D.val('xS') || '09:00'), t2 = String(D.val('xE') || '11:00');
      if (!/^\d{1,2}:\d{2}$/.test(t1) || !/^\d{1,2}:\d{2}$/.test(t2)) { D.toast('اختار وقت صحيح'); return }
      var a1 = t1.split(':'), a2 = t2.split(':'), d = D.parse(dk);
      d.setHours(+a1[0], +a1[1], 0, 0);
      var s = d.getTime();
      var de = new Date(d);
      de.setHours(+a2[0], +a2[1], 0, 0);
      var e = de.getTime();
      if (e <= s) e = s + 7200000;
      var id = D.ui.xEdit || D.uid();
      var was = D.exams.list().filter(function (x) { return x.id === id })[0];
      var loc = String(D.val('xL') || '').trim();
      /* لو عدّل امتحان جاي من الرابط، التعديل بيبقى بتاعه هو: بيتحفظ كإضافة يدوية ومصدره
         مبيغطيهوش في التحديث الجاي */
      var keepUid = was ? was.uid : '', keepUrl = was ? was.url : '';
      if (keepUrl) {
        var g = D.exams.gone();
        if (g.indexOf(id) < 0) g.push(id);
      }
      D.ui.xAdd = false;
      D.ui.xEdit = null;
      D.exams.saveOne({ id: id, n: n, s: s, e: e, loc: loc, uid: keepUrl ? '' : keepUid, url: '' });
      D.render();
      D.toast('اتحفظ الامتحان');
    },
    xdel: function (a) {
      var id = String(a || D.ui.xEdit || '');
      var x = D.exams.list().filter(function (y) { return y.id === id })[0];
      if (!x) return;
      if (!confirm('تحذف «' + x.n + '» من الجدول؟')) return;
      D.exams.del(id);
      D.ui.xAdd = false;
      D.ui.xEdit = null;
      D.render();
      D.toast('اتشال من الجدول');
    },
    ximport: function () { D.exams.importUrl(D.val('xUrl')) },
    xrefresh: function () { D.exams.refresh(true) },
    xdrop: function () {
      if (!D.exams.link()) return;
      if (!confirm('تشيل الجدول المستورد من الرابط؟ اللي ضفته بإيدك بيفضل.')) return;
      D.exams.drop();
      D.render();
      D.toast('اتشال الجدول المستورد');
    },
  };
}
