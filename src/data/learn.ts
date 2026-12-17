/* Normalising what he typed, and the sentences the bar learned from his corrections.
   Nothing new is stored any more (CMDLEARN_ON is false); the old store is still readable
   for compatibility; clearing the conversation does not touch it. */

export interface LearnDeps {
  /** the saved sentences, keyed by their normalised form */
  get learn(): Record<string, any>;
  set learn(v: Record<string, any>);
  /** where the page keeps the "is learning on" switch */
  get on(): boolean;
}

/** One form for comparison: no diacritics, Arabic digits as numbers, the letter variants
    folded together, punctuation gone. */
export function cmdNorm(s: any): string {
  s = String(s == null ? '' : s);
  s = s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');
  s = s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
  s = s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
  s = s.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه');
  s = s.replace(/(^|\s)لل/g, '$1ال');
  s = s.replace(/[،,؛;!؟?"«»]/g, ' ').replace(/\s+/g, ' ').trim();
  return s;
}

export function cmdLearnGet(D: LearnDeps, s: any): any {
  const k = cmdNorm(s);
  return k ? (D.learn[k] || null) : null;
}

/** The saved sentences, newest first, as the gear panel lists them. */
export function cmdLearnList(D: LearnDeps): any[] {
  return Object.keys(D.learn).map((k) => ({ k, raw: D.learn[k].raw || k, t: D.learn[k].t || 0 }))
    .sort((a, b) => b.t - a.t);
}

/** Forget one sentence, by its normalised key. */
export function cmdForget(D: LearnDeps, k: string): void {
  delete D.learn[k];
}

/** Forget all of them. */
export function cmdForgetAll(D: LearnDeps): void {
  D.learn = {};
}
