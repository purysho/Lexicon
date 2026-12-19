const CACHE='lexicon-v1.0.0';
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(async c=>{ const list=['./','./index.html','./manifest.webmanifest','./icons/icon.svg'];
  for(const u of list){ try{ await c.add(u);}catch{} }
  // cache built assets discovered via index
  try{ const r=await fetch('./index.html'); const t=await r.text(); const m=[...t.matchAll(/(?:src|href)="([^"]+)"/g)].map(x=>x[1]).filter(Boolean);
    await Promise.all(m.map(async u=>{ try{ await c.add(new URL(u,self.registration.scope).href);}catch{} })); }catch{}
  await self.skipWaiting(); })); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('lexicon-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{ const url=new URL(e.request.url); if(url.origin!==self.location.origin) return; if(e.request.method!=='GET') return;
  e.respondWith(fetch(e.request).then(r=>{ const c=r.clone(); caches.open(CACHE).then(cache=>cache.put(e.request,c)).catch(()=>{}); return r; }).catch(()=>caches.match(e.request))); });
