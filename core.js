'use strict';
const D=window.DATA,$=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ST=['Do zrobienia','W trakcie nauki','Przerobiony','Opanowany'],STI=['circle','circle-dot','circle-check','star'];
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||''}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pl=(n,a,b,c)=>n===1?a:(n%10>=2&&n%10<=4&&!(n%100>=12&&n%100<=14)?b:c);
const dayStr=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const toDate=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=toDate(s);d.setDate(d.getDate()+n);return dayStr(d)};
const daysTo=s=>Math.round((toDate(s)-toDate(dayStr()))/864e5);
const fmtDay=(s,o={day:'numeric',month:'long'})=>toDate(s).toLocaleDateString('pl-PL',o);
const fmtMin=m=>{m=Math.round(m);return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`};
const fmtClock=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600);return (h?h+':':'')+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const pct=(a,b)=>b?Math.round(a/b*100):0;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* ---------- indeksy danych ---------- */
const SUB=Object.fromEntries(D.subjects.map(s=>[s.id,s])),TOP=Object.fromEntries(D.topics.map(t=>[t.id,t]));
const CAT={spl:{name:'SPL.04',full:'Egzamin zawodowy SPL.04'},matura:{name:'Matura 2027',full:'Matura 2027'}};
const bySub={};D.subjects.forEach(s=>bySub[s.id]=D.topics.filter(t=>t.sub===s.id));
const QZ={};D.topics.forEach(t=>t.qz.forEach((q,i)=>QZ[`q:${t.id}:${i}`]={...q,topic:t.id,sub:t.sub}));
const PRAK=Object.fromEntries(D.prak.map(p=>[p.id,p])),SHEET=Object.fromEntries(D.sheets.map(s=>[s.id,s]));
/* ---------- baza ---------- */
const KV={};N.all('SELECT * FROM kv').forEach(r=>KV[r.k]=JSON.parse(r.v));
const kv=(k,v)=>{if(v===undefined)return KV[k];KV[k]=v;N.run('INSERT INTO kv VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,JSON.stringify(v))};
const kvDel=k=>{delete KV[k];N.run('DELETE FROM kv WHERE k=?',k)};
const TS={};N.all('SELECT * FROM topic').forEach(r=>TS[r.id]=r);
const ts=id=>TS[id]||(TS[id]={id,status:0,last:null,secs:0,note:'',done_at:null});
const saveT=id=>{const t=ts(id);N.run('INSERT INTO topic(id,status,last,secs,note,done_at) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,last=excluded.last,secs=excluded.secs,note=excluded.note,done_at=excluded.done_at',id,t.status,t.last,t.secs,t.note,t.done_at)};
function setStatus(id,s){const t=ts(id);t.status=s;t.last=Date.now();t.done_at=s>=2?(t.done_at||Date.now()):null;saveT(id);if(window.planSync)planSync(id)}
const LAST={};N.all('SELECT * FROM attempt ORDER BY at,id').forEach(r=>LAST[r.item]=r);
function addAttempt(item,topic,sub,pts,max,ans,mode){
  const r={item,topic,sub,pts,max,ans:JSON.stringify(ans??null),mode,at:Date.now()};
  r.id=N.run('INSERT INTO attempt(item,topic,sub,pts,max,ans,mode,at) VALUES(?,?,?,?,?,?,?,?)',item,topic,sub,pts,max,r.ans,mode,r.at);LAST[item]=r;
  if(topic&&TOP[topic]&&ts(topic).status===0){const t=ts(topic);t.status=1;t.last=Date.now();saveT(topic)}
  return r}
const isOk=r=>r&&r.pts>=r.max;
const wrongItems=(f=()=>true)=>Object.values(LAST).filter(r=>!isOk(r)&&(D.tasks[r.item]||QZ[r.item])&&f(r));
/* ---------- egzaminy i postęp ---------- */
const exam=s=>{const e=SUB[s].exam,o=(KV.exams||{})[s]||{};return {...e,...o,on:o.on!==false}};
const prog=list=>{const c=[0,0,0,0];list.forEach(t=>c[ts(t.id).status]++);const n=list.length;return{n,c,done:c[2]+c[3],left:n-c[2]-c[3],pct:pct(c[2]+c[3],n)}};
const segBar=(p,cls='')=>`<div class="seg ${cls}" title="Opanowane: ${p.c[3]}, przerobione: ${p.c[2]}, w trakcie: ${p.c[1]}, do zrobienia: ${p.c[0]}"><i class="s3" style="width:${p.n?p.c[3]/p.n*100:0}%"></i><i class="s2" style="width:${p.n?p.c[2]/p.n*100:0}%"></i><i class="s1" style="width:${p.n?p.c[1]/p.n*100:0}%"></i></div>`;
const ring=(v,size=92,col='var(--acc)')=>{const r=size/2-6,c=2*Math.PI*r;return`<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" stroke="var(--line)" stroke-width="7" fill="none"/><circle class="arc" cx="${size/2}" cy="${size/2}" r="${r}" stroke="${col}" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-v/100)}" style="--c:${c};${v?'':'opacity:0'}" transform="rotate(-90 ${size/2} ${size/2})"/></svg><b>${v}%</b></div>`};
/* ---------- tekst: Markdown + KaTeX ---------- */
const tex=(s,d)=>{try{return katex.renderToString(s,{displayMode:d,throwOnError:false,strict:false,output:'html'})}catch{return esc(s)}};
function inl(s){
  const k=[];const hold=h=>`\u0001${k.push(h)-1}\u0002`;
  s=s.replace(/`([^`]+)`/g,(_,a)=>hold(`<code>${esc(a)}</code>`)).replace(/\$\$(.+?)\$\$/g,(_,a)=>hold(tex(a,true))).replace(/\$([^$\n]+?)\$/g,(_,a)=>hold(tex(a,false)));
  s=esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\w)/g,'$1<i>$2</i>').replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g,'<a data-ext="$2">$1</a>');
  return s.replace(/\u0001(\d+)\u0002/g,(_,i)=>k[i])}
