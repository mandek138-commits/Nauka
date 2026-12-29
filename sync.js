// Zgrywanie postępów między urządzeniami. Wspólne dla komputera (main.js) i telefonu.
// Stan leży zaszyfrowany (AES-GCM) w prywatnym repozytorium GitHub. Łączenie trójstronne: wspólna baza (tabela sync) + zmiany z obu stron.
(function(G){
const te=new TextEncoder(),td=new TextDecoder(),PLIK='postepy.bin',API='https://api.github.com';
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const ub64=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const strum=async(u,S,t)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new S(t))).arrayBuffer());
const T={topic:['id'],attempt:['item','at'],test:['at'],act:['day','sub','topic'],video:['id']};
const COL={topic:['id','status','last','secs','note','done_at'],attempt:['item','topic','sub','pts','max','ans','mode','at'],test:['kind','sub','name','pts','max','secs','at','detail'],act:['day','sub','topic','secs'],plan:['day','sub','kind','ref','title','min','done','ord'],video:['id','at']};
const LOKALNE=k=>k==='fs'; // wielkość tekstu zostaje osobna dla każdego urządzenia
const kan=s=>{const o={};for(const k in s)o[k]=s[k]&&typeof s[k]==='object'&&!Array.isArray(s[k])?Object.fromEntries(Object.keys(s[k]).sort().map(x=>[x,s[k][x]])):s[k];return o}; // stała kolejność, żeby porównanie tekstu było pewne
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function czytaj(db){const s={v:1};
  for(const t in T){s[t]={};for(const r of db.all(`SELECT ${COL[t].join(',')} FROM ${t}`)){const o=COL[t].map(c=>r[c]??null);s[t][T[t].map(c=>r[c]).join('|')]=o}}
  s.plan=db.all(`SELECT ${COL.plan.join(',')} FROM plan ORDER BY day,ord,id`).map(r=>COL.plan.map(c=>r[c]??null));
  s.kv={};for(const r of db.all('SELECT k,v FROM kv ORDER BY k'))if(!LOKALNE(r.k))s.kv[r.k]=r.v;
  return kan(s)}
function zapisz(db,s,baza,stary){const L=[];
  for(const t in T){const q=T[t].map(c=>c+'=?').join(' AND '),ix=T[t].map(c=>COL[t].indexOf(c));
    for(const k in stary[t])if(!s[t][k])L.push([`DELETE FROM ${t} WHERE ${q}`,ix.map(i=>stary[t][k][i])]);
    for(const k in s[t]){const n=s[t][k],o=stary[t][k];if(o&&eq(o,n))continue;
      if(o)L.push([`UPDATE ${t} SET ${COL[t].map(c=>c+'=?').join(',')} WHERE ${q}`,[...n,...ix.map(i=>n[i])]]);
      else L.push([`INSERT INTO ${t}(${COL[t].join(',')}) VALUES(${COL[t].map(()=>'?').join(',')})`,n])}}
  if(!eq(s.plan,stary.plan)){L.push(['DELETE FROM plan',[]]);for(const r of s.plan)L.push([`INSERT INTO plan(${COL.plan.join(',')}) VALUES(${COL.plan.map(()=>'?').join(',')})`,r])}
  for(const k in stary.kv)if(!(k in s.kv))L.push(['DELETE FROM kv WHERE k=?',[k]]);
  for(const k in s.kv)if(s.kv[k]!==stary.kv[k])L.push(['INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',[k,s.kv[k]]]);
  L.push(["INSERT INTO sync(k,v) VALUES('baza',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",[JSON.stringify(baza)]]);
  db.tx(L)}
