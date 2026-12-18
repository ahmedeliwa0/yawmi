/* The habits lock: the habits tab can be closed with a password.

   What is kept is only a PBKDF2-SHA256 hash of the password with a random salt
   (200k rounds), in localStorage under 'yawmi.hlock'. Nothing else is stored, and the
   password itself is never written anywhere. It guards the screen, not the data: the
   habits stay where they always were (this device's store and the copy synced to the
   account), so anyone who can read the device's storage can still read them.

   The same record is copied into the account (data/users/{uid}/hlock, see
   src/data/hlock.ts): every device signed in with the account asks for the same
   password, and a change on one device reaches the others. This device's copy is
   written first and is what the lock uses, so the lock still works with no network.

   Forgetting the password has one way out: Settings ← مسح بيانات الجهاز, which clears
   the lock on the device and, with it, the account's copy; the rest of the synced data
   comes back on the next sign-in. */

const HL_KEY = 'yawmi.hlock';
const HL_ITER = 200000;
const HL_MIN = 4;
const HL_TRIES = 5;
const HL_COOL_MS = 30000;

interface HLRec { v: number; s: string; h: string; it: number; u: number }

export interface HabLockApi {
  has(): boolean;
  locked(): boolean;
  gate(esc: (s: any) => string): string;
  gateBody(esc: (s: any) => string): string;
  strip(esc: (s: any) => string): string;
  mode(): string;
  setMode(m: string): void;
  note(): string;
  setNote(m: string): void;
  set(pw: string): Promise<boolean>;
  check(pw: string): Promise<boolean>;
  lockNow(): void;
  forget(): void;
  onReturn(fn: () => void): void;
  /* the record itself, for the copy that lives in the account */
  rec(): HLRec | null;
  adopt(r: HLRec | null): void;
  onChange(fn: () => void): void;
}