function md(src){
  const L=String(src||'').split('\n');let o='',i=0;
  while(i<L.length){const l=L[i];
    if(!l.trim()){i++;continue}
    let m;
    if(m=l.match(/^(#{2,4})\s+(.*)/)){o+=`<h4>${inl(m[2])}</h4>`;i++;continue}
    if(l.trim().startsWith('$$')&&!/^\s*\$\$.+\$\$\s*$/.test(l)){let b=[l.replace('$$','')];i++;while(i<L.length&&!L[i].includes('$$'))b.push(L[i++]);if(i<L.length)b.push(L[i++].replace('$$',''));o+=tex(b.join('\n'),true);continue}
    if(/^\s*\|/.test(l)){const r=[];while(i<L.length&&/^\s*\|/.test(L[i]))r.push(L[i++]);
      const c=x=>x.trim().replace(/^\||\|$/g,'').split('|').map(y=>y.trim());const h=r.length>1&&/^[\s|:-]+$/.test(r[1]);
      o+='<div class="tw"><table>'+(h?`<thead><tr>${c(r[0]).map(x=>`<th>${inl(x)}</th>`).join('')}</tr></thead>`:'')+'<tbody>'+r.slice(h?2:0).map(x=>`<tr>${c(x).map(y=>`<td>${inl(y)}</td>`).join('')}</tr>`).join('')+'</tbody></table></div>';continue}
    if(m=l.match(/^\s*([-•]|\d+[.)])\s+/)){const ol=/\d/.test(m[1]);const start=ol?parseInt(m[1]):1;const it=[];
      while(i<L.length){const q=L[i].match(/^(\s*)([-•]|\d+[.)])\s+(.*)/);
        if(q&&(/\d/.test(q[2])===ol||q[1].length>1)){if(q[1].length>1&&it.length)it[it.length-1].sub.push(q[3]);else it.push({t:q[3],sub:[]});i++}
        else if(L[i].trim()&&/^\s{2,}/.test(L[i])&&it.length){it[it.length-1].t+=' '+L[i].trim();i++}else break}
      const tg=ol?'ol':'ul';o+=`<${tg}${ol&&start>1?` start="${start}"`:''}>`+it.map(x=>`<li>${inl(x.t)}${x.sub.length?`<ul>${x.sub.map(y=>`<li>${inl(y)}</li>`).join('')}</ul>`:''}</li>`).join('')+`</${tg}>`;continue}
    if(/^>\s?/.test(l)){const b=[];while(i<L.length&&/^>\s?/.test(L[i]))b.push(L[i++].replace(/^>\s?/,''));o+=`<blockquote>${b.map(inl).join('<br>')}</blockquote>`;continue}
    const b=[];while(i<L.length&&L[i].trim()&&!/^(#{2,4}\s|\s*\||\s*[-•]\s|\s*\d+[.)]\s|>)/.test(L[i]))b.push(L[i++]);
    if(!b.length)b.push(L[i++]);
    o+=`<p>${b.map(inl).join('<br>')}</p>`}
  return o}
/* ---------- drobne UI ---------- */
let toastT;function toast(t){const e=$('#toast');e.textContent=t;e.className='on';clearTimeout(toastT);toastT=setTimeout(()=>e.className='',2600)}
function modal(html,cls=''){const m=$('#modal');m.innerHTML=`<div class="mbox ${cls}">${html}</div>`;m.className='on'}
function closeModal(){$('#modal').className='';$('#modal').innerHTML=''}
function ask(q,yes,fn){modal(`<h3>${esc(q)}</h3><div class="row end"><button class="btn" data-act="closeModal">Anuluj</button><button class="btn pri" id="mok">${esc(yes)}</button></div>`,'small');$('#mok').onclick=()=>{closeModal();fn()};$('#mok').focus()}
const go=h=>{if(location.hash===h)render();else location.hash=h};
/* ---------- czas nauki ---------- */
let CTX={sub:'',topic:''},lastInput=Date.now(),tickAt=Date.now();
['mousemove','keydown','wheel','mousedown'].forEach(e=>addEventListener(e,()=>lastInput=Date.now(),{passive:true}));
function tick(){const now=Date.now(),s=Math.min(30,Math.round((now-tickAt)/1000));tickAt=now;
  if(!CTX.sub||now-lastInput>240000||document.hidden||s<1)return;
  N.run('INSERT INTO act VALUES(?,?,?,?) ON CONFLICT(day,sub,topic) DO UPDATE SET secs=secs+excluded.secs',dayStr(),CTX.sub,CTX.topic||'',s);
  if(CTX.topic&&TOP[CTX.topic]){const t=ts(CTX.topic);t.secs+=s;t.last=now;if(t.status===0&&t.secs>=60)t.status=1;saveT(CTX.topic)}}
setInterval(tick,15000);addEventListener('beforeunload',tick);
const secsToday=()=>N.all('SELECT COALESCE(SUM(secs),0) s FROM act WHERE day=?',dayStr())[0].s;
