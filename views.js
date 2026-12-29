'use strict';
const catOf=s=>SUB[s].cat,cats=['spl','matura'].filter(c=>D.subjects.some(s=>s.cat===c));
const subsOf=c=>D.subjects.filter(s=>s.cat===c),topsOf=c=>D.topics.filter(t=>catOf(t.sub)===c);
const cd=s=>{const d=daysTo(exam(s).date);return d<0?'po egzaminie':d===0?'dziś':d===1?'jutro':`za ${d} dni`};
const stBadge=id=>{const s=ts(id).status;return`<span class="st s${s}" title="${ST[s]}">${ic(STI[s])}</span>`};
const empty=(t,b='')=>`<div class="card empty">${t}${b?`<div>${b}</div>`:''}</div>`;
const realOf=t=>(t.z||[]).filter(i=>D.tasks[i]);
/* ---------- pasek boczny ---------- */
function side(){
  const h=location.hash||'#/',L=(u,i,t,x='')=>`<a href="${u}" class="${h===u||(u!=='#/'&&h.startsWith(u+'/'))?'on':''}">${ic(i)}<span>${t}</span>${x}</a>`;
  const sl=s=>{const p=prog(bySub[s.id]);const on=(h+'/').startsWith('#/s/'+s.id+'/')||(h.startsWith('#/t/')&&TOP[h.slice(4)]?.sub===s.id)||(s.id==='spl-p'&&h.startsWith('#/prak/'));return`<a href="#/s/${s.id}" class="${on?'on':''}" style="--sc:${s.color}">${ic(s.icon,'sc')}<span>${esc(s.short)}</span><small>${p.pct}%</small></a>`};
  const bad=wrongItems().length;
  $('#side').innerHTML=`<div class="logo">NAUKA</div><button class="find" data-act="search">${ic('search')}<span>Szukaj tematu</span><kbd>Ctrl K</kbd></button>
  ${L('#/','layout-dashboard','Pulpit')}${L('#/plan','calendar-days','Planer')}
  ${cats.map(c=>`<h6>${CAT[c].name}</h6>${subsOf(c).map(sl).join('')}`).join('')}
  <h6>Ćwiczenia</h6>${L('#/testy','list-checks','Testy')}${L('#/arkusze','graduation-cap','Całe arkusze')}${L('#/bledy','rotate-ccw','Błędy do poprawy',bad?`<small class="badc">${bad}</small>`:'')}
  <h6>Więcej</h6>${L('#/staty','chart-column','Statystyki')}${L('#/zrodla','library','Źródła')}${L('#/ustawienia','settings','Ustawienia')}`}
/* ---------- pulpit ---------- */
function vHome(){
  CTX={};const all=prog(D.topics),today=planDay(dayStr()),late=planLate(),min=Math.round(secsToday()/60),cap=capOf(dayStr());
  const next=today.find(r=>!r.done)||late[0];
  const recent=D.topics.filter(t=>ts(t.id).last).sort((a,b)=>ts(b.id).last-ts(a.id).last).slice(0,5);
  const cont=recent.find(t=>ts(t.id).status===1)||null;
  const ex=D.subjects.filter(s=>exam(s.id).on&&exam(s.id).date&&daysTo(exam(s.id).date)>=0).sort((a,b)=>exam(a.id).date<exam(b.id).date?-1:1).slice(0,4);
  const run=RUN&&!RUN.done&&RUN.ids;
  const hello=new Date().toLocaleDateString('pl-PL',{weekday:'long',day:'numeric',month:'long'});
  return`<div class="page wide"><header class="ph"><div><h1>Pulpit</h1><p class="mut cap">${hello}</p></div></header>
  <section class="hero card"><div class="grow"><span class="mut">${run?'Niedokończone':cont?'Wróć do tematu':next?'Następne w planie':'Zacznij'}</span>
   <h2>${run?esc(RUN.name):cont?esc(cont.t):next?esc(next.title):'Wszystko z planu zrobione'}</h2><p class="mut">${run?`Zadanie ${RUN.i+1} z ${RUN.ids.length}`:cont?esc(SUB[cont.sub].name):next?`${esc(SUB[next.sub].name)}, około ${fmtMin(next.min)}`:'Możesz poprawić błędy albo zrobić losowy test.'}</p></div>
   <a class="btn pri lg" href="${run?'#/run':cont?'#/t/'+cont.id:next?planHref(next):'#/testy'}">${ic('play')}Kontynuuj</a></section>
  <div class="grid g-ex">${ex.map(s=>{const e=exam(s.id);return`<a class="card ex" href="#/s/${s.id}" style="--sc:${s.color}"><span class="mut">${esc(s.name)}</span><b>${cd(s.id)}</b><span class="mut">${fmtDay(e.date,{weekday:'short',day:'numeric',month:'long'})}${e.time?', '+e.time:''}</span></a>`}).join('')}</div>
  <div class="grid g-2"><section class="card"><div class="ch"><h3>Plan na dziś</h3><span class="mut">${fmtMin(min)} z ${fmtMin(cap)}</span></div><div class="bar"><i style="width:${Math.min(100,pct(min,cap))}%"></i></div>
    ${late.length?`<a class="warn" href="#/plan">${ic('triangle-alert')}${late.length} ${pl(late.length,'zaległa pozycja','zaległe pozycje','zaległych pozycji')}. Zobacz w planerze.</a>`:''}
    ${today.length?`<div class="list">${today.map(planRow).join('')}</div>`:`<p class="mut pad">Na dziś nic nie zaplanowano. <a href="#/plan">Otwórz planer</a></p>`}</section>
   <section class="card"><div class="ch"><h3>Postęp</h3><span class="mut">${all.done} z ${all.n} tematów, zostało ${all.left}</span></div>
    ${cats.map(c=>{const p=prog(topsOf(c));return`<div class="catp"><div class="ch"><b>${CAT[c].name}</b><b>${p.pct}%</b></div>${segBar(p,'big')}${subsOf(c).map(s=>{const q=prog(bySub[s.id]);return`<a class="sp-row" href="#/s/${s.id}"><span class="grow">${esc(s.short)}</span>${segBar(q)}<span class="num">${q.done}/${q.n}</span></a>`}).join('')}</div>`}).join('')}
    <div class="legend"><span><i class="s3"></i>Opanowany</span><span><i class="s2"></i>Przerobiony</span><span><i class="s1"></i>W trakcie</span></div></section></div>
  ${recent.length?`<h2>Ostatnio uczone</h2><div class="card list">${recent.map(topicRow).join('')}</div>`:''}</div>`}
