// Zaszyfrowane paczki z treścią. Używane przez stronę i przez sw.js.
(function(G){
const td=new TextDecoder(),AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',TYP={js:'text/javascript',webp:'image/webp',jpg:'image/jpeg',png:'image/png',mp3:'audio/mpeg'};
let dbp;const idb=()=>dbp||(dbp=new Promise((ok,no)=>{const r=indexedDB.open('nauka',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>{r.result.onclose=()=>dbp=null;ok(r.result)};r.onerror=()=>{dbp=null;no(r.error)}}));
const op=async(m,f)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('k',m),r=f(t.objectStore('k'));t.oncomplete=()=>ok(r.result);t.onerror=t.onabort=()=>no(t.error)})};
const get=k=>op('readonly',s=>s.get(k)),set=(k,v)=>op('readwrite',s=>s.put(v,k)),del=k=>op('readwrite',s=>s.delete(k));
const plik=async(u,o)=>{const r=await fetch(u,o);if(!r.ok)throw new Error('Nie mogę pobrać: '+u+' ('+r.status+')');return r};
const odszyfruj=(key,u)=>crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},key,u.subarray(12));
const spis=async(key,meta)=>JSON.parse(td.decode(await odszyfruj(key,new Uint8Array(await(await plik('paczki/spis.bin?v='+meta.v,{cache:'no-store'})).arrayBuffer()))));
const meta=async()=>(await plik('meta.json',{cache:'no-store'})).json();
async function haslo(h){const m=await meta(),s=[...h.toUpperCase()].filter(c=>AB.includes(c)).join('');
  const b=await crypto.subtle.importKey('raw',new TextEncoder().encode(s),'PBKDF2',false,['deriveKey']);
  const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:Uint8Array.from(atob(m.s),c=>c.charCodeAt(0)),iterations:m.i},b,{name:'AES-GCM',length:256},false,['decrypt']);
  let sp;try{sp=await spis(key,m)}catch(e){if(e.name==='OperationError')return false;throw e}
  await set('klucz',key);await set('spis',sp);return true}
async function odswiez(){const s=await get('spis'),m=await meta();if(s&&s.v===m.v)return false;
  try{await set('spis',await spis(await get('klucz'),m));return true}catch(e){if(e.name!=='OperationError')throw e;await del('klucz');await del('spis');throw Object.assign(new Error('Hasło zostało zmienione.'),{haslo:true})}}
const tr={};
const mam=async()=>(await get('mam'))||[];
let zapisMam=Promise.resolve();
function pobierz(n){return tr[n]||(tr[n]=(async()=>{const key=await get('klucz');if(!key)throw new Error('brak hasła');
  const u=new Uint8Array(await(await plik('paczki/'+n)).arrayBuffer()),p=new Uint8Array(await odszyfruj(key,u)),hl=new DataView(p.buffer).getUint32(0,true),H=JSON.parse(td.decode(p.subarray(4,4+hl))),c=await caches.open('tresc');let o=4+hl;
  const baza=G.registration?G.registration.scope:document.baseURI,W=[];for(const[f,l]of H){W.push([f,o,l]);o+=l}
  for(let i=0;i<W.length;i+=60)await Promise.all(W.slice(i,i+60).map(([f,o,l])=>c.put(new URL(f,baza).href,new Response(p.slice(o,o+l),{headers:{'Content-Type':TYP[f.split('.').pop()]||'application/octet-stream','Content-Length':String(l)}})))); // równolegle: po kolei Safari jest bardzo wolne
  await(zapisMam=zapisMam.then(async()=>{const s=await get('spis'),zyje=new Set(s.paczki.map(x=>x.n)),m=(await mam()).filter(x=>zyje.has(x));if(!m.includes(n))m.push(n);await set('mam',m)}))})().finally(()=>delete tr[n]))}
G.Paczki={get,set,del,haslo,odswiez,pobierz,mam};
})(self);
