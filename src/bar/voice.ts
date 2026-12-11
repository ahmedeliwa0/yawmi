/* Speaking instead of typing. Inside the app it uses the native recogniser; in a browser
   it falls back to the Web Speech API, and when neither exists it says so instead of
   pretending to listen. */

export interface VoiceDeps {
  gid(id: string): any;
  toast(msg: string): void;
  cmdSend(txt: string): void;
  /** the native bridge, when the page runs inside the app */
  native(): { start(): Promise<string> } | null;
  /** the browser's recogniser constructor, when it exists */
  speechCtor(): any;
}

export function cmdWebSpeech(D: VoiceDeps): any {
  try { const R = D.speechCtor(); return R ? new R() : null; } catch (e) { return null }
}

export function cmdVoiceReady(D: VoiceDeps): boolean {
  return !!D.native() || !!cmdWebSpeech(D);
}

export function cmdVoice(D: VoiceDeps): void {
  const btn = D.gid('cmdMic');
  const reset = () => { if (btn) btn.textContent = '🎤' };
  if (!cmdVoiceReady(D)) { D.toast('الصوت مش متاح هنا. اكتب الأمر دلوقتي.'); return }
  const native = D.native();
  if (!native) {
    const r = cmdWebSpeech(D);
    if (!r) { D.toast('الصوت مش متاح هنا. اكتب الأمر دلوقتي.'); return }
    if (btn) btn.textContent = '…';
    r.lang = 'ar-EG';
    r.maxAlternatives = 3;
    r.interimResults = false;
    r.onresult = (ev: any) => {
      reset();
      let t = (ev.results && ev.results[0] && ev.results[0][0]) ? ev.results[0][0].transcript : '';
      t = String(t || '').trim();
      if (!t) { D.toast('مسمعتش حاجة، جرّب تاني.'); return }
      const inp0 = D.gid('cmdIn'); if (inp0) inp0.value = t;
      D.cmdSend(t);
    };
    r.onerror = () => { reset(); D.toast('مفيش تعرّف صوت شغال دلوقتي. اكتبها وأنا أنفذ.') };
    r.onend = () => { reset() };
    try { r.start(); return } catch (e) { reset() }
    D.toast('الصوت مش متاح دلوقتي.');
    return;
  }
  if (btn) btn.textContent = '…';
  try {
    native.start().then((txt: string) => {
      reset();
      txt = String(txt || '').trim();
      if (!txt) { D.toast('مسمعتش حاجة، جرّب تاني.'); return }
      const i = D.gid('cmdIn');
      if (i) i.value = txt;
      D.cmdSend(txt);
    }).catch(() => {
      reset();
      const i = D.gid('cmdIn'); if (i) i.focus();
      D.toast('مفيش تعرّف صوت شغال على الجهاز ده. اكتبها وأنا أنفذ.');
    });
  } catch (e) { reset(); D.toast('الصوت مش متاح دلوقتي.') }
}
