'use strict';
(async()=>{
const E=i=>document.getElementById(i),txt=t=>E('s-txt').textContent=t,czekaj=ms=>new Promise(r=>setTimeout(r,ms));
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),APKA=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const panel=h=>{E('s-in').hidden=!h;E('s-in').innerHTML=h||''};
const blad=(m,b='Spróbuj ponownie')=>{txt(m);panel(`<button class="btn pri lg" id="zn">${b}</button>`);E('zn').onclick=()=>location.reload()};
try{
  if(!('serviceWorker'in navigator)||!window.caches||!crypto.subtle)return txt('Ta przeglądarka nie obsłuży programu. Otwórz stronę w Safari, nie w trybie prywatnym.');
  if(IOS&&!APKA&&!sessionStorage.wprz){txt('Dodaj program do ekranu początkowego, żeby działał jak zwykła aplikacja.');
    await new Promise(ok=>{panel(`<ol class="kroki"><li>Dotknij przycisku <b>Udostępnij</b> (kwadrat ze strzałką w górę). Jeśli go nie widać, dotknij najpierw <b>…</b></li><li>Wybierz <b>Do ekranu początkowego</b> i <b>Dodaj</b></li><li>Otwórz NAUKĘ z nowej ikony i tam wpisz hasło</li></ol><button class="btn" id="wp">Użyj w przeglądarce</button>`);E('wp').onclick=()=>{sessionStorage.wprz=1;ok()}});panel('')}
  txt('Uruchamiam…');
  const rej=navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(e=>{if(!navigator.serviceWorker.controller)throw e});
  if(!navigator.serviceWorker.controller){await rej;await navigator.serviceWorker.ready;for(let i=0;i<50&&!navigator.serviceWorker.controller;i++)await czekaj(100);
    if(!navigator.serviceWorker.controller){if(!sessionStorage.raz){sessionStorage.raz=1;return location.reload()}return blad('Nie udało się uruchomić. Sprawdź internet.')}}
  if(!await Paczki.get('klucz'))await new Promise(ok=>{txt('Wpisz hasło. Wystarczy raz na tym urządzeniu.');
    panel(`<form id="hf"><label for="ha">Hasło</label><input id="ha" class="inp" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false"><p id="hm" class="badc" role="alert"></p><button class="btn pri lg" id="hb">Otwórz</button></form>`);
    E('hf').onsubmit=async e=>{e.preventDefault();const b=E('hb');b.disabled=true;b.textContent='Sprawdzam…';let m='';try{if(await Paczki.haslo(E('ha').value))return ok();m='Hasło się nie zgadza. Sprawdź, czy jest całe.'}catch(x){m='Nie mogę sprawdzić hasła. Do pierwszego uruchomienia potrzebny jest internet.'}E('hm').textContent=m;b.disabled=false;b.textContent='Otwórz'}});
  panel('');
  await Promise.race([Paczki.odswiez().catch(e=>{if(e.haslo)throw e}),czekaj(2500)]);
  const spis=await Paczki.get('spis'),baza=spis.pliki['data/data.js'];
  if(!(await Paczki.mam()).includes(baza)){txt('Pobieram tematy…');try{await Paczki.pobierz(baza)}catch(e){if(!await(await caches.open('tresc')).match(new URL('data/data.js',document.baseURI).href))return blad('Nie mogę pobrać tematów. Sprawdź internet.')}}
  navigator.storage?.persist?.().catch(()=>{});
  /* ---------- baza ---------- */
  const SQL=await initSqlJs({locateFile:f=>f});let db;
  const SCH=`CREATE TABLE IF NOT EXISTS topic(id TEXT PRIMARY KEY,status INTEGER DEFAULT 0,last INTEGER,secs INTEGER DEFAULT 0,note TEXT DEFAULT '',done_at INTEGER);
  CREATE TABLE IF NOT EXISTS attempt(id INTEGER PRIMARY KEY,item TEXT,topic TEXT,sub TEXT,pts REAL,max REAL,ans TEXT,mode TEXT,at INTEGER);CREATE INDEX IF NOT EXISTS ai ON attempt(item,at);
  CREATE TABLE IF NOT EXISTS test(id INTEGER PRIMARY KEY,kind TEXT,sub TEXT,name TEXT,pts REAL,max REAL,secs INTEGER,at INTEGER,detail TEXT);
  CREATE TABLE IF NOT EXISTS act(day TEXT,sub TEXT,topic TEXT,secs INTEGER,PRIMARY KEY(day,sub,topic));
  CREATE TABLE IF NOT EXISTS plan(id INTEGER PRIMARY KEY,day TEXT,sub TEXT,kind TEXT,ref TEXT,title TEXT,min INTEGER,done INTEGER DEFAULT 0,ord INTEGER);
  CREATE TABLE IF NOT EXISTS video(id TEXT PRIMARY KEY,at INTEGER);CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY,v TEXT);CREATE TABLE IF NOT EXISTS sync(k TEXT PRIMARY KEY,v TEXT);`;
  const otworz=u=>{if(u&&u[18]===2){u=u.slice();u[18]=u[19]=1}const d=new SQL.Database(u);d.exec(SCH);return d}; // bajty 18-19: kopia z komputera w trybie WAL
  db=otworz(await Paczki.get('baza'));
  let zegar=0,brudna=false,kolej=Promise.resolve();
  const utrwal=()=>{clearTimeout(zegar);zegar=0;if(!brudna)return kolej;brudna=false;const u=db.export();return kolej=kolej.catch(()=>{}).then(()=>Paczki.set('baza',u)).catch(e=>{brudna=true;console.error(e);if(window.toast)toast('Brak miejsca w telefonie, nie mogę zapisać postępów')})};
  const zm=()=>{brudna=true;if(!zegar)zegar=setTimeout(utrwal,200)},czysc=p=>p.map(x=>x===undefined?null:x);
  const all=(q,...p)=>{const s=db.prepare(q),o=[];try{s.bind(czysc(p));while(s.step())o.push(s.getAsObject())}finally{s.free()}return o};
  const run=(q,...p)=>{db.run(q,czysc(p));zm();return db.exec('SELECT last_insert_rowid()')[0].values[0][0]};
  const tx=l=>{db.exec('BEGIN');try{for(const[q,p]of l)db.run(q,czysc(p));db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}zm()};
  const S=Sync({all,run,tx});let ost=0;
  const zgraj=async()=>{const r=await S.zgraj();ost=Date.now();await utrwal();return r};
  const cicho=()=>zgraj().then(async r=>{if(r.zmiana&&window.render){await utrwal();location.reload()}}).catch(()=>{});
  const otw=u=>{const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';a.click()};
  window.N={all,run,tx,
    info:()=>({tel:true,db:'Postępy są zapisane na tym urządzeniu.',ver:spis.v,mats:[],lic:null}),
    ext:u=>{if(/^https?:\/\//.test(u))otw(u)},
    pdf:(f,pg)=>{const u=window.PDFY&&PDFY[f];if(!u)return false;otw(u+(pg?'#page='+pg:''));return true},folder(){},
    save:async()=>{const d=otworz(db.export());d.exec("PRAGMA secure_delete=ON;DELETE FROM sync;VACUUM");const u=d.export();d.close();const f=new File([u],'nauka-kopia-'+new Date().toISOString().slice(0,10)+'.db',{type:'application/octet-stream'});
      if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]})}catch{return false}return true}
      const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();return true},
    load:()=>new Promise(ok=>{const i=document.createElement('input');i.type='file';i.oncancel=()=>ok(false);i.onchange=async()=>{const f=i.files[0];if(!f)return ok(false);
      try{const u=new Uint8Array(await f.arrayBuffer());if(new TextDecoder().decode(u.subarray(0,15))!=='SQLite format 3')return ok('zly');const n=otworz(u);n.exec('SELECT status FROM topic LIMIT 1');const s=all('SELECT k,v FROM sync');n.run('DELETE FROM sync');for(const r of s)n.run('INSERT INTO sync VALUES(?,?)',[r.k,r.v]);db.close();db=n;brudna=true;await utrwal();ok(true)}catch{ok('zly')}};i.click()}),
    syncStan:()=>S.stan(),syncPolacz:async k=>{const r=await S.polacz(k);await utrwal();return r},syncUtworz:async(r,t)=>{const x=await S.utworz(r,t);await utrwal();return x},syncTeraz:zgraj,syncRozlacz:()=>S.rozlacz()};
  if(S.stan().on){txt('Pobieram postępy…');await Promise.race([zgraj().catch(()=>{}),czekaj(4000)])}
  for(const f of['lib/katex.min.js','lib/icons.js','data/data.js','core.js','planner.js','runner.js','views.js','mobile.js'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=f;s.async=false;s.onload=ok;s.onerror=()=>no(new Error(f));document.head.append(s)});
  E('start').remove();
  document.addEventListener('visibilitychange',()=>{if(document.hidden){utrwal();if(S.zmiany())cicho()}else if(S.stan().on&&Date.now()-ost>15000)cicho()});
  addEventListener('pagehide',()=>utrwal());setInterval(()=>{if(!document.hidden&&S.zmiany())cicho()},30000);
}catch(e){console.error(e);blad(e.haslo?'Hasło zostało zmienione. Wpisz nowe.':'Coś poszło nie tak: '+e.message,e.haslo?'Wpisz hasło':undefined)}
})();
