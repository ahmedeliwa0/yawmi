/* Study subjects and their files: the shape kept in goals, and the counts, order and wording
   used around them. */

export interface StudyDeps {
  goals: any;
  parse(k: string): Date;
  todayKey(): string;
}

export function study(P: StudyDeps) {
function studyData(){
  if(!P.goals.study||typeof P.goals.study!=='object') P.goals.study={};
  var s=P.goals.study;
  if(!Array.isArray(s.subs)) s.subs=[];
  if(!Array.isArray(s.files)) s.files=[];
  s.subs=s.subs.filter(function(x){return x&&x.id}).map(function(x){return {id:String(x.id),name:String(x.name||'مادة'),exam:/^\d{4}-\d{2}-\d{2}$/.test(String(x.exam||''))?x.exam:'',note:String(x.note||'')}});
  s.files=s.files.filter(function(x){return x&&x.id&&x.sub}).map(function(x){return {id:String(x.id),sub:String(x.sub),name:String(x.name||'ملف'),size:+x.size||0,added:+x.added||0}});
  return s;
}
function stSub(id){return studyData().subs.filter(function(x){return x.id===String(id)})[0]||null}
function stFileRec(id){return studyData().files.filter(function(x){return x.id===String(id)})[0]||null}
function stFilesOf(sub){return studyData().files.filter(function(x){return x.sub===String(sub)}).sort(function(a,b){return b.added-a.added})}
function stLeft(k){ if(!k) return null; return Math.round((P.parse(k)-P.parse(P.todayKey()))/864e5) }
function stDays(n){
  if(n===1) return 'يوم واحد';
  if(n===2) return 'يومين';
  if(n>=3&&n<=10) return n+' أيام';
  return n+' يوم';
}
function stLeftTxt(n){
  if(n===null) return 'من غير يوم';
  if(n===0) return 'النهارده';
  if(n===1) return 'بكرة';
  if(n===2) return 'بعد بكرة';
  if(n>0) return 'باقي '+stDays(n);
  if(n===-1) return 'كان امبارح';
  return 'عدّى من '+stDays(Math.abs(n));
}
function stDisp(n){ return String(n||'').replace(/\.pdf$/i,'') }
function stSorted(){
  return studyData().subs.slice().sort(function(a,b){
    if(!a.exam&&!b.exam) return a.name<b.name?-1:1;
    if(!a.exam) return 1;
    if(!b.exam) return -1;
    return a.exam<b.exam?-1:a.exam>b.exam?1:0;
  });
}
function stNearest(){
  var tk=P.todayKey(), best=null;
  stSorted().forEach(function(s){ if(!s.exam||s.exam<tk) return; if(!best||s.exam<best.exam) best=s });
  return best;
}
function stSize(n){
  if(!n) return '';
  if(n<1048576) return Math.max(1,Math.round(n/1024))+' كيلو';
  return (Math.round(n/1048576*10)/10)+' ميجا';
}
  return { studyData, stSub, stFileRec, stFilesOf, stLeft, stDays, stLeftTxt, stDisp, stSorted, stNearest, stSize };
}
