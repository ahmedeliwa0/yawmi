/* The habits lock buttons: setting the password, unlocking, closing it again, changing it. */
export interface HabLockActionDeps {
  gid: any;
  lock: any;
  render: any;
  toast: any;
  val: any;
}

export function habLockActions(D: HabLockActionDeps) {
  /* the box keeps what was typed after a redraw, so a wrong password is wiped on purpose */
  function wipe(id: string) {
    var el = D.gid(id);
    if (el) { el.value = ''; try { el.focus() } catch (e) {} }
  }
  return {
    hlstart: function () { D.lock.setMode('setup'); D.lock.setNote(''); D.render() },
    hlcancel: function () { D.lock.setMode(''); D.lock.setNote(''); D.render() },
    hllock: function () { D.lock.lockNow(); D.render() },
    hlchange: function () { D.lock.setMode('change'); D.lock.setNote(''); D.render() },
    hlunlock: function () {
      var pw = D.val('hlPw');
      if (!pw) { D.lock.setNote('اكتب الباسورد'); D.render(); wipe('hlPw'); return }
      D.lock.check(pw).then(function (ok) {
        D.render(); wipe('hlPw');
        if (ok) D.toast('اتفتح');
      }).catch(function () { D.lock.setNote('حصلت مشكلة، جرب تاني'); D.render() });
    },
    hlset: function () {
      var a = D.val('hlPw'), b = D.val('hlPw2');
      if (a.length < 4) { D.lock.setNote('الباسورد لازم ٤ حروف على الأقل'); D.render(); return }
      if (a !== b) { D.lock.setNote('التأكيد مش زي الباسورد'); D.render(); wipe('hlPw2'); return }
      D.lock.set(a).then(function (saved) {
        if (!saved) { D.lock.setNote('مش قادر أحفظ الباسورد هنا'); D.render(); return }
        D.toast('العادات اتقفلت بباسورد'); D.render();
      });
    },
    hlsetnew: function () {
      var cur = D.val('hlPw'), a = D.val('hlPw2'), b = D.val('hlPw3');
      if (a.length < 4) { D.lock.setNote('الباسورد الجديد لازم ٤ حروف على الأقل'); D.render(); return }
      if (a !== b) { D.lock.setNote('تأكيد الباسورد الجديد مش زي بعضه'); D.render(); wipe('hlPw3'); return }
      D.lock.check(cur).then(function (ok) {
        if (!ok) { D.render(); wipe('hlPw'); return }
        D.lock.set(a).then(function (saved) {
          if (saved) D.toast('الباسورد اتغيّر');
          else D.lock.setNote('مش قادر أحفظ الباسورد هنا');
          D.render();
        });
      });
    }
  };
}
