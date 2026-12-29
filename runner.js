'use strict';
/* RUN: {ids,mode:'practice'|'test'|'exam',name,sub,kind,ref,mins,start,used,i,a:{id:{v,ok,pts,shown}},done} */
let RUN=KV.run||null,runT=null;
const item=id=>{
  if(QZ[id]){const q=QZ[id];return{id,sub:q.sub,topic:q.topic,own:1,pts:1,q:q.q,ex:q.e,opts:q.o}}
  const z=D.tasks[id];return z&&{id,...z,topic:z.tp[0]||''}};
const saveRun=()=>kv('run',RUN);
function startRun(o){
  const ids=o.ids.filter(i=>item(i));if(!ids.length){toast('Brak zadań dla tego wyboru');return}
  const perm={};ids.forEach(i=>{if(QZ[i])perm[i]=shuffle([0,1,2,3])});
  RUN={mode:'practice',i:0,a:{},perm,start:Date.now(),used:0,flags:{},...o,ids};saveRun();go('#/run')}
const normA=s=>String(s??'').toLowerCase().replace(/[\s\u00a0\u202f]/g,'').replace(/,/g,'.').replace(/[−–—]/g,'-').replace(/[’‘`´]/g,"'").replace(/([a-ząćęłńóśźż])[.!?]+$/,'$1').replace(/^\{|\}$/g,'');
function fieldOk(f,v){const al=Array.isArray(f.a)?f.a:[f.a];const n=normA(v);if(!n)return false;
  return al.some(a=>{const b=normA(a);if(b===n)return true;if(f.o)return false;const x=Number(b),y=Number(n);return isFinite(x)&&isFinite(y)&&b!==''&&Math.abs(x-y)<1e-9})}
function grade(id){ // zwraca {pts,max,auto}
  const it=item(id),a=RUN.a[id]||{};
  if(it.own){return{pts:a.v===0?1:0,max:1,auto:true}}
  if(!it.f){return{pts:a.pts??0,max:it.pts,auto:false,need:a.pts===undefined}}
  const v=a.v||[];let ok=it.f.map((f,i)=>!!(a.ov&&a.ov[i])||fieldOk(f,v[i]));
  if(it.anyord&&it.f.length===2&&v[0]!==v[1]){const w=[fieldOk(it.f[1],v[0]),fieldOk(it.f[0],v[1])];if(w.filter(Boolean).length>ok.filter(Boolean).length)ok=w}
  const n=ok.filter(Boolean).length;
  let p; if(it.sc)p=it.sc[n]??0; else if(n===it.f.length)p=it.pts; else p=0;
  return{pts:p,max:it.pts,auto:true,ok}}
const answered=id=>{const a=RUN.a[id],it=item(id);if(!a)return false;if(it.own)return a.v!==undefined;if(!it.f)return !!(a.txt||a.pts!==undefined||a.shown);return (a.v||[]).filter(x=>x!==undefined&&x!=='').length>0};
const zoomImg=(p,c='')=>`<img class="zimg ${c}" src="assets/${p}" alt="Treść z oryginalnego arkusza" data-act="zoom" data-src="assets/${p}">`;
function srcLine(it){
  if(it.own)return`<span class="chip">Pytanie ćwiczeniowe, autorskie</span>`;
  return`<span class="chip real">${ic('file-text')}${esc(it.src)}, zad. ${esc(it.nr)}</span>${it.pdf?`<a data-pdf="${esc(it.pdf)}" data-pg="${it.pg||''}">Arkusz offline</a>`:''}${it.url?`<a data-ext="${esc(it.url)}${it.pg?'#page='+it.pg:''}">Arkusz PDF ${ic('external-link')}</a>`:''}${it.key?`<a data-ext="${esc(it.key)}">Klucz ${ic('external-link')}</a>`:''}`}
function taskHtml(id,{review=false}={}){
  const it=item(id),a=RUN.a[id]||{},shown=review||a.shown;let h=`<div class="tsrc">${srcLine(it)}${it.topic&&TOP[it.topic]?`<a href="#/t/${it.topic}" class="mut">${esc(TOP[it.topic].t)}</a>`:''}<span class="sp"></span><span class="mut">${it.pts} pkt</span></div>`;
  if(it.aud)h+=`<div class="aud">${ic('headphones')}<audio controls preload="metadata" data-s="assets/${it.aud}" src="assets/${it.aud}"></audio>${it.seg?`<button class="btn sm" data-act="seek" data-t="${it.seg}">Od początku zadania</button>`:''}</div>`;
  if(it.ctx)h+=`<details class="ctx" ${review?'':'open'}><summary>${esc(it.ctxt||'Tekst do zadania')}</summary>${it.ctx.map(x=>zoomImg(x)).join('')}</details>`;
  if(it.q)h+=`<div class="tq">${md(it.q)}</div>`;
  if(it.img)h+=`<div class="paper">${it.img.map(x=>zoomImg(x)).join('')}</div>`;
  if(it.own){h+=`<div class="opts">${RUN.perm[id].map((k,n)=>{let c='';if(shown){if(k===0)c='good';else if(a.v===k)c='bad'}else if(a.v===k)c='sel';return`<button class="opt ${c}" data-act="pickQ" data-id="${esc(id)}" data-v="${k}" ${shown?'disabled':''}><b>${'ABCD'[n]}</b><span>${inl(it.opts[k])}</span></button>`}).join('')}</div>`}
  else if(it.f){const g=shown?grade(id):null;h+=`<div class="fields">`+it.f.map((f,i)=>{const v=(a.v||[])[i]??'';const al=Array.isArray(f.a)?f.a:[f.a];
      return`<div class="field">${f.l?`<label>${inl(f.l)}</label>`:''}`+(f.o?`<div class="pick">${f.o.map(o=>{let c='';if(shown){if(fieldOk(f,o)||(it.anyord&&it.f.some(z=>fieldOk(z,o))))c='good';else if(v===o)c='bad'}else if(v===o)c='sel';return`<button class="pk ${c}" data-act="pickF" data-id="${id}" data-i="${i}" data-v="${esc(o)}" ${shown?'disabled':''}>${esc(o)}</button>`}).join('')}</div>`
        :`<input class="inp ${shown?(g.ok[i]?'good':'bad'):''}" data-inp="${id}" data-i="${i}" value="${esc(v)}" placeholder="Twoja odpowiedź" ${shown?'disabled':''}>${shown&&!g.ok[i]?`<span class="cor">Poprawnie: ${inl(String(al[0]))}</span>`:''}${shown&&v!==''&&!fieldOk(f,v)?`<button class="btn sm" data-act="ovr" data-id="${id}" data-i="${i}">${a.ov&&a.ov[i]?'Cofnij uznanie':'Uznaj moją odpowiedź'}</button>`:''}`)+`</div>`}).join('')+`</div>`}
  else h+=`<textarea class="inp area" data-txt="${id}" placeholder="Rozwiąż na kartce albo zapisz tu odpowiedź" ${review?'disabled':''}>${esc(a.txt||'')}</textarea>`;
  if(shown){
    if(it.f||it.own){const g=grade(id);h+=`<div class="fb ${g.pts>=g.max?'ok':g.pts>0?'part':'no'}">${ic(g.pts>=g.max?'check':'x')}<div><b>${g.pts>=g.max?'Dobrze':g.pts>0?`Częściowo: ${g.pts} z ${g.max} pkt`:'Źle'}</b>${it.ex?md(it.ex):''}</div></div>`}
    else if(it.ex)h+=`<div class="fb info">${ic('lightbulb')}<div><b>Rozwiązanie krok po kroku</b>${md(it.ex)}</div></div>`;
    if(it.tr)h+=`<details class="ctx"><summary>Transkrypcja nagrania</summary>${it.tr.map(x=>zoomImg(x)).join('')}</details>`;
    if(it.kimg)h+=`<details class="ctx" ${it.f?'':'open'}><summary>${esc(it.kt||'Oficjalne zasady oceniania CKE')}</summary>${it.kimg.map(x=>zoomImg(x)).join('')}</details>`;
    if(!it.f&&!it.own){const o=[];for(let p=0;p<=it.pts;p++)o.push(`<button class="pk ${a.pts===p?'sel':''}" data-act="selfPts" data-id="${id}" data-v="${p}">${p}</button>`);h+=`<div class="self"><span>Oceń się według zasad. Punkty:</span><div class="pick">${o.join('')}</div></div>`}}
  return h}
function commit(id,mode){const it=item(id),g=grade(id);addAttempt(id,it.topic,it.sub,g.pts,g.max,RUN.a[id]?.v??RUN.a[id]?.txt??null,mode)}
function showAns(){const id=RUN.ids[RUN.i],it=item(id),a=RUN.a[id]||(RUN.a[id]={});if(a.shown)return nextQ();
  if((it.f||it.own)&&!answered(id)){toast('Najpierw zaznacz lub wpisz odpowiedź');return}
  a.shown=true;if(it.f||it.own)commit(id,'practice');saveRun();render(true)}
function nextQ(){if(RUN.i<RUN.ids.length-1){RUN.i++;saveRun();render()}else finishRun()}
function finishRun(){
  const R=RUN;if(!R||R.done)return;
  if(R.mode!=='practice')R.ids.forEach(id=>{const it=item(id);if(it.f||it.own)commit(id,R.mode)});
  R.done=Date.now();R.used=runUsed();
  if(R.mode!=='practice'||R.ids.length>1){R.testId=N.run('INSERT INTO test(kind,sub,name,pts,max,secs,at,detail) VALUES(?,?,?,?,?,?,?,?)',R.kind||R.mode,R.sub||'',R.ref||R.name,0,0,R.used,R.done,'');updTest()}
  if(R.kind==='sheet')planDone('sheet',R.ref);
  saveRun();go('#/wynik')}
function totals(){let p=0,m=0,need=0;RUN.ids.forEach(id=>{const g=grade(id);p+=g.pts;m+=g.max;if(g.need)need++});return{p,m,need}}
function updTest(){if(!RUN.testId)return;const t=totals();N.run('UPDATE test SET pts=?,max=?,detail=? WHERE id=?',t.p,t.m,JSON.stringify({name:RUN.name,ids:RUN.ids,a:RUN.a,perm:RUN.perm,mode:RUN.mode,kind:RUN.kind,ref:RUN.ref}),RUN.testId)}
const runUsed=()=>Math.round(((RUN.paused||Date.now())-RUN.start)/1000);
function vRun(){
  if(!RUN||RUN.done){go('#/testy');return''}
  const id=RUN.ids[RUN.i],it=item(id),a=RUN.a[id]||{},ex=RUN.mode!=='practice';CTX={sub:it.sub,topic:it.topic};
  clearInterval(runT);runT=setInterval(()=>{const e=$('#rt');if(!e||!RUN||RUN.done){clearInterval(runT);return}const u=runUsed();if(RUN.mins){const l=RUN.mins*60-u;e.textContent=fmtClock(l);e.classList.toggle('red',l<300);if(l<=0){clearInterval(runT);toast('Koniec czasu');finishRun()}}else e.textContent=fmtClock(u)},1000);
  const n=RUN.ids.length,ans=RUN.ids.filter(answered).length;
  return`<div class="run"><header class="rhead"><button class="btn ghost" data-act="leaveRun">${ic('chevron-left')}Wyjdź</button><div class="rt"><b>${esc(RUN.name)}</b><span class="mut">Zadanie ${RUN.i+1} z ${n}</span></div><span class="sp"></span><span class="clock">${ic('timer')}<span id="rt">${RUN.mins?fmtClock(RUN.mins*60-runUsed()):fmtClock(runUsed())}</span></span>${ex?`<button class="btn pri" data-act="endAsk">Zakończ</button>`:''}</header>
  <div class="rprog"><i style="width:${pct(ex?ans:RUN.i+(a.shown?1:0),n)}%"></i></div>
  <div class="rbody ${n>1?'':'one'}"><section class="card task">${taskHtml(id)}</section>
  ${n>1?`<nav class="rnav">${RUN.ids.map((x,k)=>{const b=RUN.a[x]||{};let c=k===RUN.i?'cur ':'';if(!ex&&b.shown){const g=grade(x);c+=g.need?'ans':g.pts>=g.max?'good':'bad'}else if(answered(x))c+='ans';if(RUN.flags[x])c+=' flag';return`<button class="${c}" data-act="gotoQ" data-i="${k}">${k+1}</button>`}).join('')}</nav>`:''}</div>
  <footer class="rfoot"><button class="btn" data-act="prevQ" ${RUN.i?'':'disabled'}>${ic('chevron-left')}Poprzednie</button>${ex?`<button class="btn ${RUN.flags[id]?'sel':''}" data-act="flagQ">${ic('flag')}Wróć do tego</button>`:''}<span class="sp"></span>
  ${ex?(RUN.i<n-1?`<button class="btn pri" data-act="nextQ">Następne${ic('chevron-right')}</button>`:`<button class="btn pri" data-act="endAsk">Zakończ i sprawdź</button>`)
     :a.shown?`<button class="btn pri" data-act="nextQ">${RUN.i<n-1?'Następne':'Zakończ'}${ic('chevron-right')}</button>`:`<button class="btn pri" data-act="showAns">${it.f||it.own?'Sprawdź':'Pokaż rozwiązanie'}</button>`}</footer></div>`}
function vResult(){
  if(!RUN||!RUN.done){go('#/testy');return''}CTX={};
  const t=totals(),p=pct(t.p,t.m),sub=SUB[RUN.sub],pass=RUN.kind==='sheet'&&sub?sub.exam.passp:0;
  const by={};RUN.ids.forEach(id=>{const it=item(id),g=grade(id),k=it.topic||'-';(by[k]=by[k]||{p:0,m:0});by[k].p+=g.pts;by[k].m+=g.max});
  const bad=RUN.ids.filter(id=>{const g=grade(id);return g.pts<g.max&&!g.need});
  return`<div class="page"><h1>${esc(RUN.name)}</h1><div class="card reshead">${ring(p,120,pass?(p>=pass?'var(--ok)':'var(--bad)'):'var(--acc)')}<div><div class="big">${t.p} z ${t.m} pkt</div><p class="mut">Czas: ${fmtClock(RUN.used)}${pass?`. Próg zdania: ${pass}%`:''}</p>${pass&&!t.need?`<p class="${p>=pass?'okc':'badc'}"><b>${p>=pass?'Zdane':'Poniżej progu'}</b></p>`:''}${t.need?`<p class="warnc">${t.need} ${pl(t.need,'zadanie otwarte czeka','zadania otwarte czekają','zadań otwartych czeka')} na Twoją ocenę. Porównaj odpowiedź z zasadami i wybierz punkty na dole.</p>`:''}
  <div class="row">${bad.length?`<button class="btn pri" data-act="redoBad">${ic('rotate-ccw')}Popraw błędy (${bad.length})</button>`:''}<a class="btn" href="${RUN.back||'#/testy'}">Wróć</a></div></div></div>
  ${Object.keys(by).length>1?`<h2>Wynik według tematów</h2><div class="card list">${Object.entries(by).sort((a,b)=>a[1].p/a[1].m-b[1].p/b[1].m).map(([k,v])=>`<a class="li" ${TOP[k]?`href="#/t/${k}"`:''}><span class="grow">${TOP[k]?esc(TOP[k].t):'Zadania spoza listy tematów'}</span><span class="mbar"><i style="width:${pct(v.p,v.m)}%"></i></span><b class="num">${v.p}/${v.m}</b></a>`).join('')}</div>`:''}
  <h2>Omówienie zadań</h2>${RUN.ids.map((id,k)=>{const g=grade(id);return`<details class="card rev" ${g.need||RUN.ids.length<4?'open':''}><summary><span class="dot ${g.need?'':g.pts>=g.max?'g':'b'}"></span><b>${k+1}.</b> <span class="grow">${esc(QZ[id]?QZ[id].q.replace(/\$/g,''):D.tasks[id].src+', zad. '+D.tasks[id].nr)}</span><span class="num">${g.need?'do oceny':g.pts+'/'+g.max}</span></summary><div class="revb" data-lazy="${esc(id)}"></div></details>`}).join('')}</div>`}
function fillLazy(){$$('[data-lazy]').forEach(e=>{const d=e.closest('details');const f=()=>{if(d.open&&!e.dataset.ok){e.dataset.ok=1;e.innerHTML=taskHtml(e.dataset.lazy,{review:true})}};f();d.addEventListener('toggle',f)})}
/* ---------- arkusz praktyczny ---------- */
let PR=null,prT=null;
const prKey=id=>'prak:'+id;
function prLoad(id){if(PR&&PR.id===id)return;PR=KV[prKey(id)]||{id,c:0,pg:PRAK[id].off?1:0,v:{},m:{},s:{},used:0,on:false}}
const prSave=()=>kv(prKey(PR.id),PR);
const prUsed=()=>PR.used+(PR.on?Math.round((Date.now()-PR.on)/1000):0);
function valMatch(key,v){ // true / false / null (ocena własna)
  const n=normA(v).replace(/zł|r\.$|kg$|m3$|szt\.?$|km$|%$/g,'');if(!key)return null;if(!n)return false;
  const cl=x=>normA(x).replace(/zł|kg$|m3$|szt\.?$|km$|%$|r\.$/g,'');
  const alt=key.split(/\s+lub\s+/);const num=x=>/^-?\d+(\.\d+)?$/.test(x)?Number(x):NaN;
  for(const a of[key,...alt]){const c=cl(a);if(c===n)return true;const x=num(c),y=num(n);if(!isNaN(x)&&!isNaN(y)&&Math.abs(x-y)<1e-6)return true;
    const r=a.match(/^\s*(?:od\s+)?([\d\s,.]+?)\s*(?:do|-|–)\s*([\d\s,.]+)\s*$/);if(r&&!isNaN(y)&&y>=num(cl(r[1]))&&y<=num(cl(r[2])))return true}
  return false}
function prTotals(p){let ok=0,n=0,rated=0;p.cards.forEach((c,ci)=>c.rows.forEach((r,ri)=>{n++;const m=PR.m[ci+'.'+ri];if(m!==undefined)rated++;if(m)ok++}));return{ok,n,rated}}
function vPrak(id){
  const p=PRAK[id];if(!p)return'';prLoad(id);CTX={sub:'spl-p',topic:(p.cards[PR.c]||{}).tp||p.tp[0]};
  const c=p.cards[PR.c],sh=PR.s[PR.c],t=prTotals(p);
  clearInterval(prT);prT=setInterval(()=>{const e=$('#prt');if(!e){clearInterval(prT);return}const l=7200-prUsed();e.textContent=(l<0?'+':'')+fmtClock(Math.abs(l));e.classList.toggle('red',l<600)},1000);
  const l=7200-prUsed();
  return`<div class="prak"><header class="rhead"><a class="btn ghost" href="#/s/spl-p">${ic('chevron-left')}Praktyka</a><div class="rt"><b>${esc(p.title)}</b><span class="mut">${esc(p.src)}, ${esc(p.ses)}</span></div><span class="sp"></span>
   <span class="clock">${ic('timer')}<span id="prt">${(l<0?'+':'')+fmtClock(Math.abs(l))}</span></span><button class="btn sm" data-act="prTimer">${ic(PR.on?'pause':'play')}${PR.on?'Pauza':'Start'}</button><button class="btn sm" data-act="prReset">Od nowa</button><button class="btn pri sm" data-act="prEnd">Zakończ i zapisz</button></header>
  <div class="split"><section class="pages"><div class="ptool"><button class="btn sm" data-act="prPg" data-d="-1">${ic('chevron-left')}</button><span id="pgn">Strona ${PR.pg+1} z ${p.pages.length}</span><button class="btn sm" data-act="prPg" data-d="1">${ic('chevron-right')}</button><span class="sp"></span><button class="btn sm" data-act="prZ" data-d="-1">${ic('zoom-out')}</button><button class="btn sm" data-act="prZ" data-d="1">${ic('zoom-in')}</button>${p.pdf?`<a class="btn sm" data-pdf="${p.pdf}">PDF</a>`:`<a class="btn sm" data-ext="${p.url}">PDF ${ic('external-link')}</a>`}</div>
   <div class="pscroll" id="pscroll">${p.pages.map((x,i)=>`<img src="assets/${x}" data-p="${i}" style="width:${KV.pz||100}%" alt="Strona ${i+1} arkusza">`).join('')}</div></section>
  <section class="cards"><nav class="ctabs">${p.cards.map((x,i)=>{const r=x.rows.filter((_,k)=>PR.m[i+'.'+k]).length;return`<button class="${i===PR.c?'on':''}" data-act="prCard" data-i="${i}"><span>${i+1}</span>${PR.s[i]?`<small>${r}/${x.rows.length}</small>`:''}</button>`}).join('')}<span class="sp"></span><span class="mut">${t.rated?`${pct(t.ok,t.n)}% z ${t.n} kryteriów`:''}</span></nav>
   <div class="cwrap"><h3>${PR.c+1}. ${esc(c.t)}</h3>${c.note?`<p class="note">${esc(c.note)}</p>`:''}${!p.off?`<p class="note warnc">${esc(p.note)}</p>`:''}
   ${c.tp&&TOP[c.tp]?`<p class="mut">Nie wiesz jak? <a href="#/t/${c.tp}">${esc(TOP[c.tp].t)}</a></p>`:''}
   ${c.rows.map((r,i)=>{const k=PR.c+'.'+i,m=PR.m[k];return`<div class="crow ${sh?(m?'good':'bad'):''}"><label>${esc(r.l||'')}</label><div class="cin"><input class="inp" data-prak="${k}" value="${esc(PR.v[k]||'')}" ${sh?'disabled':''} placeholder="${r.a?'Wpisz':'Wykonaj na kartce, ocenisz się po sprawdzeniu'}">${sh?`<button class="mk ${m?'good':'bad'}" data-act="prMark" data-k="${k}" title="Zmień ocenę">${ic(m?'check':'x')}</button>`:''}</div>${sh?`<div class="cans">${r.a?`<b>${esc(r.a)}</b> `:''}<span class="mut">${esc(r.h||'')}</span></div>`:''}</div>`}).join('')}
   <div class="row">${sh?`<button class="btn" data-act="prHide">Popraw tę kartę</button>${PR.c<p.cards.length-1?`<button class="btn pri" data-act="prCard" data-i="${PR.c+1}">Następna karta${ic('chevron-right')}</button>`:`<button class="btn pri" data-act="prEnd">Zakończ i zapisz</button>`}`:`<button class="btn pri" data-act="prCheck">${ic('check')}Sprawdź kartę</button>${PR.c<p.cards.length-1?`<button class="btn" data-act="prCard" data-i="${PR.c+1}">Pomiń</button>`:''}`}</div>
   ${sh?`<p class="mut small">${p.off?'Odpowiedzi pochodzą z oficjalnych zasad oceniania.':'To rozwiązanie nie jest oficjalne.'} Program porównuje zapis dosłownie. Jeśli Twój jest poprawny merytorycznie, kliknij znacznik i zmień ocenę.</p>`:''}</div></section></div></div>`}
