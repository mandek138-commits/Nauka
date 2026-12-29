'use strict';
/* Plan: terminy egzaminów + czas dzienny + realna liczba tematów */
const planCfg=()=>Object.assign({week:[120,120,120,120,120,150,150]},KV.plan||{});   // pn..nd, minuty
const capOf=day=>{const c=planCfg(),x=(c.days||{})[day];return x!==undefined?x:c.week[(toDate(day).getDay()+6)%7]};
const topicMin=t=>t.min||(t.sub==='spl-t'?15:t.sub==='spl-p'?25:30);
const weight=t=>(/^p-(strategia|wzory)$/.test(t.id)?200:0)+(t.star?50:0)+(t.z||[]).length+(t.prak||[]).length*2;
function planItems(sub){
  const T=bySub[sub].filter(t=>ts(t.id).status<2).map(t=>({kind:'topic',ref:t.id,title:t.t,min:topicMin(t),w:weight(t)}));
  const near=daysTo(exam(sub).date)<=21;if(near)T.sort((a,b)=>b.w-a.w);
  const doneT=new Set(N.all('SELECT DISTINCT name FROM test').map(r=>r.name));
  const sh=[];
  if(sub==='spl-p')D.prak.filter(p=>p.off&&!doneT.has(p.id)).forEach(p=>sh.push({kind:'prak',ref:p.id,title:`Arkusz: ${p.ses} (${p.title})`,min:120}));
  D.sheets.filter(s=>s.sub===sub&&!doneT.has(s.id)).slice(0,sub==='spl-t'?3:6).forEach(s=>sh.push({kind:'sheet',ref:s.id,title:`Arkusz: ${s.t}`,min:s.mins}));
  // arkusze przeplatane: przy bliskim egzaminie co kilka tematów, przy dalekim po przerobieniu 60% tematów
  const out=[];let k=0;
  if(near){const step=Math.max(2,Math.floor(T.length/(sh.length||1)));T.forEach((t,i)=>{out.push(t);if((i+1)%step===0&&k<sh.length)out.push(sh[k++])})}
  else{const a=Math.floor(T.length*.6),step=Math.max(2,Math.floor((T.length-a)/(sh.length||1)));T.forEach((t,i)=>{out.push(t);if(i>=a&&(i-a+1)%step===0&&k<sh.length)out.push(sh[k++])})}
  while(k<sh.length)out.push(sh[k++]);
  return out}
function buildPlan(){
  const today=dayStr();
  const S=D.subjects.map(s=>s.id).filter(s=>exam(s).on&&daysTo(exam(s).date)>0).map(s=>{const it=planItems(s);return{s,date:exam(s).date,it,left:it.reduce((a,x)=>a+x.min,0),credit:0}});
  const doneToday=N.all('SELECT * FROM plan WHERE day=? AND done=1',today),usedToday=doneToday.reduce((a,r)=>a+r.min,0);
  const rows=[];let day=today,ord=0;const last=S.reduce((a,x)=>x.date>a?x.date:a,today);
  // SPL.04 ma pierwszeństwo, dopóki jego egzamin jest za mniej niż 21 dni
  while(day<last){
    let cap=capOf(day)-(day===today?usedToday:0);const total=cap;
    let A=S.filter(x=>x.it.length&&x.date>day);
    const urgent=A.filter(x=>SUB[x.s].cat==='spl'&&daysTo(x.date)<=21);
    if(urgent.length)A=urgent;
    if(A.length&&cap>0){
      const need=A.map(x=>x.left/Math.max(1,Math.round((toDate(x.date)-toDate(day))/864e5)));const sum=need.reduce((a,b)=>a+b,0)||1;
      A.forEach((x,i)=>x.credit+=need[i]/sum*total);
      let g=0;while(cap>0&&g++<40){
        const c=A.filter(x=>x.it.length).sort((a,b)=>b.credit-a.credit);if(!c.length)break;
        let x=null,k=-1;
        if(cap===total&&c[0].it[0].kind!=='topic'){x=c[0];k=0}           // cały arkusz zaczyna dzień, nawet gdy jest dłuższy niż limit
        else for(const y of c){const j=y.it.slice(0,8).findIndex(i=>i.min<=cap+10);if(j>=0){x=y;k=j;break}}
        if(!x){if(cap===total){x=c[0];k=0}else break}
        const it=x.it.splice(k,1)[0];x.left-=it.min;x.credit-=it.min;cap-=it.min;
        rows.push([day,x.s,it.kind,it.ref,it.title,it.min,ord++])}}
    day=addDays(day,1)}
  const over=S.filter(x=>x.it.length).map(x=>({s:x.s,n:x.it.length,min:x.left}));
  N.tx([['DELETE FROM plan WHERE done=0',[]],...rows.map(r=>['INSERT INTO plan(day,sub,kind,ref,title,min,ord) VALUES(?,?,?,?,?,?,?)',r])]);
  kv('planOver',over);kv('planAt',Date.now());return{rows:rows.length,over}}
const planDay=d=>N.all('SELECT * FROM plan WHERE day=? ORDER BY done,ord,id',d);
const planLate=()=>N.all('SELECT * FROM plan WHERE day<? AND done=0 ORDER BY day,ord',dayStr());
function planSync(topic){const d=ts(topic).status>=2?1:0;N.run("UPDATE plan SET done=? WHERE kind='topic' AND ref=?",d,topic)}
window.planSync=planSync;
const planDone=(kind,ref)=>N.run('UPDATE plan SET done=1 WHERE kind=? AND ref=?',kind,ref);
const planHref=r=>r.kind==='topic'?'#/t/'+r.ref:r.kind==='prak'?'#/prak/'+r.ref:'#/arkusz/'+r.ref;
if(!KV.planAt){ // ostatnie dni przed SPL.04: domyślnie 4 godziny dziennie, do zmiany w Planerze
  const days={};let d=dayStr();while(d<'2027-01-08'){days[d]=240;d=addDays(d,1)}
  if(Object.keys(days).length)kv('plan',{...planCfg(),days});buildPlan()}
