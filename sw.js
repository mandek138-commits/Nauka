importScripts('paczki.js');
const SKORUPA='skorupa-be5010ccb8d2',PLIKI=["core.js","ikona-180.png","ikona-192.png","ikona-512.png","index.html","lib/fonts/KaTeX_AMS-Regular.woff2","lib/fonts/KaTeX_Caligraphic-Bold.woff2","lib/fonts/KaTeX_Caligraphic-Regular.woff2","lib/fonts/KaTeX_Fraktur-Bold.woff2","lib/fonts/KaTeX_Fraktur-Regular.woff2","lib/fonts/KaTeX_Main-Bold.woff2","lib/fonts/KaTeX_Main-BoldItalic.woff2","lib/fonts/KaTeX_Main-Italic.woff2","lib/fonts/KaTeX_Main-Regular.woff2","lib/fonts/KaTeX_Math-BoldItalic.woff2","lib/fonts/KaTeX_Math-Italic.woff2","lib/fonts/KaTeX_SansSerif-Bold.woff2","lib/fonts/KaTeX_SansSerif-Italic.woff2","lib/fonts/KaTeX_SansSerif-Regular.woff2","lib/fonts/KaTeX_Script-Regular.woff2","lib/fonts/KaTeX_Size1-Regular.woff2","lib/fonts/KaTeX_Size2-Regular.woff2","lib/fonts/KaTeX_Size3-Regular.woff2","lib/fonts/KaTeX_Size4-Regular.woff2","lib/fonts/KaTeX_Typewriter-Regular.woff2","lib/icons.js","lib/katex.min.css","lib/katex.min.js","manifest.webmanifest","mobile.css","mobile.js","paczki.js","planner.js","runner.js","sql-wasm.js","sql-wasm.wasm","start.js","style.css","sync.js","views.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(SKORUPA).then(c=>Promise.all(PLIKI.map(async p=>{const r=await fetch(p,{cache:'reload'});if(!r.ok)throw new Error(p);await c.put(p,r)}))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('skorupa-')&&x!==SKORUPA).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
async function tresc(rq,p){const c=await caches.open('tresc'),url=self.registration.scope+p,s=await Paczki.get('spis'),n=s&&s.pliki[p];let r=await c.match(url);
  if(n&&(!r||!(await Paczki.mam()).includes(n)))try{await Paczki.pobierz(n);r=await c.match(url)||r}catch(e){}
  if(!r)return new Response('',{status:404});
  const h=/^bytes=(\d*)-(\d*)$/.exec(rq.headers.get('range')||'');if(!h)return r; // Safari wymaga odpowiedzi częściowych dla nagrań
  const b=await r.blob(),a=h[1]?+h[1]:Math.max(0,b.size-+h[2]),z=h[1]&&h[2]?Math.min(+h[2],b.size-1):b.size-1;
  if(a>=b.size)return new Response('',{status:416,headers:{'Content-Range':'bytes */'+b.size}});
  return new Response(b.slice(a,z+1),{status:206,headers:{'Content-Type':r.headers.get('Content-Type'),'Content-Range':`bytes ${a}-${z}/${b.size}`,'Accept-Ranges':'bytes','Content-Length':String(z-a+1)}})}
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
  const p=decodeURIComponent(u.href.slice(self.registration.scope.length).split(/[?#]/)[0]);
  if(p==='meta.json'||p.startsWith('paczki/'))return;
  if(/^(assets|data)\//.test(p)&&!PLIKI.includes(p))return e.respondWith(tresc(e.request,p));
  e.respondWith(caches.open(SKORUPA).then(c=>c.match(p===''?'index.html':p)).then(r=>r||fetch(e.request)))});