function hlB64(u: Uint8Array): string {
  var s = '', i;
  for (i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
}
function hlUnb64(s: string): Uint8Array {
  var r = atob(s), u = new Uint8Array(r.length), i;
  for (i = 0; i < r.length; i++) u[i] = r.charCodeAt(i);
  return u;
}

export function habitsLock(): HabLockApi {
  var open = false, md = '', msg = '', tries = 0, cool = 0, back: any = null;
  var change: any[] = [];

  function notify() { change.forEach(function (f) { try { f() } catch (e) {} }) }

  function rec(): HLRec | null {
    try {
      var r = JSON.parse(localStorage.getItem(HL_KEY) || 'null');
      if (r && r.v === 1 && typeof r.s === 'string' && typeof r.h === 'string' && typeof r.it === 'number') {
        r.u = (typeof r.u === 'number' && isFinite(r.u)) ? r.u : 0;
        return r as HLRec;
      }
    } catch (e) {}
    return null;
  }

  /* the account's copy replacing this device's; it is written as it came, and the
     screen is left as it is (the next visit asks for the password) */
  function adopt(r: HLRec | null) {
    try {
      if (r) localStorage.setItem(HL_KEY, JSON.stringify({ v: 1, s: r.s, h: r.h, it: r.it, u: (typeof r.u === 'number') ? r.u : 0 }));
      else localStorage.removeItem(HL_KEY);
    } catch (e) {}
    if (!r) { open = true; msg = ''; md = ''; tries = 0; cool = 0 }
  }
  function has() { return !!rec() }
  function can() { return !!(window.crypto && window.crypto.subtle) }

  function hash(pw: string, salt: Uint8Array, it: number): Promise<string> {
    var sub = window.crypto.subtle;
    return sub.importKey('raw', new TextEncoder().encode(pw) as any, 'PBKDF2', false, ['deriveBits'])
      .then(function (km) {
        return sub.deriveBits({ name: 'PBKDF2', salt: salt as any, iterations: it, hash: 'SHA-256' }, km, 256);
      })
      .then(function (bits) { return hlB64(new Uint8Array(bits)) });
  }

  function set(pw: string): Promise<boolean> {
    if (!can()) return Promise.resolve(false);
    var salt = window.crypto.getRandomValues(new Uint8Array(16));
    return hash(pw, salt, HL_ITER).then(function (h) {
      try { localStorage.setItem(HL_KEY, JSON.stringify({ v: 1, s: hlB64(salt), h: h, it: HL_ITER, u: Date.now() })) } catch (e) { return false }
      open = true; msg = ''; tries = 0; cool = 0; md = '';
      notify();
      return true;
    });
  }

  function check(pw: string): Promise<boolean> {
    var r = rec();
    if (!r) { open = true; return Promise.resolve(true) }
    if (!can()) { msg = 'المتصفح ده مش بيدعم القفل'; return Promise.resolve(false) }
    if (Date.now() < cool) { msg = 'استنى شوية قبل ما تجرب تاني'; return Promise.resolve(false) }
    return hash(pw, hlUnb64(r.s), r.it).then(function (h) {
      if (h === r.h) { open = true; tries = 0; cool = 0; msg = ''; return true }
      tries++;
      if (tries >= HL_TRIES) { tries = 0; cool = Date.now() + HL_COOL_MS; msg = 'باسورد غلط كتير. استنى ٣٠ ثانية.' }
      else msg = 'الباسورد غلط.';
      return false;
    }).catch(function () { msg = 'مقدرتش أتحقق، جرب تاني'; return false });
  }

  function lockNow() { open = false; msg = ''; md = '' }
  function forget() {
    try { localStorage.removeItem(HL_KEY) } catch (e) {}
    open = false; msg = ''; md = ''; tries = 0; cool = 0;
    notify();
  }

  /* called from the page once, with a way to redraw: coming back to the app after a
     while closes the habits tab again */
  /* the moment the app leaves the screen (another app, the phone locked, the tab hidden)
     the habits tab closes; coming back asks for the password again */
  function onReturn(fn: () => void) {
    back = fn;
    function gone() { if (open) lockNow() }
    function came() { if (back) try { back() } catch (e) {} }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) gone(); else came();
    });
    /* the WebView in the APK also drops focus when the app is put away */
    window.addEventListener('blur', gone);
    window.addEventListener('pagehide', gone);
  }

  function head() { return '<div class="pgh"><b style="color:var(--camp)">العادات</b></div>' }
  function noteHtml(esc: (s: any) => string) {
    return msg ? '<div class="muted" style="font-size:13px;margin-top:10px;color:var(--danger)">' + esc(msg) + '</div>' : '';
  }
  function unlockForm(esc: (s: any) => string) {
    return '<div class="card"><h2>العادات مقفولة 🔒</h2>' +
      '<div class="muted" style="font-size:13px;margin-top:6px">اكتب الباسورد عشان تفتح التاب.</div>' +
      '<label class="field-label" for="hlPw" style="margin-top:14px;display:block">الباسورد</label>' +
      '<input type="password" id="hlPw" autocomplete="current-password" data-enter="hlunlock" aria-label="الباسورد">' +
      noteHtml(esc) +
      '<div class="row" style="margin-top:14px"><button class="btn primary" data-act="hlunlock">افتح</button></div></div>';
  }
  function setupForm(esc: (s: any) => string) {
    return '<div class="card"><h2>قفل العادات بباسورد</h2>' +
      '<div class="muted" style="font-size:13px;margin-top:6px">هيتطلب كل ما تفتح تاب العادات. الباسورد بيتزامن مع حسابك، فأي جهاز تدخل بيه بيطلب نفس الباسورد. ' + HL_MIN + ' حروف أو أرقام على الأقل.</div>' +
      '<label class="field-label" for="hlPw" style="margin-top:14px;display:block">الباسورد</label>' +
      '<input type="password" id="hlPw" autocomplete="new-password" aria-label="الباسورد">' +
      '<label class="field-label" for="hlPw2" style="margin-top:12px;display:block">تأكيد الباسورد</label>' +
      '<input type="password" id="hlPw2" autocomplete="new-password" data-enter="hlset" aria-label="تأكيد الباسورد">' +
      noteHtml(esc) +
      '<div class="row" style="margin-top:14px"><button class="btn primary" data-act="hlset">احفظ الباسورد</button><button class="btn" data-act="hlcancel">إلغاء</button></div>' +
      '<p class="muted" style="font-size:12px;margin:12px 0 0">القفل بيتزامن مع حسابك، ومفيش استرجاع للباسورد. لو نسيته: الإعدادات ← مسح بيانات الجهاز (بيمسح القفل من حسابك كمان).</p></div>';
  }
  function changeForm(esc: (s: any) => string) {
    return '<div class="card"><h2>تغيير باسورد العادات</h2>' +
      '<label class="field-label" for="hlPw" style="margin-top:14px;display:block">الباسورد الحالي</label>' +
      '<input type="password" id="hlPw" autocomplete="current-password" aria-label="الباسورد الحالي">' +
      '<label class="field-label" for="hlPw2" style="margin-top:12px;display:block">الباسورد الجديد</label>' +
      '<input type="password" id="hlPw2" autocomplete="new-password" aria-label="الباسورد الجديد">' +
      '<label class="field-label" for="hlPw3" style="margin-top:12px;display:block">تأكيد الجديد</label>' +
      '<input type="password" id="hlPw3" autocomplete="new-password" data-enter="hlsetnew" aria-label="تأكيد الباسورد الجديد">' +
      noteHtml(esc) +
      '<div class="row" style="margin-top:14px"><button class="btn primary" data-act="hlsetnew">احفظ</button><button class="btn" data-act="hlcancel">إلغاء</button></div></div>';
  }

  /* the whole tab when it is closed, or nothing when it should open normally.
     gate() is for the tab on its own (it brings its own title); gateBody() is for the
     same habits inside the day, under the day's own tabs. */
  function gateBody(esc: (s: any) => string) {
    if (has() && !open) return md === 'change' ? changeForm(esc) : unlockForm(esc);
    if (md === 'setup') return setupForm(esc);
    if (md === 'change') return changeForm(esc);
    return '';
  }
  function gate(esc: (s: any) => string) {
    var b = gateBody(esc);
    return b ? head() + b : '';
  }
  /* the small line on top of the habits page: the way in to the lock, and the way out */
  function strip(esc: (s: any) => string) {
    if (!has()) return '<div class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:10px"><b>🔒 قفل العادات</b><button class="btn sm" data-act="hlstart">حط باسورد</button></div><div class="muted" style="font-size:12.5px;margin-top:6px">يقفل تاب العادات بباسورد، وبيتزامن مع حسابك.</div></div>';
    return '<div class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:10px"><b>🔒 العادات مقفولة بباسورد</b><span style="display:flex;gap:8px"><button class="btn sm" data-act="hlchange">غيّر</button><button class="btn sm" data-act="hllock">اقفل دلوقتي</button></span></div><div class="muted" style="font-size:12.5px;margin-top:6px">نفس الباسورد على كل جهاز داخل بحسابك.</div></div>';
  }

  return {
    has: has,
    locked: function () { return has() && !open },
    gate: gate,
    gateBody: gateBody,
    strip: strip,
    mode: function () { return md },
    setMode: function (m) { md = m },
    note: function () { return msg },
    setNote: function (m) { msg = m },
    set: set,
    check: check,
    lockNow: lockNow,
    forget: forget,
    onReturn: onReturn,
    rec: rec,
    adopt: adopt,
    onChange: function (fn: () => void) { change.push(fn) }
  };
}

export const HABLOCK = habitsLock();
