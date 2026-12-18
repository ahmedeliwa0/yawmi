/* The app-usage page inside الإعدادات: how long each app was on screen, read from
   Android's own usage log through the YawmiUsage plugin.

   The permission is the whole story here. Android keeps this behind "Usage access",
   a special permission that is not a normal prompt: the app cannot grant it to itself
   and there is no dialog to accept. So the page explains that in one line, offers the
   one button that opens the exact Settings screen, and shows the numbers only once he
   has switched it on. Without the permission it shows the explanation, never an empty
   page or a crash. On the web there is nothing to read at all, so it says that. */

export interface UsageViewDeps {
  esc(s: any): string;
  gid(id: string): any;
  toast(msg: string): void;
  window: any;
}

export function usageView(P: UsageViewDeps) {
function bridge() { return P.window.YawmiUsage || null }

function dur(ms) {
  var m = Math.round((+ms || 0) / 60000);
  if (m < 1) return 'أقل من دقيقة';
  var h = Math.floor(m / 60), r = m % 60;
  if (!h) return r + ' د';
  return h + ' س' + (r ? ' ' + r + ' د' : '');
}

function when(ms) {
  try {
    return new Date(+ms).toLocaleString('ar-EG-u-nu-latn', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return '' }
}

/** the whole body of the page, for one of: loading, web, need, ok, err */
function usageBody(st) {
  var h = '';
  if (st.mode === 'loading') return '<div class="muted" style="font-size:13px">بجيب البيانات…</div>';

  if (st.mode === 'web') {
    return '<div style="font-size:14px;line-height:1.8">سجل استخدام التطبيقات بيجي من أندرويد نفسه، فالشاشة دي بتشتغل في تطبيق الإدارة على الموبايل بس. على الموقع مفيش وصول للسجل ده.</div>';
  }

  if (st.mode === 'need') {
    return '<div style="font-size:14px;line-height:1.8">عشان تشوف قعدت قد إيه على كل تطبيق، أندرويد لازم يسمح للإدارة بـ«الوصول للاستخدام». الإذن ده مش بيتاخد من جوه التطبيق ومفيش رسالة بتوافق عليها — بتفتح إعدادات أندرويد وتفعّله بنفسك.</div>' +
      '<div class="muted" style="font-size:12.5px;line-height:1.7;margin-top:10px">الإعدادات › التطبيقات › الوصول الخاص › الوصول للاستخدام › الإدارة › فعّلها.</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
      '<button class="btn primary" data-act="usageopen">افتح إعدادات الصلاحية</button>' +
      '<button class="btn" data-act="usagerefresh">فعّلتها، حدّث</button></div>';
  }

  if (st.mode === 'err') {
    return '<div style="font-size:14px;line-height:1.8">مش قادر أقرا سجل الاستخدام دلوقتي' + (st.err ? ': ' + P.esc(st.err) : '.') + '</div>' +
      '<div style="margin-top:14px"><button class="btn" data-act="usagerefresh">جرّب تاني</button></div>';
  }

  // ok
  var apps = st.apps || [], max = 0, i;
  for (i = 0; i < apps.length; i++) if (+apps[i].ms > max) max = +apps[i].ms;
  h += '<div class="muted num" style="font-size:12px">' + P.esc(when(st.from)) + ' ← ' + P.esc(when(st.to)) +
    ' · ' + (st.days > 1 ? 'آخر ' + st.days + ' يوم' : 'آخر ٢٤ ساعة') + '</div>';
  if (!apps.length) {
    h += '<div class="muted" style="font-size:14px;line-height:1.8;margin-top:10px">مفيش تطبيق ظاهر في الفترة دي. لو لسه مفعّلتش الصلاحية من شوية، استنى دقايق وجرّب تحدّث.</div>';
  } else {
    h += '<ul class="list uselist" style="margin-top:8px">' + apps.map(function (a) {
      var pct = max ? Math.max(2, Math.round((+a.ms / max) * 100)) : 0;
      return '<li><div style="flex:1;min-width:0">' +
        '<div style="display:flex;justify-content:space-between;gap:10px"><b style="font-size:14.5px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + P.esc(a.label) + '</b>' +
        '<span class="num" style="font-size:13px;color:var(--ink2);flex:none">' + dur(a.ms) + '</span></div>' +
        '<div class="track" style="height:6px;margin-top:6px"><span style="width:' + pct + '%;background:var(--accent)"></span></div></div></li>';
    }).join('') + '</ul>';
  }
  h += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
    '<button class="btn" data-act="usagerefresh">حدّث</button>' +
    '<button class="btn" data-act="usageopen">إعدادات الصلاحية</button></div>';
  return h;
}

function usageView() {
  return '<div class="pgh"><b>استخدام التطبيقات</b></div>' +
    '<div class="card"><div id="useBody">' + usageBody({ mode: 'loading' }) + '</div></div>';
}

function paint() {
  var b = P.gid('useBody');
  if (!b) return;
  var B = bridge();
  if (!B) { b.innerHTML = usageBody({ mode: 'web' }); return }
  b.innerHTML = usageBody({ mode: 'loading' });
  B.status().then(function (s) {
    if (!s || !s.granted) { b.innerHTML = usageBody({ mode: 'need' }); return }
    return B.stats(1).then(function (r) {
      var el = P.gid('useBody'); if (!el) return;
      if (!r || !r.granted) { el.innerHTML = usageBody({ mode: 'need' }); return }
      el.innerHTML = usageBody({ mode: 'ok', apps: r.apps || [], from: r.from, to: r.to, days: r.days || 1 });
    });
  }).catch(function (e) {
    var el = P.gid('useBody'); if (!el) return;
    el.innerHTML = usageBody({ mode: 'err', err: (e && (e.message || e)) || '' });
  });
}

/* He leaves the app to switch the permission on (or off) in Settings, so coming back
   re-reads it: a grant fills the page in, a revoke falls back to the explanation. */
if (P.window.document && P.window.document.addEventListener) {
  P.window.document.addEventListener('visibilitychange', function () {
    if (!P.window.document.hidden && P.gid('useBody')) paint();
  });
}

function openSettings() {
  var B = bridge();
  if (!B) { P.toast('الشاشة دي بتشتغل في تطبيق الأندرويد بس'); return }
  B.openSettings();
}

  return { usageView, paint, usageBody, openSettings, dur };
}
