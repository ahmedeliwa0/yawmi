/* The ICS reader: unfolding, unescaping, dates, one property, simple repeats, and the
   whole-file parse. Pure: no page state, no storage. */

export function icsText(t: any): string { return String(t==null?'':t).replace(/\r\n/g,'\n').replace(/\r/g,'\n').replace(/\n[ \t]/g,'') }

export function icsUn(s: any): string { return String(s==null?'':s).replace(/\\[nN]/g,'\n').replace(/\\,/g,',').replace(/\\;/g,';').replace(/\\\\/g,'\\') }

/* 20261205 (whole day) or 20261205T200000Z (UTC) or 20261205T200000 (device time) */
export function icsDate(v: any): { t: number, allDay: boolean } | null {
  v = String(v==null?'':v).trim();
  var m = /^(\d{4})(\d{2})(\d{2})$/.exec(v);
  if (m) return { t: new Date(+m[1], +m[2]-1, +m[3], 0,0,0,0).getTime(), allDay: true };
  m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(v);
  if (!m) return null;
  if (m[7]==='Z') return { t: Date.UTC(+m[1], +m[2]-1, +m[3], +m[4], +m[5], +m[6]), allDay: false };
  return { t: new Date(+m[1], +m[2]-1, +m[3], +m[4], +m[5], +m[6], 0).getTime(), allDay: false };
}

export function icsProp(b: string, name: string): string {
  var re = new RegExp('^'+name+'[;:]([^\\n]*)$','m'), m = re.exec(b);
  if (!m) return '';
  var line = m[0], i = line.indexOf(':');
  return i<0 ? '' : line.slice(i+1);
}

/* Simple repeats: DAILY/WEEKLY/MONTHLY/YEARLY with INTERVAL, COUNT, UNTIL, capped at 200 copies. */
export function icsRepeat(ev: any, out: any[]): void {
  var R: any = {}, i;
  String(ev.rr||'').split(';').forEach(function(p){ var a=p.split('='); if(a[0]) R[a[0].toUpperCase()]=a[1]||'' });
  var freq = String(R.FREQ||'').toUpperCase();
  if (freq!=='DAILY'&&freq!=='WEEKLY'&&freq!=='MONTHLY'&&freq!=='YEARLY') return;
  var step = Math.max(1, +R.INTERVAL||1), count = Math.min(200, +R.COUNT||60), until = 0, u = icsDate(R.UNTIL);
  if (u) until = u.t;
  var dur = (+ev.e||ev.s)-(+ev.s||0), d = new Date(ev.s), lim = ev.s+400*86400000, k = 1;
  while (k<count) {
    if (freq==='DAILY') d = new Date(d.getFullYear(), d.getMonth(), d.getDate()+step, d.getHours(), d.getMinutes(), 0, 0);
    else if (freq==='WEEKLY') d = new Date(d.getFullYear(), d.getMonth(), d.getDate()+7*step, d.getHours(), d.getMinutes(), 0, 0);
    else if (freq==='MONTHLY') d = new Date(d.getFullYear(), d.getMonth()+step, d.getDate(), d.getHours(), d.getMinutes(), 0, 0);
    else d = new Date(d.getFullYear()+step, d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), 0, 0);
    var ms = d.getTime();
    if (ms>lim || (until&&ms>until)) break;
    out.push({ uid:ev.uid, sum:ev.sum, s:ms, e:ms+dur, allDay:ev.allDay, loc:ev.loc, desc:ev.desc, cat:ev.cat, rr:'' });
    k++;
  }
}

export function icsParse(text: any): any[] {
  var t = icsText(text), out: any[] = [], i = 0;
  while (i<t.length) {
    var a = t.indexOf('BEGIN:VEVENT', i);
    if (a<0) break;
    var b = t.indexOf('END:VEVENT', a);
    if (b<0) break;
    var blk = t.slice(a, b);
    var ds = icsDate(icsProp(blk, 'DTSTART')), de = icsDate(icsProp(blk, 'DTEND'));
    if (ds) {
      var ev = { uid: icsUn(icsProp(blk,'UID')).trim(), sum: icsUn(icsProp(blk,'SUMMARY')).replace(/\s+/g,' ').trim()||'موعد',
                 s: ds.t, e: de?de.t:ds.t, allDay: ds.allDay, loc: icsUn(icsProp(blk,'LOCATION')).trim(),
                 desc: icsUn(icsProp(blk,'DESCRIPTION')).trim(), cat: icsUn(icsProp(blk,'CATEGORIES')).trim(),
                 rr: icsProp(blk,'RRULE').trim() };
      out.push(ev);
      if (ev.rr) icsRepeat(ev, out);
    }
    i = b+9;
  }
  return out;
}
