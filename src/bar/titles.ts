/* What counts as a title in the bar: a short name rather than a sentence, never a command
   verb, and never the sentence he just said. */

const CMD_VERB_SET: Record<string, number> = {};
(function () {
  var w = 'ضيف اضف اضيف زود حط حطلي سجل سجللي اعمل خلي فكرني ذكرني نبهني امسح امسحي شيل شيلها احذف الغي الغى الغيه كنسل خلصت خلص علم غير عدل اجل مد قدم افتح افتحلي وريني وديني خدني صرفت دفعت اشتريت روح خش'.split(' ');
  for (var i = 0; i < w.length; i++) CMD_VERB_SET[w[i]] = 1;
})();

export interface TitleDeps {
  cmdNorm(s: any): string;
  cmdFind(kind: string, q: string, dayHint: string): any[];
  cmdStripRaw(s: any): string;
  CMDSENT: string;
}

export function titles(P: TitleDeps) {
function cmdFindLoose(kind, ti, k?) {
  var hit = P.cmdFind(kind, ti, k), s2, toks, i, out = [];
  if (hit.length) return hit;
  s2 = P.cmdStripRaw(ti);
  if (s2 && s2 !== ti) { hit = P.cmdFind(kind, s2, k); if (hit.length) return hit }
  toks = String(s2 || ti || '').split(' ').filter(Boolean);
  for (i = 0; i < toks.length; i++) out = out.concat(P.cmdFind(kind, toks[i], k));
  return out;
}
function cmdTitleFix(t){
  var s = String(t || '').replace(/\s+/g, ' ').trim(), i;
  if (s.split(' ').length > 8) return '';
  if (s && P.CMDSENT && P.cmdNorm(s) === P.cmdNorm(P.CMDSENT)) return '';
  for (i = 0; i < 3; i++) s = s.replace(/^(انه|إنه|ان|أن|إن|في|على|علي|بقى|كمان)\s+/, '');
  if (/^(ان|أن|إن|في|ده|دي|هو|هي|حاجه|حاجة|على|علي)$/.test(s)) return '';
  return s;
}
function cmdTitleOk(t, sent) {
  var tt = P.cmdNorm(String(t || '')).split(' ').filter(Boolean);
  var ss = P.cmdNorm(String(sent || '')).split(' ').filter(Boolean), i, w, tstr;
  if (!tt.length || tt.length > 4) return false;
  for (i = 0; i < tt.length; i++) {
    w = tt[i].replace(/^و/, '').replace(/^ال/, '');
    if (CMD_VERB_SET[w]) return false;
  }
  if (!ss.length) return true;
  tstr = tt.join(' ');
  if (tstr === ss.join(' ')) return false;
  /* العنوان لو هو قطعة من كلامه وبيغطي معظمه، يبقى ده كلامه مش عنوان */
  if (ss.join(' ').indexOf(tstr) >= 0 && tt.length >= Math.ceil(ss.length * 0.7)) return false;
  return true;
}
  return { cmdFindLoose, cmdTitleFix, cmdTitleOk, CMD_VERB_SET };
}
