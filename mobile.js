'use strict';
// Dopasowanie do telefonu i tabletu. Ładowane po views.js.
window.PDFY={};Object.values(D.tasks).forEach(t=>{if(t.pdf&&t.url)PDFY[t.pdf]=t.url;});
D.sheets.forEach(s=>{const t=s.tasks.map(i=>D.tasks[i]).find(t=>t&&t.pdf===s.pdf&&t.url)||s.tasks.map(i=>D.tasks[i]).find(t=>t&&t.url);if(t){if(s.pdf)PDFY[s.pdf]=PDFY[s.pdf]||t.url;if(s.kpdf&&t.key)PDFY[s.kpdf]=t.key}});
D.prak.forEach(p=>{if(p.pdf&&p.url)PDFY[p.pdf]=p.url});
D.subjects.forEach(s=>s.sources.forEach(x=>{if(x.f&&x.u)PDFY[x.f]=x.u}));
['touchstart','touchmove','scroll'].forEach(e=>addEventListener(e,()=>lastInput=Date.now(),{passive:true,capture:true}));
{const f=HTMLInputElement.prototype.focus;HTMLInputElement.prototype.focus=function(...a){if(!this.closest('.fields'))f.apply(this,a)}} // bez wyskakującej klawiatury przy każdym zadaniu
const menu=on=>document.body.classList.toggle('menu',on);
function tab(){const h=location.hash||'#/',m=document.body.classList.contains('menu'),bad=wrongItems().length;document.body.classList.toggle('pelny',/^#\/(run|prak\/)/.test(h));
  const T=[['#/','layout-dashboard','Pulpit',h==='#/'],['#/plan','calendar-days','Planer',h==='#/plan'],['#/testy','list-checks','Testy',/^#\/(testy|arkusz)/.test(h)],['#/bledy','rotate-ccw','Błędy',h==='#/bledy']];const on=T.some(t=>t[3]);
  $('#tab').innerHTML=T.map(t=>`<a href="${t[0]}" class="${t[3]&&!m?'on':''}">${ic(t[1])}${t[2]==='Błędy'&&bad?`<i>${bad}</i>`:''}<span>${t[2]}</span></a>`).join('')+`<button id="mn" class="${m||!on?'on':''}" aria-expanded="${m}">${ic('library')}<span>Przedmioty</span></button>`}
$('#tab').addEventListener('click',e=>{if(e.target.closest('#mn')){menu(!document.body.classList.contains('menu'));tab()}else if(e.target.closest('a')){menu(false);setTimeout(tab)}});
$('#side').addEventListener('click',e=>{if(e.target.closest('a,button')){menu(false);setTimeout(tab)}});
addEventListener('hashchange',()=>{menu(false);tab()});
/* praktyka na telefonie: przełącznik arkusz / karty */
let widok='pages';
const naZmiane=()=>{const s=$('#main .split');if(s&&!$('#wid')){const d=document.createElement('div');d.id='wid';d.innerHTML='<button data-w="pages">Arkusz</button><button data-w="cards">Karty do wypełnienia</button>';s.before(d);d.onclick=e=>{const w=e.target.dataset.w;if(w){widok=w;ust()}}}ust();dodajOff()};
const ust=()=>{const s=$('#main .split');if(s){s.dataset.w=widok;$$('#wid button').forEach(b=>b.classList.toggle('on',b.dataset.w===widok))}};
/* nauka bez internetu */
let leci=false;const mb=b=>Math.round(b/1e6);
async function offStan(){const s=await Paczki.get('spis'),m=new Set(await Paczki.mam());return{br:s.paczki.filter(p=>!m.has(p.n)),razem:s.paczki.reduce((a,p)=>a+p.b,0)}}
async function dodajOff(){const e=$('#off');if(!e||e.dataset.ok)return;e.dataset.ok=1;const o=await offStan(),b=o.br.reduce((a,p)=>a+p.b,0);
  e.innerHTML=`<h3>Nauka bez internetu</h3>${b?`<p>Pobrano ${mb(o.razem-b)} z ${mb(o.razem)} MB. Reszta zdjęć zadań i nagrań pobiera się, gdy je otwierasz. Pobierz wszystko, żeby uczyć się bez internetu.</p><div class="bar"><i style="width:${pct(o.razem-b,o.razem)}%"></i></div><button class="btn pri" id="offb" ${leci?'disabled':''}>${ic('download')}${leci?'Pobieram…':`Pobierz wszystko (${mb(b)} MB)`}</button>`:'<p>Wszystko jest pobrane. Tematy, zadania i nagrania działają bez internetu. Filmy i strony nadal go potrzebują.</p>'}`;
  const q=$('#offb');if(q)q.onclick=pobierzOff}
const odOff=()=>{const e=$('#off');if(e){delete e.dataset.ok;dodajOff()}};
async function pobierzOff(){if(leci)return;leci=true;odOff();try{for(const p of(await offStan()).br){await Paczki.pobierz(p.n);odOff()}toast('Gotowe, możesz uczyć się bez internetu')}catch{toast('Pobieranie przerwane. Sprawdź internet i spróbuj ponownie.')}leci=false;odOff()}
/* nagrania: cały plik do pamięci, bo Safari nie odtwarza dźwięku przez warstwę offline */
let AUD={src:'',url:'',p:null};
const wezAud=src=>{if(AUD.src!==src){if(AUD.url)URL.revokeObjectURL(AUD.url);const x=AUD={src,url:'',p:null};x.p=fetch(src).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>x.url=URL.createObjectURL(b)).catch(e=>{if(AUD===x)AUD={src:'',url:'',p:null};throw e})}return AUD.p};
const nagr=()=>$$('#main audio').forEach(a=>{const src=a.getAttribute('src');if(a.dataset.czeka&&!a.nextElementSibling?.matches('small')&&!src){const x=document.createElement('small');x.className='mut';x.textContent='Pobieram nagranie…';a.after(x);AUD.p?.then(()=>x.remove(),()=>x.remove())}if(!src||src.startsWith('blob:')||src.endsWith('?sw'))return;if(AUD.src===src&&AUD.url){a.src=AUD.url;return}
  a.removeAttribute('src');a.load();const i=document.createElement('small');i.className='mut';i.textContent='Pobieram nagranie…';a.dataset.czeka=1;a.after(i);wezAud(src).then(u=>{if(!a.isConnected)return;i.remove();a.onerror=()=>{a.onerror=null;a.src=src+'?sw';a.load()};a.src=u;a.load()},()=>{i.textContent='Nie mogę pobrać nagrania. Sprawdź internet i otwórz zadanie ponownie.'})});
new MutationObserver(()=>{nagr();naZmiane()}).observe($('#main'),{childList:true});
render();tab();
const tab0=side;side=function(){tab0();tab()};