// B wspólna baza (null przy pierwszym połączeniu), L tutaj, R w chmurze
function polacz(B,L,R){const pierw=!B,O={v:1,topic:0,attempt:0,test:0,act:0,video:0,plan:0,kv:0};B=B||{topic:{},attempt:{},test:{},act:{},video:{},plan:[],kv:{}};
  const mapa=(b,l,r,konflikt)=>{const o={};for(const k of new Set([...Object.keys(r),...Object.keys(l)])){const x=b[k],y=l[k],z=r[k];
      if(eq(y,z)||eq(x,y)){if(z!==undefined)o[k]=z}       // tu bez zmian: bierz chmurę
      else if(eq(x,z)){if(y!==undefined)o[k]=y}            // zmiana tylko tutaj
      else if(y===undefined||z===undefined)o[k]=y??z       // jedna strona usunęła, druga zmieniła: zostaw
      else o[k]=konflikt(x,y,z)}return o};
  O.topic=mapa(B.topic,L.topic,R.topic,(x,y,z)=>{const n=(z[2]||0)>=(y[2]||0)?[...z]:[...y],xs=x?x[3]||0:0,xn=x?x[4]||'':'',a=y[4]||'',c=z[4]||'';
    n[3]=x?Math.max(0,(y[3]||0)+(z[3]||0)-xs):Math.max(y[3]||0,z[3]||0)+Math.min(y[3]||0,z[3]||0);
    n[4]=a===c||c===xn&&!pierw||!c?a:a===xn||!a?c:c.includes(a)?c:a.includes(c)?a:c+'\n\n'+a;return n});
  O.act=mapa(B.act,L.act,R.act,(x,y,z)=>{const n=[...z];n[3]=Math.max(0,(y[3]||0)+(z[3]||0)-(x?x[3]||0:0));return n});
  O.attempt=mapa(B.attempt,L.attempt,R.attempt,(x,y,z)=>y);O.test=mapa(B.test,L.test,R.test,(x,y,z)=>y);
  O.video=mapa(B.video,L.video,R.video,(x,y,z)=>(y[1]||0)>(z[1]||0)?y:z);
  O.kv=mapa(B.kv,L.kv,R.kv,(x,y,z)=>pierw?z:y);
  if(eq(L.plan,R.plan)||eq(B.plan,L.plan)||(pierw&&R.plan.length))O.plan=R.plan;else if(eq(B.plan,R.plan))O.plan=L.plan;
  else{const d=new Set(R.plan.filter(r=>r[6]).map(r=>r.slice(1,4).join('|')));O.plan=L.plan.map(r=>{const n=[...r];if(d.has(r.slice(1,4).join('|')))n[6]=1;return n})} // oba zmienione: układ stąd, odhaczenia z obu
  return kan(O)}
/* ---------- kod synchronizacji ---------- */
const naKod=c=>'NS1.'+b64(te.encode(JSON.stringify(c))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
function zKodu(k){try{const m=/NS1\.([\w-]+)/.exec(String(k).replace(/\s/g,''));const c=JSON.parse(td.decode(ub64(m[1].replace(/-/g,'+').replace(/_/g,'/'))));if(/^[\w.-]+\/[\w.-]+$/.test(c.r)&&c.t&&c.k)return c}catch{}return null}
const E=(m,x={})=>Object.assign(new Error(m),x);
function klient(c,fetch_){const f=fetch_||((...a)=>fetch(...a)),U=`${API}/repos/${c.r}`;let key;
  const K=async()=>key||(key=await crypto.subtle.importKey('raw',ub64(c.k),'AES-GCM',false,['encrypt','decrypt']));
  const go=async(u,o={})=>{let r;try{r=await f(u,{cache:'no-store',...o,headers:{Authorization:'Bearer '+c.t,Accept:'application/vnd.github+json',...(o.body?{'Content-Type':'application/json'}:{})}})}catch{throw E('Brak internetu.',{offline:true})}
    if(r.status===401)throw E('GitHub odrzucił token. Mógł wygasnąć, zrób nowy.');
    if(r.status===403||r.status===429)throw E('GitHub chwilowo odmówił. Spróbuję ponownie później albo token nie ma prawa zapisu.');return r};
  return{
    sprawdz:async()=>{const r=await go(U);if(!r.ok)throw E('Nie widzę repozytorium '+c.r+'. Sprawdź nazwę i uprawnienia tokenu.');const j=await r.json();if(!j.private)throw E('To repozytorium jest publiczne. Postępy trzymaj w prywatnym.');return true},
    pobierz:async()=>{const r=await go(`${U}/contents/${PLIK}`);if(r.status===404)return{sha:null,s:null};if(!r.ok)throw E('Błąd GitHub '+r.status);const j=await r.json();
      let t=j.content;if(!t||j.encoding==='none'){const q=await go(`${U}/git/blobs/${j.sha}`);if(!q.ok)throw E('Błąd GitHub '+q.status);t=(await q.json()).content}
      const u=ub64(t);try{const p=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},await K(),u.subarray(12)));return{sha:j.sha,s:JSON.parse(td.decode(await strum(p,DecompressionStream,'gzip')))}}
      catch{throw E('Nie mogę odczytać postępów. Kod synchronizacji jest z innego zestawu.')}},
    wyslij:async(s,sha)=>{const iv=crypto.getRandomValues(new Uint8Array(12)),z=await strum(te.encode(JSON.stringify(s)),CompressionStream,'gzip'),e=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await K(),z)),u=new Uint8Array(12+e.length);u.set(iv);u.set(e,12);
      const body=JSON.stringify({message:'postępy',content:b64(u),...(sha?{sha}:{})});
      const r=await go(`${U}/contents/${PLIK}`,{method:'PUT',body,...(body.length<60000?{keepalive:true}:{})});
      if(r.status===409||r.status===422)return null;if(!r.ok)throw E('Nie mogę zapisać na GitHub ('+r.status+').');return(await r.json()).content.sha}}}
