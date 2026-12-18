/* The habits lock, shared by the account instead of living on one device only.

   The record is the one the lock screen already writes: a PBKDF2-SHA256 hash of the
   password with its salt and round count, never the password itself. It is copied into
   the account's own document (data/users/{uid}/hlock) so every device that signs in
   asks for the same password, and it is still written to this device first: with no
   network the lock works from the device's copy, and the copy is pushed when the
   connection comes back.

   Which copy counts: the newer one, by the `u` stamp each device writes. The cloud
   copy wins a tie, so two devices always settle on one password. A record written
   before this change has no stamp; it counts as the oldest and is uploaded the first
   time the device connects, so a password he already had is not lost. */

export interface HLRec { v: number; s: string; h: string; it: number; u?: number }

function hlOk(r: any): any {
  if (r && r.v === 1 && typeof r.s === 'string' && typeof r.h === 'string' && typeof r.it === 'number') return r;
  return null;
}
function hlU(r: any): number { return (r && typeof r.u === 'number' && isFinite(r.u)) ? r.u : 0 }

/** Which copy of the lock counts: the newer one; the cloud copy wins a tie. */
export function hlWinner(local: any, remote: any): string {
  var L = hlOk(local), R = hlOk(remote);
  if (!L && !R) return 'none';
  if (!L) return 'remote';
  if (!R) return 'local';
  if (hlU(R) > hlU(L)) return 'remote';
  if (hlU(L) > hlU(R)) return 'local';
  return (L.h === R.h && L.s === R.s && L.it === R.it) ? 'none' : 'remote';
}

export interface HLSDeps {
  localStorage: any;
  /** this device's copy, as the lock screen keeps it */
  rec: () => any;
  /** replaces this device's copy (null = no lock); it does not redraw on its own */
  adopt: (r: any) => void;
  /** the page redraws when the account's copy changes under it */
  render: () => void;
}

export interface HLSyncApi {
  init(col: any): void;
  push(): Promise<boolean>;
  ready(): boolean;
}

/* the document inside the account's own collection: data/users/{uid}/hlock */
export const HL_DOC = 'hlock';
/* a push that could not go out is remembered here, so it goes out later */
export const HL_PEND = 'yawmi.hlock.push';

export function hlockSync(D: HLSDeps): HLSyncApi {
  var doc: any = null, timer: any = null, tries = 0, busy = false, again = false;

  function pend(v: string) {
    try { if (v) D.localStorage.setItem(HL_PEND, v); else D.localStorage.removeItem(HL_PEND) } catch (e) {}
  }
  function pending(): string {
    try { return D.localStorage.getItem(HL_PEND) || '' } catch (e) { return '' }
  }
  function body(r: any) { return { v: 1, s: r.s, h: r.h, it: r.it, u: hlU(r) } }

  function later() {
    clearTimeout(timer);
    if (tries > 6) return;   /* after this the next change, the next snapshot or coming
                                back online is what tries again */
    var ms = Math.min(120000, 4000 * Math.pow(2, Math.min(tries, 5)));
    timer = setTimeout(function () { push() }, ms);
  }

  /* Sends this device's copy up. With no connection the attempt fails, the intent is
     remembered, and the next snapshot or the next time the phone is online sends it. */
  function push(): Promise<boolean> {
    var r = D.rec();
    if (!doc) { pend(r ? 'set' : 'del'); return Promise.resolve(false) }
    /* a change made while one is in flight is not dropped: it goes right after it */
    if (busy) { again = true; return Promise.resolve(false) }
    /* a record written before the account copy existed gets its stamp here, so the
       upload is what the other devices will compare against */
    if (r && !hlU(r)) { r = { v: 1, s: r.s, h: r.h, it: r.it, u: Date.now() }; D.adopt(r) }
    /* the flag is cleared before the write: a snapshot of our own write must not look
       like a push still waiting to go out */
    pend('');
    var p = r ? doc.set(body(r)) : doc.delete();
    busy = true;
    return Promise.resolve(p).then(function () {
      busy = false; tries = 0; pend('');
      if (again) { again = false; push() }
      return true;
    }, function () {
      busy = false; tries++; pend(r ? 'set' : 'del'); later();
      if (again) { again = false; push() }
      return false;
    });
  }

  /* One snapshot decides what to do: take the account's copy when it is newer, send
     this device's when it is, and retry a push that was waiting for a connection. */
  function merge(snap: any) {
    var remote = (snap && snap.exists) ? snap.data() : null;
    var win = hlWinner(D.rec(), remote);
    if (win === 'remote') { D.adopt(remote); D.render(); return }
    if (win === 'local') { push(); return }
    if (pending()) push();
  }

  function init(col: any) {
    if (!col) return;
    if (!doc) doc = col.doc(HL_DOC);
    try {
      doc.onSnapshot(merge, function () { /* offline: the device's own copy is the lock */ });
    } catch (e) {}
  }

  return { init: init, push: push, ready: function () { return !!doc } };
}