const topicRow=t=>{const z=realOf(t),ok=z.filter(i=>isOk(LAST[i])).length;return`<a class="li" href="#/t/${t.id}">${stBadge(t.id)}<span class="grow">${esc(t.t)}${t.star?` <span class="tag">często na egzaminie</span>`:''}</span>${z.length?`<span class="mut num" title="Zadania z poprzednich lat rozwiązane dobrze">${ok}/${z.length} zad.</span>`:t.prak?`<span class="mut num">${t.prak.length} ark.</span>`:''}</a>`};
const planRow=r=>`<div class="li pr ${r.done?'done':''}"><button class="ck" data-act="planCk" data-id="${r.id}" title="${r.done?'Cofnij':'Oznacz jako zrobione'}">${r.done?ic('check'):''}</button><a class="grow" href="${planHref(r)}">${esc(r.title)}<small class="mut">${esc(SUB[r.sub]?.name||'')}</small></a><span class="mut num">${fmtMin(r.min)}</span></div>`;
/* ---------- przedmiot ---------- */
let subTab={};
function vSub(id){
  const s=SUB[id];if(!s)return vHome();CTX={};const T=bySub[id],p=prog(T),tab=subTab[id]||'tematy',e=exam(id);
  const Z=Object.entries(D.tasks).filter(([,z])=>z.sub===id).map(([i])=>i);
  const tabs=[['tematy','Tematy'],...(id==='spl-p'?[['arkusze','Arkusze']]:Z.length?[['zadania','Zadania z lat']]:[]),...(D.sheets.some(x=>x.sub===id)?[['ark','Całe arkusze']]:[]),['oegz','Egzamin i źródła']];
  let b='';
  if(tab==='tematy')b=s.secs.map(sec=>{const t=T.filter(x=>x.sec===sec),q=prog(t);return`<section class="sec"><div class="ch"><h3>${esc(sec)}</h3><span class="mut">${q.done}/${q.n}, ${q.pct}%</span></div>${segBar(q)}<div class="card list">${t.map(topicRow).join('')}</div><div class="row">${t.some(x=>x.qz.length||realOf(x).length)?`<button class="btn sm" data-act="secTest" data-sub="${id}" data-sec="${esc(sec)}">${ic('list-checks')}Test z działu</button>`:''}</div></section>`}).join('');
  if(tab==='zadania'){const y=[...new Set(Z.map(i=>D.tasks[i].src))];b=y.map(g=>{const l=Z.filter(i=>D.tasks[i].src===g),ok=l.filter(i=>isOk(LAST[i])).length;return`<section class="sec"><div class="ch"><h3>${esc(g)}</h3><span class="mut">dobrze ${ok} z ${l.length}</span></div><div class="zgrid">${l.map(i=>`<button class="z ${LAST[i]?(isOk(LAST[i])?'good':'bad'):''}" data-act="one" data-id="${i}" title="${esc(TOP[D.tasks[i].tp[0]]?.t||'')}">${esc(D.tasks[i].nr)}</button>`).join('')}</div><button class="btn sm" data-act="runList" data-src="${esc(g)}" data-sub="${id}">${ic('play')}Rozwiązuj po kolei</button></section>`}).join('')}
  if(tab==='arkusze')b=prakList();
  if(tab==='ark')b=`<div class="card list">${D.sheets.filter(x=>x.sub===id).map(sheetRow).join('')}</div>`;
  if(tab==='oegz')b=`<div class="card pad"><div class="md">${md(s.about)}</div></div><h2>Źródła</h2><div class="card list">${s.sources.map(srcRow).join('')}</div>`;
  return`<div class="page" style="--acc2:${s.color}"><header class="ph"><div><h1>${esc(s.name)}</h1><p class="mut">${e.date?`${esc(e.label)}: ${fmtDay(e.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${e.time?', godz. '+e.time:''} (${cd(id)})`:''}</p></div>${ring(p.pct,84,s.color)}</header>
  <div class="stats"><span><b>${p.done}</b> z ${p.n} zrobione</span><span><b>${p.c[3]}</b> opanowane</span><span><b>${p.c[1]}</b> w trakcie</span><span><b>${p.left}</b> zostało</span></div>
  <nav class="tabs">${tabs.map(([k,t])=>`<button class="${tab===k?'on':''}" data-act="subTab" data-sub="${id}" data-k="${k}">${t}</button>`).join('')}</nav>${b}</div>`}
const srcRow=x=>`<a class="li" ${x.f?`data-pdf="${esc(x.f)}"`:`data-ext="${esc(x.u)}"`}>${ic(x.f?'file-text':'external-link')}<span class="grow">${esc(x.t)}<small class="mut">${esc(x.n||'')}</small></span><span class="mut">${x.f?'offline':esc((x.u||'').replace(/^https?:\/\/(www\.)?/,'').split('/')[0])}</span></a>`;
const bestTest=ref=>N.all('SELECT * FROM test WHERE name=? AND max>0 ORDER BY pts*1.0/max DESC LIMIT 1',ref)[0];
function sheetRow(s){const b=bestTest(s.id);return`<a class="li" href="#/arkusz/${s.id}">${ic('file-text')}<span class="grow">${esc(s.t)}<small class="mut">${s.tasks.length} zadań, ${s.mins} minut</small></span>${b?`<b class="num">${pct(b.pts,b.max)}%</b>`:'<span class="mut">nierozwiązany</span>'}</a>`}
function prakRow(p){const b=bestTest(p.id),d=KV[prKey(p.id)];return`<a class="li" href="#/prak/${p.id}">${ic('truck')}<span class="grow">${esc(p.title)}${p.jan?' <span class="tag">styczeń</span>':''}<small class="mut">${esc(p.ses)}, ${esc(p.nr)}. ${p.cards.length} ${pl(p.cards.length,'karta','karty','kart')}, ${p.cards.reduce((a,c)=>a+c.rows.length,0)} kryteriów</small></span>${b?`<b class="num ${pct(b.pts,b.max)>=75?'okc':'badc'}">${pct(b.pts,b.max)}%</b>`:`<span class="mut">${d?'zaczęty':'nierozwiązany'}</span>`}</a>`}
const prakList=()=>`<h3>Sesja styczniowa SPL.04, oficjalne zasady oceniania</h3><div class="card list">${D.prak.filter(p=>p.off&&p.jan).map(prakRow).join('')}</div><h3>Sesja czerwcowa SPL.04, oficjalne zasady oceniania</h3><div class="card list">${D.prak.filter(p=>p.off&&!p.jan).map(prakRow).join('')}</div><h3>Dodatkowe zadania CKE, rozwiązania nieoficjalne</h3><div class="card list">${D.prak.filter(p=>!p.off).map(prakRow).join('')}</div>`;
/* ---------- temat ---------- */
function vTopic(id){
  const t=TOP[id];if(!t)return vHome();const s=SUB[t.sub],S=ts(id),T=bySub[t.sub],k=T.indexOf(t);CTX={sub:t.sub,topic:id};
  S.last=Date.now();saveT(id);
  const z=realOf(t),ok=z.filter(i=>isOk(LAST[i])).length,qi=t.qz.map((_,i)=>`q:${id}:${i}`),qok=qi.filter(i=>isOk(LAST[i])).length;
  const seen=new Set(N.all('SELECT id FROM video').map(r=>r.id));const V=(t.vids||[]).filter(v=>D.videos[v]);
  const P=(t.prak||[]).map(x=>PRAK[x]);const n=z.length+qi.length,sug=S.status<3&&n>=4&&(ok+qok)/n>=.8;
  const secs=[['umiec','Co musisz umieć',t.skills.length],['teoria','Wyjaśnienie',t.md],['pamietaj','Zapamiętaj',t.rem.length],['przyklady','Przykłady',t.ex.length],['filmy','Filmy',1],['cwicz','Ćwiczenia',t.pr.length||t.qz.length],['lata','Zadania z poprzednich lat',1],['zrodla','Dodatkowe źródła',t.src.length||1],['notatki','Notatki',1]].filter(x=>x[2]);
  return`<div class="tpage" style="--acc2:${s.color}"><article>
  <p class="crumb"><a href="#/s/${s.id}">${esc(s.name)}</a> / ${esc(t.sec)}</p><h1>${esc(t.t)}</h1>${t.star?'<p><span class="tag">często na egzaminie</span></p>':''}
  <section id="umiec"><h2>Co musisz umieć</h2><ul class="skills">${t.skills.map(x=>`<li>${ic('check')}<span>${inl(x)}</span></li>`).join('')}</ul>${t.req?`<p class="mut small">Podstawa: ${esc(t.req)}</p>`:''}</section>
  ${t.md?`<section id="teoria"><h2>Wyjaśnienie</h2><div class="md">${md(t.md)}</div></section>`:''}
  ${t.rem.length?`<section id="pamietaj"><h2>Zapamiętaj</h2><div class="card mem md"><ul>${t.rem.map(x=>`<li>${inl(x)}</li>`).join('')}</ul></div></section>`:''}
  ${t.ex.length?`<section id="przyklady"><h2>Przykłady</h2>${t.ex.map(x=>`<div class="card exm md">${md(x)}</div>`).join('')}</section>`:''}
  <section id="filmy"><h2>Filmy</h2>${V.length?`<div class="vids">${V.map(v=>{const x=D.videos[v];return`<div class="card vid"><a data-ext="https://www.youtube.com/watch?v=${v}"><img src="assets/th/${v}.jpg" alt="" loading="lazy"><span class="dur">${x.d?fmtClock(x.d):''}</span></a><div><a data-ext="https://www.youtube.com/watch?v=${v}"><b>${esc(x.t)}</b></a><small class="mut">${esc(x.c)}</small><p>${esc(x.x)}</p><button class="btn sm ${seen.has(v)?'sel':''}" data-act="seen" data-id="${v}">${ic(seen.has(v)?'check':'eye')}${seen.has(v)?'Obejrzany':'Oznacz jako obejrzany'}</button></div></div>`}).join('')}</div><p class="mut small">Obejrzenie filmu nie zalicza tematu. Opisy powstały z tytułów i opisów filmów na YouTube.</p>`:`<p class="mut">Nie znalazłem dobrego filmu po polsku do tego tematu. Wystarczy wyjaśnienie wyżej.</p>`}</section>
  ${t.pr.length||t.qz.length?`<section id="cwicz"><h2>Ćwiczenia</h2>${t.pr.map(([q,a])=>`<details class="card pr"><summary>${inl(q)}</summary><div class="md">${md(a)}</div></details>`).join('')}${t.qz.length?`<button class="btn pri" data-act="quiz" data-id="${id}">${ic('list-checks')}Szybki sprawdzian (${t.qz.length} ${pl(t.qz.length,'pytanie','pytania','pytań')})</button>${qi.some(i=>LAST[i])?`<span class="mut"> Ostatnio dobrze: ${qok} z ${qi.length}</span>`:''}`:''}</section>`:''}
  <section id="lata"><h2>Zadania z poprzednich lat</h2>${z.length?`<div class="row"><button class="btn pri" data-act="real" data-id="${id}">${ic('play')}Rozwiąż po kolei</button><button class="btn" data-act="realRnd" data-id="${id}">${ic('shuffle')}Losowe</button>${z.some(i=>LAST[i]&&!isOk(LAST[i]))?`<button class="btn" data-act="realBad" data-id="${id}">${ic('rotate-ccw')}Tylko błędne</button>`:''}<span class="mut">Dobrze: ${ok} z ${z.length}</span></div>
    <div class="card list">${z.map(i=>{const q=D.tasks[i],l=LAST[i];return`<button class="li" data-act="one" data-id="${i}"><span class="dot ${l?(isOk(l)?'g':'b'):''}"></span><span class="grow">${esc(q.src)}, zad. ${esc(q.nr)}</span><span class="mut">${l?`${l.pts}/${l.max}`:'nierozwiązane'}</span></button>`}).join('')}</div>`
    :P.length?'':`<p class="mut">${/^pu-\d/.test(id)?'Ten temat to prawdziwe zadanie z listy jawnej CKE. Odpowiedz na głos, ze stoperem, potem porównaj z planem.':t.sub==='polu'||t.sub==='angu'?'Egzamin ustny nie ma arkuszy z poprzednich lat do pobrania. Przykładowe zestawy CKE znajdziesz w zakładce „Egzamin i źródła”.':'W arkuszach z programu nie ma zadania dokładnie z tego tematu. Poćwicz na pytaniach wyżej.'}</p>`}
    ${P.length?`<p class="mut">Ten temat ćwiczysz na kartach z arkuszy praktycznych:</p><div class="card list">${P.filter(p=>p.off||P.length<4).map(p=>{const c=p.cards.findIndex(c=>c.tp===id);return`<a class="li" href="#/prak/${p.id}${c>=0?'/'+c:''}">${ic('file-text')}<span class="grow">${esc(p.ses)}: ${esc(c>=0?p.cards[c].t:p.title)}<small class="mut">${esc(p.title)}</small></span>${p.off?'':'<span class="mut">nieoficjalne</span>'}</a>`}).join('')}</div>`:''}</section>
  <section id="zrodla"><h2>Dodatkowe źródła</h2>${t.src.length?`<div class="card list">${t.src.map(srcRow).join('')}</div>`:`<div class="card list">${s.sources.slice(0,2).map(srcRow).join('')}</div>`}</section>
  <section id="notatki"><h2>Notatki</h2><textarea class="inp area" data-note="${id}" placeholder="Twoje notatki zapisują się same">${esc(S.note)}</textarea></section>
  <div class="row npv">${k>0?`<a class="btn" href="#/t/${T[k-1].id}">${ic('chevron-left')}${esc(T[k-1].t)}</a>`:''}<span class="sp"></span>${k<T.length-1?`<a class="btn" href="#/t/${T[k+1].id}">${esc(T[k+1].t)}${ic('chevron-right')}</a>`:''}</div></article>
  <aside class="tside"><div class="card pad"><b>Status</b><div class="stsel">${ST.map((x,i)=>`<button class="s${i} ${S.status===i?'on':''}" data-act="st" data-id="${id}" data-v="${i}">${ic(STI[i])}${x}</button>`).join('')}</div>${sug?`<p class="okc small">Dobrze rozwiązujesz ${pct(ok+qok,n)}% zadań. Możesz oznaczyć temat jako opanowany.</p>`:''}<p class="mut small">Czas nauki: ${fmtMin(S.secs/60)}</p></div>
  <nav class="toc">${secs.map(([a,b])=>`<button data-act="jump" data-to="${a}">${b}</button>`).join('')}</nav></aside></div>`}
/* ---------- testy ---------- */
let TF={src:'all',n:20,fb:'practice'};
function vTests(){
  CTX={};const H=N.all('SELECT * FROM test ORDER BY at DESC LIMIT 30');TF.sub=TF.sub&&(SUB[TF.sub]||CAT[TF.sub])?TF.sub:D.subjects[0].id;const s=SUB[TF.sub];
  const av=pool();
  return`<div class="page"><h1>Testy</h1><section class="card pad form"><div class="fr"><label>Zakres</label><div class="pick wrap">${[...cats.map(c=>[c,'Wszystko: '+CAT[c].name]),...D.subjects.filter(x=>x.id!=='spl-p'||bySub[x.id].some(t=>t.qz.length)).map(x=>[x.id,x.name])].map(([k,t])=>`<button class="pk ${TF.sub===k?'sel':''}" data-act="tf" data-k="sub" data-v="${k}">${esc(t)}</button>`).join('')}</div></div>
  ${s?`<div class="fr"><label>Dział</label><select class="inp" data-tf="sec"><option value="">Wszystkie działy</option>${s.secs.map(x=>`<option ${TF.sec===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>`:''}
  <div class="fr"><label>Pytania</label><div class="pick">${[['all','Wszystkie'],['real','Z poprzednich lat'],['own','Ćwiczeniowe'],['new','Jeszcze nierobione']].map(([k,t])=>`<button class="pk ${TF.src===k?'sel':''}" data-act="tf" data-k="src" data-v="${k}">${t}</button>`).join('')}</div></div>
  <div class="fr"><label>Liczba</label><div class="pick">${[10,20,40].map(k=>`<button class="pk ${TF.n===k?'sel':''}" data-act="tf" data-k="n" data-v="${k}">${k}</button>`).join('')}</div></div>
  <div class="fr"><label>Odpowiedzi</label><div class="pick">${[['practice','Od razu po zadaniu'],['test','Dopiero na końcu']].map(([k,t])=>`<button class="pk ${TF.fb===k?'sel':''}" data-act="tf" data-k="fb" data-v="${k}">${t}</button>`).join('')}</div></div>
  <div class="row"><button class="btn pri" data-act="mkTest" ${av.length?'':'disabled'}>${ic('shuffle')}Losuj test</button><span class="mut">Dostępnych zadań: ${av.length}</span></div></section>
  <h2>Historia</h2>${H.length?`<div class="card list">${H.map(histRow).join('')}</div>`:empty('Tu pojawią się wyniki Twoich testów i arkuszy.')}</div>`}
function pool(){const f=TF,inS=x=>(CAT[f.sub]?catOf(x.sub)===f.sub:x.sub===f.sub)&&(!f.sec||!SUB[f.sub]||(TOP[x.topic||x.tp?.[0]]||{}).sec===f.sec);
  const r=f.src!=='own'?Object.entries(D.tasks).filter(([,z])=>z.tp.length&&inS(z)&&z.f).map(([i])=>i):[],o=f.src!=='real'?Object.entries(QZ).filter(([,q])=>inS(q)).map(([i])=>i):[];
  let a=[...r,...o];if(f.src==='new')a=a.filter(i=>!LAST[i]);return a}
const tName=r=>PRAK[r.name]?`${PRAK[r.name].ses}: ${PRAK[r.name].title}`:SHEET[r.name]?SHEET[r.name].t:r.name;
const histRow=r=>`<button class="li" data-act="openTest" data-id="${r.id}"><span class="grow">${esc(tName(r))}<small class="mut">${new Date(r.at).toLocaleString('pl-PL',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}, ${fmtClock(r.secs)}</small></span><span class="mbar"><i style="width:${pct(r.pts,r.max)}%"></i></span><b class="num">${pct(r.pts,r.max)}%</b></button>`;
function vSheets(){CTX={};return`<div class="page"><h1>Całe arkusze</h1><p class="mut">Jak na egzaminie: czas biegnie, odpowiedzi zobaczysz na końcu.</p>${D.subjects.map(s=>{const l=D.sheets.filter(x=>x.sub===s.id);return s.id==='spl-p'?`<h2>${esc(s.name)}</h2>${prakList()}`:l.length?`<h2>${esc(s.name)}</h2><div class="card list">${l.map(sheetRow).join('')}</div>`:''}).join('')}</div>`}
function vSheet(id){const s=SHEET[id];if(!s)return vSheets();CTX={};const e=exam(s.sub),H=N.all('SELECT * FROM test WHERE name=? ORDER BY at DESC',id),mx=s.tasks.reduce((a,i)=>a+D.tasks[i].pts,0);
  return`<div class="page"><p class="crumb"><a href="#/arkusze">Całe arkusze</a></p><h1>${esc(s.t)}</h1><section class="card pad"><div class="stats"><span><b>${s.tasks.length}</b> zadań</span><span><b>${mx}</b> pkt</span><span><b>${s.mins}</b> minut</span><span>próg <b>${e.passp}%</b></span></div>${s.note?`<p class="mut">${esc(s.note)}</p>`:''}<div class="row"><button class="btn pri lg" data-act="sheetGo" data-id="${id}">${ic('play')}Zacznij z czasem</button><button class="btn" data-act="sheetGo" data-id="${id}" data-free="1">Bez limitu czasu</button>${s.pdf?`<a class="btn" data-pdf="${s.pdf}">Arkusz PDF</a>`:''}${s.kpdf?`<a class="btn" data-pdf="${s.kpdf}">Zasady oceniania</a>`:''}</div></section>${H.length?`<h2>Twoje podejścia</h2><div class="card list">${H.map(histRow).join('')}</div>`:''}</div>`}
/* ---------- błędy ---------- */
function vErr(){CTX={};const W=wrongItems(),g={};W.forEach(r=>(g[r.topic||'-']=g[r.topic||'-']||[]).push(r));
  return`<div class="page"><header class="ph"><div><h1>Błędy do poprawy</h1><p class="mut">Zadanie znika z listy, gdy rozwiążesz je dobrze.</p></div>${W.length?`<button class="btn pri" data-act="fixAll">${ic('rotate-ccw')}Popraw ${Math.min(20,W.length)} losowych</button>`:''}</header>
  ${W.length?Object.entries(g).sort((a,b)=>b[1].length-a[1].length).map(([k,l])=>`<section class="card pad errs"><div class="ch"><div><b>${TOP[k]?`<a href="#/t/${k}">${esc(TOP[k].t)}</a>`:'Zadania spoza listy tematów'}</b><small class="mut">${TOP[k]?esc(SUB[TOP[k].sub].name):''}</small></div><button class="btn sm" data-act="fixTopic" data-id="${k}">Popraw (${l.length})</button></div>${l.slice(0,6).map(r=>`<button class="li" data-act="one" data-id="${esc(r.item)}"><span class="dot b"></span><span class="grow">${QZ[r.item]?inl(QZ[r.item].q):esc(D.tasks[r.item].src+', zad. '+D.tasks[r.item].nr)}</span><span class="mut num">${r.pts}/${r.max}</span></button>`).join('')}</section>`).join(''):empty('Nie masz żadnych błędów do poprawy.','<a class="btn pri" href="#/testy">Zrób test</a>')}</div>`}
/* ---------- planer ---------- */
let PM=null;
function vPlan(){
  CTX={};const c=planCfg(),late=planLate(),td=dayStr(),over=(KV.planOver||[]).filter(o=>SUB[o.s]);PM=PM||td.slice(0,7);
  const R=N.all('SELECT day,sub,SUM(min) m,SUM(done) d,COUNT(*) n FROM plan WHERE day LIKE ? GROUP BY day,sub',PM+'%'),A=Object.fromEntries(N.all('SELECT day,SUM(secs) s FROM act WHERE day LIKE ? GROUP BY day',PM+'%').map(r=>[r.day,r.s]));
  const [y,m]=PM.split('-').map(Number),n=new Date(y,m,0).getDate(),off=(new Date(y,m-1,1).getDay()+6)%7,EX={};D.subjects.forEach(s=>{const e=exam(s.id);if(e.on)(EX[e.date]=EX[e.date]||[]).push(s)});
  const cells=Array(off).fill('<div class="cell e"></div>');for(let i=1;i<=n;i++){const d=`${PM}-${String(i).padStart(2,'0')}`,r=R.filter(x=>x.day===d),ex=EX[d]||[];cells.push(`<button class="cell ${d===td?'td':''} ${d<td?'past':''} ${ex.length?'exam':''} ${planSel===d?'sel':''}" data-act="planDaySel" data-d="${d}"><b>${i}</b>${ex.map(s=>`<span class="exl" style="--sc:${s.color}">${esc(s.short)}</span>`).join('')}<span class="dots">${r.map(x=>`<i style="background:${SUB[x.sub]?.color};opacity:${x.d>=x.n?.35:1}" title="${esc(SUB[x.sub]?.name)}: ${fmtMin(x.m)}"></i>`).join('')}</span>${r.length?`<small>${fmtMin(r.reduce((a,x)=>a+x.m,0))}</small>`:A[d]?`<small>${fmtMin(A[d]/60)}</small>`:''}</button>`)}
  const sel=planDay(planSel),leftT=D.subjects.filter(s=>exam(s.id).on&&daysTo(exam(s.id).date)>0);
  return`<div class="page wide"><header class="ph"><div><h1>Planer</h1><p class="mut">Plan powstaje z liczby tematów, które zostały, i czasu do egzaminów.</p></div><button class="btn pri" data-act="replan">${ic('rotate-ccw')}Przelicz plan</button></header>
  ${late.length?`<section class="card pad warnb"><div class="ch"><b>${ic('triangle-alert')} Zaległości: ${late.length}</b><button class="btn sm" data-act="replan">Rozłóż na kolejne dni</button></div><div class="list">${late.slice(0,8).map(planRow).join('')}</div>${late.length>8?`<p class="mut small">i ${late.length-8} więcej</p>`:''}</section>`:''}
  ${over.length?`<section class="card pad warnb"><b>${ic('triangle-alert')} Przy tym czasie nie zdążysz ze wszystkim</b>${over.map(o=>`<p>${esc(SUB[o.s].name)}: poza planem ${o.n} ${pl(o.n,'pozycja','pozycje','pozycji')}, około ${fmtMin(o.min)}.</p>`).join('')}<p class="mut small">Najpierw zaplanowałem tematy najczęstsze na egzaminie. Zwiększ czas dzienny, żeby zmieścić resztę.</p></section>`:''}
  <div class="grid g-plan"><section class="card pad"><div class="ch"><button class="btn sm" data-act="pm" data-d="-1">${ic('chevron-left')}</button><b class="cap">${new Date(y,m-1,1).toLocaleDateString('pl-PL',{month:'long',year:'numeric'})}</b><button class="btn sm" data-act="pm" data-d="1">${ic('chevron-right')}</button></div><div class="cal">${['pn','wt','śr','cz','pt','sb','nd'].map(x=>`<span class="dn">${x}</span>`).join('')}${cells.join('')}</div></section>
  <section class="card pad"><div class="ch"><h3 class="cap">${planSel===td?'Dziś':fmtDay(planSel,{weekday:'long',day:'numeric',month:'long'})}</h3><label class="mut">Czas <input class="inp mini" type="number" min="0" max="900" step="15" data-daycap="${planSel}" value="${capOf(planSel)}"> min</label></div>${(EX[planSel]||[]).map(s=>`<p class="warnc"><b>${esc(s.exam.label)}: ${esc(s.name)}</b></p>`).join('')}${sel.length?`<div class="list">${sel.map(planRow).join('')}</div>`:`<p class="mut">Brak zadań na ten dzień.</p>`}</section></div>
  <div class="grid g-2"><section class="card pad"><h3>Ile czasu dziennie</h3><div class="week">${['Pn','Wt','Śr','Cz','Pt','Sb','Nd'].map((x,i)=>`<label>${x}<input class="inp mini" type="number" min="0" max="900" step="15" data-week="${i}" value="${c.week[i]}"></label>`).join('')}</div><p class="mut small">W minutach. Po zmianie plan przelicza się sam.</p>
   <h3>Zostało do zrobienia</h3>${leftT.map(s=>{const it=planItems(s.id),mm=it.reduce((a,x)=>a+x.min,0),d=daysTo(exam(s.id).date);return`<div class="sp-row"><span class="grow">${esc(s.name)}</span><span class="mut">${it.length} ${pl(it.length,'pozycja','pozycje','pozycji')}, ${fmtMin(mm)}, średnio ${fmtMin(mm/d)} dziennie</span></div>`}).join('')}</section>
  <section class="card pad"><h3>Terminy egzaminów</h3>${D.subjects.map(s=>{const e=exam(s.id);return`<div class="sp-row"><label class="grow"><input type="checkbox" data-exon="${s.id}" ${e.on?'checked':''}> ${esc(s.name)}</label><input class="inp dt" type="date" data-exd="${s.id}" value="${e.date}"></div>`}).join('')}<p class="mut small">Daty pochodzą z harmonogramu CKE na 2027. Terminy egzaminów ustnych ustala szkoła, więc wpisz swój, gdy go poznasz.</p></section></div></div>`}
let planSel=dayStr();
/* ---------- statystyki ---------- */
function vStats(){
  CTX={};const now=dayStr(),d30=[];for(let i=29;i>=0;i--)d30.push(addDays(now,-i));
  const A=Object.fromEntries(N.all('SELECT day,SUM(secs) s FROM act GROUP BY day').map(r=>[r.day,r.s])),mx=Math.max(3600,...d30.map(d=>A[d]||0));
  const tot=Object.values(A).reduce((a,b)=>a+b,0),bs=Object.fromEntries(N.all('SELECT sub,SUM(secs) s FROM act GROUP BY sub').map(r=>[r.sub,r.s]));
  const at=N.all('SELECT sub,COUNT(*) n,SUM(CASE WHEN pts>=max THEN 1 ELSE 0 END) ok FROM attempt GROUP BY sub'),AT=Object.fromEntries(at.map(r=>[r.sub,r]));
  let str=0,d=now;if(!A[d])d=addDays(d,-1);while(A[d]){str++;d=addDays(d,-1)}
  const W=N.all('SELECT topic,SUM(pts) p,SUM(max) m,COUNT(*) n FROM attempt WHERE topic<>"" GROUP BY topic HAVING n>=3 ORDER BY p*1.0/m LIMIT 8'.replace(/""/g,"''")).filter(r=>TOP[r.topic]);
  const T=N.all('SELECT * FROM test WHERE max>0 ORDER BY at DESC LIMIT 20').reverse(),all=prog(D.topics),an=at.reduce((a,r)=>a+r.n,0),aok=at.reduce((a,r)=>a+r.ok,0);
  const w=720,h=150,bw=w/30;
  return`<div class="page wide"><h1>Statystyki</h1><div class="grid g-4">${[['Czas nauki',fmtMin(tot/60)],['Dni z rzędu',str],['Rozwiązane zadania',an],['Skuteczność',an?pct(aok,an)+'%':'brak danych'],['Tematy zrobione',`${all.done} z ${all.n}`],['Opanowane',all.c[3]],['Testy i arkusze',N.all('SELECT COUNT(*) n FROM test')[0].n],['Błędy do poprawy',wrongItems().length]].map(([a,b])=>`<div class="card tile"><span class="mut">${a}</span><b>${b}</b></div>`).join('')}</div>
  <section class="card pad"><h3>Czas nauki, ostatnie 30 dni</h3><svg class="chart" viewBox="0 0 ${w} ${h+22}" role="img" aria-label="Czas nauki dziennie">${[0.5,1].map(f=>`<line x1="0" x2="${w}" y1="${h-h*f*.92}" y2="${h-h*f*.92}" class="gl"/><text x="0" y="${h-h*f*.92-4}" class="tx">${fmtMin(mx*f/60)}</text>`).join('')}${d30.map((x,i)=>{const v=(A[x]||0)/mx*h*.92;return`<g><title>${fmtDay(x)}: ${fmtMin((A[x]||0)/60)}</title><rect x="${i*bw}" y="0" width="${bw}" height="${h}" fill="transparent"/><rect class="b" x="${i*bw+3}" y="${h-Math.max(v,1.5)}" width="${bw-6}" height="${Math.max(v,1.5)}" rx="3"/></g>${i%5===4?`<text class="tx" text-anchor="middle" x="${i*bw+bw/2}" y="${h+16}">${toDate(x).getDate()}.${toDate(x).getMonth()+1}</text>`:''}`}).join('')}</svg></section>
  <section class="card pad"><h3>Przedmioty</h3><div class="tw"><table class="stt"><thead><tr><th>Przedmiot</th><th>Tematy</th><th>Postęp</th><th>Czas</th><th>Zadania</th><th>Skuteczność</th></tr></thead><tbody>${D.subjects.map(s=>{const p=prog(bySub[s.id]),a=AT[s.id]||{n:0,ok:0};return`<tr><td><a href="#/s/${s.id}">${esc(s.name)}</a></td><td>${p.done}/${p.n}</td><td style="min-width:140px">${segBar(p)}</td><td>${fmtMin((bs[s.id]||0)/60)}</td><td>${a.n}</td><td>${a.n?pct(a.ok,a.n)+'%':'–'}</td></tr>`}).join('')}</tbody></table></div></section>
  <div class="grid g-2"><section class="card pad"><h3>Najsłabsze tematy</h3>${W.length?`<div class="list">${W.map(r=>`<a class="li" href="#/t/${r.topic}"><span class="grow">${esc(TOP[r.topic].t)}</span><span class="mbar"><i style="width:${pct(r.p,r.m)}%"></i></span><b class="num">${pct(r.p,r.m)}%</b></a>`).join('')}</div>`:'<p class="mut">Pojawią się po co najmniej 3 zadaniach z tematu.</p>'}</section>
  <section class="card pad"><h3>Ostatnie testy</h3>${T.length?`<div class="tbars">${T.map(r=>`<button data-act="openTest" data-id="${r.id}" title="${esc(tName(r))}: ${pct(r.pts,r.max)}%"><span>${pct(r.pts,r.max)}</span><i style="height:${Math.max(3,pct(r.pts,r.max))}px"></i></button>`).join('')}</div><p class="mut small">Wynik w procentach, od najstarszego.</p>`:'<p class="mut">Rozwiąż pierwszy test, żeby zobaczyć wykres.</p>'}</section></div></div>`}
/* ---------- źródła, ustawienia ---------- */
const vSources=()=>{CTX={};return`<div class="page"><h1>Źródła</h1><p class="mut">Pozycje „offline” są zapisane w programie. Pozostałe otwierają się w przeglądarce.</p>${D.subjects.map(s=>`<h2>${esc(s.name)}</h2><div class="card list">${s.sources.map(srcRow).join('')}</div>`).join('')}</div>`};
let SF='';
function syncBox(i){const s=N.syncStan();return`<section class="card pad"><h3>Te same postępy na komputerze, telefonie i tablecie</h3>${s.on?`<p>${s.blad?`<span class="badc">${esc(s.blad)}</span>`:s.kiedy?`Ostatnio zgrane: ${new Date(s.kiedy).toLocaleString('pl-PL',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}. Dalej dzieje się to samo.`:'Połączone.'}</p>
  <div class="row"><button class="btn" data-act="syTeraz">${ic('rotate-ccw')}Zgraj teraz</button><button class="btn" data-act="syKod">Pokaż kod dla innego urządzenia</button><button class="btn dang" data-act="syOdl">Odłącz to urządzenie</button></div>`
  :`<p class="mut">Wklej kod synchronizacji z urządzenia, na którym masz to już włączone.</p><input class="inp" id="syk" aria-label="Kod synchronizacji" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="NS1.…"><div class="row"><button class="btn pri" data-act="syPol">Połącz</button>${i.tel?'':`<button class="btn" data-act="syNowe">Włączam po raz pierwszy</button>`}</div>
  ${SF&&!i.tel?`<div class="form"><div class="fr"><label for="syr">Repozytorium</label><input class="inp" id="syr" autocomplete="off" spellcheck="false" placeholder="twoja-nazwa/postepy"></div><div class="fr"><label for="syt">Token GitHub</label><input class="inp" id="syt" type="password" autocomplete="off"></div><button class="btn pri" data-act="syUtw">Włącz</button></div>`:''}`}</section>`}
const syRob=async(f,ok)=>{toast('Łączę…');try{const r=await f();if(r&&r.blad)throw new Error(r.blad);toast(ok);if(r&&r.zmiana)setTimeout(()=>location.reload(),700);else render(true)}catch(e){toast(e.message.replace(/^Error invoking.*?Error: /,''))}};
function vSet(){CTX={};const i=N.info();return`<div class="page"><h1>Ustawienia</h1><section class="card pad"><h3>Twoje dane</h3><p>${i.tel?'Postępy zapisują się od razu.':'Postępy zapisują się od razu w pliku na tym komputerze. Raz dziennie program robi kopię i trzyma 7 ostatnich.'}</p><p class="mut small">${esc(i.db)}</p><div class="row"><button class="btn" data-act="save">${ic('download')}Zapisz kopię</button><button class="btn" data-act="load">${ic('upload')}Wczytaj kopię</button>${i.tel?'':`<button class="btn" data-act="folder">${ic('folder-open')}Otwórz folder</button>`}</div></section>
${syncBox(i)}${i.tel?'<section class="card pad" id="off"></section>':''}
${!i.lic?'':`<section class="card pad"><h3>Licencja</h3><p>${i.lic.imie?esc(i.lic.imie)+', ':''}${i.lic.do?'ważna do '+i.lic.do.split('-').reverse().join('.'):'bezterminowa'}</p><p class="mut small">Kod komputera: ${esc(i.lic.kod)}</p></section>`}
  <section class="card pad"><h3>Wielkość tekstu</h3><div class="pick">${[[.92,'Mniejszy'],[1,'Zwykły'],[1.12,'Większy'],[1.25,'Duży']].map(([v,t])=>`<button class="pk ${(KV.fs||1)===v?'sel':''}" data-act="fs" data-v="${v}">${t}</button>`).join('')}</div></section>
  <section class="card pad"><h3>Zacznij od nowa</h3><p class="mut">Usuwa statusy, wyniki, notatki i plan. Przedtem zapisz kopię.</p><button class="btn dang" data-act="wipe">${ic('trash-2')}Wyczyść postępy</button></section>
  <section class="card pad"><h3>O programie</h3><p class="mut">Wersja ${esc(i.ver)}, materiały z ${fmtDay(D.built,{day:'numeric',month:'long',year:'numeric'})}. Zadania z arkuszy CKE są pokazane jako wycinki oryginalnych plików. Pytania z etykietą „autorskie” nie pochodzą z CKE.</p></section></div>`}
/* ---------- wyszukiwarka ---------- */
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l');
const SIDX=D.topics.map(t=>({t,a:plain(t.t),b:plain(t.skills.join(' ')+' '+t.rem.join(' ')+' '+t.md)}));
function search(){modal(`<input class="inp" id="sq" placeholder="Temat, pojęcie, lektura…"><div class="list" id="sr"></div>`,'find');const q=$('#sq'),r=$('#sr');
  const f=()=>{const w=plain(q.value).split(/\s+/).filter(Boolean);const l=!w.length?[]:SIDX.map(x=>({x,s:w.every(k=>x.a.includes(k))?2:w.every(k=>(x.a+' '+x.b).includes(k))?1:0})).filter(x=>x.s).sort((a,b)=>b.s-a.s).slice(0,12);
    r.innerHTML=l.map(({x},i)=>`<a class="li ${i?'':'cur'}" href="#/t/${x.t.id}" data-act="closeModal">${stBadge(x.t.id)}<span class="grow">${esc(x.t.t)}<small class="mut">${esc(SUB[x.t.sub].name)}</small></span></a>`).join('')||(w.length?'<p class="mut pad">Nic nie znaleziono.</p>':'')};
  q.oninput=f;q.onkeydown=e=>{const c=$('.cur',r);if(e.key==='Enter'&&c){closeModal();location.hash=c.getAttribute('href')}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=e.key==='ArrowDown'?c?.nextElementSibling:c?.previousElementSibling;if(n){c.classList.remove('cur');n.classList.add('cur')}}};q.focus()}
/* ---------- akcje ---------- */
const topicName=id=>TOP[id]?TOP[id].t:'Zadania';
const ACT={
  closeModal,search,
  st:d=>{const s=+d.v;setStatus(d.id,s);render(true);toast(ST[s])},
  jump:d=>$('#'+d.to)?.scrollIntoView({behavior:'smooth',block:'start'}),
  seen:d=>{const h=N.all('SELECT id FROM video WHERE id=?',d.id).length;if(h)N.run('DELETE FROM video WHERE id=?',d.id);else N.run('INSERT INTO video VALUES(?,?)',d.id,Date.now());render(true)},
  quiz:d=>startRun({name:'Sprawdzian: '+topicName(d.id),sub:TOP[d.id].sub,kind:'quiz',ids:TOP[d.id].qz.map((_,i)=>`q:${d.id}:${i}`),back:'#/t/'+d.id}),
  real:d=>startRun({name:topicName(d.id),sub:TOP[d.id].sub,kind:'topic',ids:realOf(TOP[d.id]),back:'#/t/'+d.id}),
  realRnd:d=>startRun({name:topicName(d.id),sub:TOP[d.id].sub,kind:'topic',ids:shuffle(realOf(TOP[d.id])).slice(0,5),back:'#/t/'+d.id}),
  realBad:d=>startRun({name:'Błędy: '+topicName(d.id),sub:TOP[d.id].sub,kind:'fix',ids:realOf(TOP[d.id]).filter(i=>LAST[i]&&!isOk(LAST[i])),back:'#/t/'+d.id}),
  one:d=>{const it=item(d.id);startRun({name:it.own?'Pytanie ćwiczeniowe':`${it.src}, zad. ${it.nr}`,sub:it.sub,ids:[d.id],back:location.hash})},
  runList:d=>startRun({name:d.src,sub:d.sub,kind:'set',ids:Object.keys(D.tasks).filter(i=>D.tasks[i].src===d.src&&D.tasks[i].sub===d.sub),back:'#/s/'+d.sub}),
  secTest:d=>{const T=bySub[d.sub].filter(t=>t.sec===d.sec),r=shuffle(T.flatMap(t=>realOf(t).filter(i=>D.tasks[i].f))).slice(0,14),o=shuffle(T.flatMap(t=>t.qz.map((_,i)=>`q:${t.id}:${i}`))).slice(0,20-r.length);startRun({name:'Test: '+d.sec,sub:d.sub,kind:'section',mode:'test',ids:shuffle([...r,...o]),back:'#/s/'+d.sub})},
  tf:d=>{TF[d.k]=d.k==='n'?+d.v:d.v;if(d.k==='sub')TF.sec='';render(true)},
  mkTest:()=>{const s=SUB[TF.sub],p=pool();startRun({name:'Test: '+(TF.sec||(s?s.name:CAT[TF.sub].name)),sub:s?s.id:subsOf(TF.sub)[0].id,kind:'random',mode:TF.fb,ids:shuffle(p).slice(0,TF.n),back:'#/testy'})},
  sheetGo:d=>{const s=SHEET[d.id],f=()=>startRun({name:s.t,sub:s.sub,kind:'sheet',ref:s.id,mode:'exam',mins:d.free?0:s.mins,ids:s.tasks,back:'#/arkusz/'+s.id});RUN&&!RUN.done&&RUN.kind==='sheet'?ask('Masz niedokończony arkusz. Porzucić go?','Zacznij nowy',f):f()},
  fixAll:()=>startRun({name:'Poprawa błędów',sub:'',kind:'fix',ids:shuffle(wrongItems().map(r=>r.item)).slice(0,20),back:'#/bledy'}),
  fixTopic:d=>startRun({name:'Błędy: '+topicName(d.id),sub:TOP[d.id]?.sub||'',kind:'fix',ids:wrongItems(r=>(r.topic||'-')===d.id).map(r=>r.item),back:'#/bledy'}),
  redoBad:()=>startRun({name:'Poprawa błędów',sub:RUN.sub,kind:'fix',ids:RUN.ids.filter(id=>{const g=grade(id);return g.pts<g.max&&!g.need}),back:RUN.back}),
  openTest:d=>{const r=N.all('SELECT * FROM test WHERE id=?',+d.id)[0];if(PRAK[r.name]){go('#/prak/'+r.name);return}
    let x={};try{x=JSON.parse(r.detail)}catch{}if(!x.ids){toast('Brak szczegółów');return}const f=()=>{RUN={...x,ids:x.ids.filter(i=>item(i)),flags:{},sub:r.sub,done:r.at,used:r.secs,testId:r.id,back:'#/testy'};go('#/wynik')};
    RUN&&!RUN.done&&RUN.ids.length>1?ask('Otwarcie wyniku zamknie niedokończony test. Kontynuować?','Otwórz',()=>{kvDel('run');f()}):f()},
  pickQ:d=>{const a=RUN.a[d.id]||(RUN.a[d.id]={});a.v=+d.v;saveRun();if(RUN.mode==='practice')showAns();else render(true)},
  pickF:d=>{const a=RUN.a[d.id]||(RUN.a[d.id]={}),it=item(d.id);a.v=a.v||[];a.v[+d.i]=a.v[+d.i]===d.v?undefined:d.v;for(let i=0;i<it.f.length;i++)a.v[i]=a.v[i]??'';saveRun();if(RUN.mode==='practice'&&it.f.length===1&&a.v[0])showAns();else render(true)},
  ovr:d=>{const a=RUN.a[d.id];if(!a)return;a.ov=a.ov||[];a.ov[+d.i]=!a.ov[+d.i];commit(d.id,RUN.mode);saveRun();if(RUN.done)updTest();const y=scrollY;render(true);scrollTo(0,y)},
  selfPts:d=>{const a=RUN.a[d.id]||(RUN.a[d.id]={}),first=a.pts===undefined;a.pts=+d.v;const it=item(d.id);if(!RUN.done||first||LAST[d.id]?.pts!==a.pts)addAttempt(d.id,it.topic,it.sub,a.pts,it.pts,a.txt||null,RUN.mode);saveRun();if(RUN.done){updTest();const y=scrollY;render(true)}else render(true)},
  showAns,nextQ,prevQ:()=>{if(RUN.i){RUN.i--;saveRun();render()}},gotoQ:d=>{RUN.i=+d.i;saveRun();render()},
  flagQ:()=>{const i=RUN.ids[RUN.i];RUN.flags[i]=!RUN.flags[i];saveRun();render(true)},
  endAsk:()=>{const l=RUN.ids.filter(i=>!answered(i)).length;l?ask(`Bez odpowiedzi: ${l}. Zakończyć?`,'Zakończ',finishRun):finishRun()},
  leaveRun:()=>{const b=RUN.back||'#/testy';if(RUN.ids.length===1&&RUN.mode==='practice'){RUN=null;kvDel('run')}go(b)},
  seek:d=>{const a=$('.aud audio');a.currentTime=+d.t;a.play()},
  zoom:d=>modal(`<img src="${d.src}" alt="" data-act="closeModal">`,'img'),
  prCard:d=>{PR.c=+d.i;prSave();render()},
  prCheck:()=>{const p=PRAK[PR.id],c=p.cards[PR.c];if(!PR.on&&!PR.used)PR.on=Date.now();c.rows.forEach((r,i)=>{const k=PR.c+'.'+i,m=valMatch(r.a,PR.v[k]);PR.m[k]=m===true});PR.s[PR.c]=1;prSave();render(true)},
  prHide:()=>{delete PR.s[PR.c];PRAK[PR.id].cards[PR.c].rows.forEach((_,i)=>delete PR.m[PR.c+'.'+i]);prSave();render(true)},
  prMark:d=>{PR.m[d.k]=!PR.m[d.k];prSave();render(true)},
  prTimer:()=>{if(PR.on){PR.used=prUsed();PR.on=false}else PR.on=Date.now();prSave();render(true)},
  prReset:()=>ask('Wyczyścić odpowiedzi w tym arkuszu?','Wyczyść',()=>{const id=PR.id;kvDel(prKey(id));PR=null;render()}),
  prEnd:()=>{const p=PRAK[PR.id],t=prTotals(p),L=p.cards.filter((_,i)=>!PR.s[i]).length,f=()=>{PR.used=prUsed();PR.on=false;N.run('INSERT INTO test(kind,sub,name,pts,max,secs,at,detail) VALUES(?,?,?,?,?,?,?,?)','prak','spl-p',p.id,t.ok,t.n,PR.used,Date.now(),JSON.stringify({m:PR.m}));planDone('prak',p.id);prSave();const v=pct(t.ok,t.n);
     modal(`<h3>Wynik: ${v}%</h3><p>${t.ok} z ${t.n} kryteriów, czas ${fmtClock(PR.used)}. ${v>=75?'To powyżej progu 75%.':'Próg to 75%.'}</p><div class="list">${p.cards.map((c,i)=>{const n=c.rows.length,o=c.rows.filter((_,k)=>PR.m[i+'.'+k]).length;return`<div class="li"><span class="grow">${esc(c.t)}</span><b class="num">${o}/${n}</b></div>`}).join('')}</div><p class="mut small">CKE nie podaje wagi kryteriów w procentach, więc wynik jest przybliżony.</p><div class="row end"><button class="btn pri" data-act="closeModal">Dobrze</button></div>`);render(true)};L?ask(`Nie sprawdzono kart: ${L}. Zakończyć mimo to?`,'Zakończ',f):f()},
  prPg:d=>{const b=$('#pscroll'),p=PRAK[PR.id].pages.length;PR.pg=Math.max(0,Math.min(p-1,PR.pg+ +d.d));$$('img',b)[PR.pg].scrollIntoView({behavior:'smooth',block:'start'})},
  prZ:d=>{const z=Math.max(60,Math.min(260,(KV.pz||100)+20*d.d));kv('pz',z);$$('#pscroll img').forEach(i=>i.style.width=z+'%')},
  subTab:d=>{subTab[d.sub]=d.k;render()},
  planCk:d=>{const r=N.all('SELECT * FROM plan WHERE id=?',+d.id)[0];N.run('UPDATE plan SET done=? WHERE id=?',r.done?0:1,r.id);if(r.kind==='topic'){if(!r.done&&ts(r.ref).status<2)setStatus(r.ref,2);else if(r.done&&ts(r.ref).status===2)setStatus(r.ref,1)}render(true)},
  replan:()=>{const r=buildPlan();render(true);toast(`Zaplanowano ${r.rows} ${pl(r.rows,'pozycję','pozycje','pozycji')}`)},
  pm:d=>{const [y,m]=PM.split('-').map(Number);PM=dayStr(new Date(y,m-1+ +d.d,1)).slice(0,7);render(true)},
  planDaySel:d=>{planSel=d.d;render(true)},
  fs:d=>{kv('fs',+d.v);applyFs();render(true)},
  save:async()=>{const r=await N.save();if(r)toast('Kopia zapisana')},folder:()=>N.folder(),
  load:async()=>{const r=await N.load();if(r==='zly')toast('To nie jest kopia programu NAUKA');else if(r)location.reload()},
  syNowe:()=>{SF=1;render(true)},syPol:()=>syRob(()=>N.syncPolacz($('#syk').value),'Połączone. Postępy są zgrane.'),syUtw:()=>syRob(()=>N.syncUtworz($('#syr').value,$('#syt').value),'Włączone'),
  syTeraz:()=>syRob(()=>N.syncTeraz(),'Zgrane'),syOdl:()=>ask('Odłączyć to urządzenie? Postępy na nim zostaną, ale przestaną się zgrywać.','Odłącz',()=>{N.syncRozlacz();render(true)}),
  syKod:()=>{modal(`<h3>Kod synchronizacji</h3><p class="mut">Wklej go w Ustawieniach na drugim urządzeniu. Daje pełny dostęp do Twoich postępów, więc nie dawaj go znajomym.</p><textarea class="inp area" id="syc" readonly>${esc(N.syncStan().kod)}</textarea><div class="row end"><button class="btn" data-act="closeModal">Zamknij</button><button class="btn pri" data-act="syKop">Kopiuj</button></div>`)},
  syKop:()=>{$('#syc').select();document.execCommand('copy');toast('Skopiowano')},
  wipe:()=>ask(N.syncStan().on?'Usunąć wszystkie postępy, także na pozostałych połączonych urządzeniach? Tego nie da się cofnąć.':'Usunąć wszystkie postępy? Tego nie da się cofnąć.','Usuń postępy',()=>{N.tx(['topic','attempt','test','act','plan','video','kv'].map(t=>['DELETE FROM '+t,[]]));CTX={};location.hash='#/';location.reload()}),
};
document.addEventListener('click',e=>{
  const x=e.target.closest('[data-ext]');if(x){e.preventDefault();N.ext(x.dataset.ext);return}
  const p=e.target.closest('[data-pdf]');if(p){e.preventDefault();if(!N.pdf(p.dataset.pdf,p.dataset.pg))toast('Brak pliku w folderze materialy');return}
  const a=e.target.closest('[data-act]');if(a&&!a.disabled){if(a.tagName!=='A')e.preventDefault();const f=ACT[a.dataset.act];if(f)f(a.dataset);else console.error('brak akcji',a.dataset.act)}
  else if(e.target.id==='modal')closeModal()});
document.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(d.note){const s=ts(d.note);s.note=t.value;saveT(d.note)}
  if(d.inp){const a=RUN.a[d.inp]||(RUN.a[d.inp]={});a.v=a.v||item(d.inp).f.map(()=>'');a.v[+d.i]=t.value;saveRun()}
  if(d.txt){const a=RUN.a[d.txt]||(RUN.a[d.txt]={});a.txt=t.value;saveRun()}
  if(d.prak){if(!PR.on&&!PR.used)PR.on=Date.now();PR.v[d.prak]=t.value;prSave()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,re=()=>{buildPlan();render(true)},num=v=>Math.max(0,Math.min(900,parseInt(v)||0));
  if(d.tf){TF[d.tf]=t.value;render(true)}
  if(d.week){const c=planCfg();c.week[+d.week]=num(t.value);kv('plan',c);re()}
  if(d.daycap){const c=planCfg();c.days={...(c.days||{}),[d.daycap]:num(t.value)};kv('plan',c);re()}
  if(d.exd&&t.value){const o=KV.exams||{};o[d.exd]={...(o[d.exd]||{}),date:t.value};kv('exams',o);re()}
  if(d.exon){const o=KV.exams||{};o[d.exon]={...(o[d.exon]||{}),on:t.checked};kv('exams',o);re()}});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();search();return}
  if(e.key==='Escape'){closeModal();return}
  if($('#modal').className==='on')return;const ed=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  if(location.hash==='#/run'&&RUN&&!RUN.done){const id=RUN.ids[RUN.i],it=item(id),k='abcd'.indexOf(e.key.toLowerCase());
    if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'&&e.target.tagName!=='BUTTON'){e.preventDefault();RUN.mode==='practice'?showAns():(RUN.i<RUN.ids.length-1&&nextQ())}
    else if(!ed&&k>=0&&!e.ctrlKey){const sh=(RUN.a[id]||{}).shown;if(sh)return;if(it.own)ACT.pickQ({id,v:RUN.perm[id][k]});else if(it.f&&it.f.length===1&&it.f[0].o&&it.f[0].o.includes('ABCD'[k]))ACT.pickF({id,i:0,v:'ABCD'[k]})}
    else if(!ed&&e.key==='ArrowLeft')ACT.prevQ();else if(!ed&&e.key==='ArrowRight'&&RUN.i<RUN.ids.length-1)nextQ()}});
/* ---------- router ---------- */
const applyFs=()=>document.documentElement.style.setProperty('--fs',KV.fs||1);
let lastHash='';
function render(keep){
  tick();const h=(location.hash||'#/').slice(2).split('/'),m=$('#main'),y=m.scrollTop,cy=$('.cards')?.scrollTop,py=$('#pscroll')?.scrollTop;
  if(h[0]==='prak'&&h[2]!==undefined&&PRAK[h[1]]){prLoad(h[1]);PR.c=+h[2];prSave();history.replaceState(null,'','#/prak/'+h[1]);h.length=2}
  const V={'':vHome,s:vSub,t:vTopic,plan:vPlan,testy:vTests,arkusze:vSheets,arkusz:vSheet,bledy:vErr,staty:vStats,zrodla:vSources,ustawienia:vSet,run:vRun,wynik:vResult,prak:vPrak}[h[0]]||vHome;
  m.classList.toggle('noanim',!!keep);const html=V(decodeURIComponent(h[1]||''));if(html==='')return;const oa=$('.aud audio',m),gra=oa&&!oa.paused;m.innerHTML=html;const na=$('.aud audio',m);if(oa&&na&&oa.dataset.s===na.dataset.s){na.replaceWith(oa);if(gra)oa.play().catch(()=>{})} // nagranie gra dalej po zaznaczeniu odpowiedzi
  side();fillLazy();
  const ps=$('#pscroll');if(ps){const im=$$('img',ps);let first=true;ps.onscroll=()=>{const r=ps.getBoundingClientRect().top+80;let k=0;im.forEach((x,i)=>{if(x.getBoundingClientRect().top<r)k=i});if(k!==PR.pg){PR.pg=k}$('#pgn').textContent=`Strona ${k+1} z ${im.length}`};
    if(py!==undefined&&lastHash===location.hash)ps.scrollTop=py;else if(PR.pg)im[PR.pg]?.scrollIntoView()}
  if(keep){m.scrollTop=y;const c=$('.cards');if(c&&cy!==undefined)c.scrollTop=cy}else m.scrollTop=0;
  lastHash=location.hash;const f=$('.fields .inp:not([disabled])');if(f&&h[0]==='run')f.focus()}
addEventListener('hashchange',()=>render());
applyFs();render();
