/* The feed network layer and its small pure helpers: a short hash for ids, the host of a
   link, the Moodle export fix, a readable error, and fetching the file. No page state. */

export function h32(s: any): string { var h = 5381, i = 0; s = String(s==null?'':s); for (i=0;i<s.length;i++) h = ((h*33)^s.charCodeAt(i))>>>0; return h.toString(36) }

export function feedEvId(fid: string, uid: any, start: any): string { return 'ics-'+fid+'-'+h32(String(uid||'')+'@'+start) }

export function feedHost(url: any): string {
  var m = /^https?:\/\/([^\/?#]+)/i.exec(String(url||''));
  return m ? m[1] : 'تقويم مستورد';
}

/* Moodle's user/monthnow export comes back empty; all/recentupcoming returns the whole calendar. */
export function feedMoodleFix(url: any): string {
  var u = String(url||'');
  if (!/[?&]preset_/.test(u)) return u;
  return u.replace(/([?&])preset_what=[^&]*/, '$1preset_what=all').replace(/([?&])preset_time=[^&]*/, '$1preset_time=recentupcoming');
}

export function feedErr(e: any): string {
  var m = (e&&(e.message||e.name))||String(e||'');
  if (/Failed to fetch|NetworkError|Load failed|CORS|TypeError/i.test(m)) return 'المتصفح مش بيسمح بقراءة الرابط من برّه — نزّل الملف والزقه، أو استخدم التطبيق';
  return m||'مقدرتش أجيبه';
}

/* The link is read by the Android layer (no CORS there); in the browser we try and explain a refusal. */
export function feedFetch(url: any): Promise<string> {
  var w: any = window;
  if (w.YawmiFeed && w.YawmiFeed.fetch) return w.YawmiFeed.fetch(url);
  if (!/^https?:\/\//i.test(url)) return Promise.reject(new Error('الرابط لازم يبدأ بـ http'));
  if (!w.fetch) return Promise.reject(new Error('المتصفح ده مش بيعرف يقرا الروابط'));
  return w.fetch(url, { cache: 'no-store' }).then(function (r: any) {
    if (!r.ok) throw new Error('السيرفر رد '+r.status);
    return r.text();
  });
}