/* ---------- zgrywanie ---------- */
function Sync(db,o={}){ // db: all, run, tx ; o.fetch do testów
  db.run('CREATE TABLE IF NOT EXISTS sync(k TEXT PRIMARY KEY,v TEXT)');
  const g=k=>db.all('SELECT v FROM sync WHERE k=?',k)[0]?.v,p=(k,v)=>db.run('INSERT INTO sync(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v',k,v);
  let trwa=null,blad='';
  const S={
    stan:()=>({on:!!g('kod'),kiedy:+(g('kiedy')||0),blad,kod:g('kod')||''}),
    zmiany:()=>!!g('kod')&&g('baza')!==JSON.stringify(czytaj(db)),
    async utworz(r,t){r=String(r).trim().replace(/^https?:\/\/github\.com\//,'').replace(/\.git$|\/$/g,'');t=String(t).trim();if(!/^[\w.-]+\/[\w.-]+$/.test(r)||!t)throw E('Wpisz repozytorium w postaci nazwa/repozytorium i token.');
      return S.polacz(naKod({r,t,k:b64(crypto.getRandomValues(new Uint8Array(32)))}),true)},
    async polacz(kod,nowe){const c=zKodu(kod);if(!c)throw E('To nie wygląda na kod synchronizacji. Skopiuj go w całości.');const k=klient(c,o.fetch);await k.sprawdz();
      const r=nowe?await k.pobierz().catch(e=>{if(e.offline)throw e;throw E('W tym repozytorium są już postępy z innego urządzenia. Użyj kodu synchronizacji z tamtego urządzenia.')}):await k.pobierz();
      db.tx([["DELETE FROM sync",[]]]);p('kod',naKod(c));void r;return S.zgraj()},
    rozlacz(){db.tx([['DELETE FROM sync',[]]]);blad=''},
    zgraj(){return trwa||(trwa=S._z().then(x=>{blad='';return x},e=>{if(!e.offline)blad=e.message;throw e}).finally(()=>trwa=null))},
    async _z(){const c=zKodu(g('kod')||'');if(!c)return{zmiana:false};const k=klient(c,o.fetch);
      for(let i=0;i<4;i++){const{sha,s:R}=await k.pobierz();const bt=g('baza'),B=bt?JSON.parse(bt):null,L=czytaj(db),M=R?polacz(B,L,R):L;
        if(!R||!eq(M,R)){const n=await k.wyslij(M,sha);if(!n)continue} // ktoś zapisał w międzyczasie: od nowa
        // w czasie wysyłania mogły dojść zmiany: dołóż je na wierzch
        const L2=czytaj(db),K=eq(L2,L)?M:polacz(L,L2,M),zmiana=!eq(K,L2);zapisz(db,K,M,L2);p('kiedy',String(Date.now()));return{zmiana}}
      throw E('Zapis się nie udał, spróbuję ponownie.')}};
  return S}
Object.assign(Sync,{czytaj,polacz,zKodu,naKod});
if(typeof module!=='undefined')module.exports=Sync;else G.Sync=Sync;
})(typeof self!=='undefined'?self:globalThis);
