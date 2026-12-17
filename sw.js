// The document must always be revalidated. Only content-hashed scripts/styles
// may be served cache-first; installed iOS web apps otherwise retain old shells.
const CACHE='fightradar-shell-v38';
const ROOT=new URL('./',self.registration.scope).href;
const isHashed=url=>/\/assets\/[^/]+-[\w-]+\.(?:js|css)$/.test(new URL(url).pathname);
const fresh=request=>fetch(request,{cache:'no-store'});
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  const response=await fresh(ROOT);
  if(!response.ok)throw new Error('FightRadar shell unavailable');
  const html=await response.clone().text();
  const assets=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>new URL(m[1],ROOT).href).filter(url=>url.startsWith(ROOT)&&isHashed(url));
  await Promise.all([...new Set(assets)].map(async url=>{const r=await fresh(url);if(!r.ok)throw new Error('Build asset unavailable');await cache.put(url,r)}));
  await cache.put(ROOT,response);
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('fightradar-shell-')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
 for(const client of await self.clients.matchAll({type:'window'}))client.postMessage({type:'FIGHTRADAR_UPDATE_CHECK'});
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.includes('/api/')||!req.url.startsWith(ROOT))return;
 if(req.mode==='navigate'){
  event.respondWith((async()=>{const cache=await caches.open(CACHE);
   try{const response=await fresh(req);if(response.ok){await cache.put(ROOT,response.clone());return response;}return await cache.match(ROOT)||response;}
   catch{return await cache.match(ROOT)||new Response('FightRadar is offline. Reconnect to update.',{status:503,headers:{'Content-Type':'text/plain'}});}
  })());return;
 }
 if(!['script','style','image','font','manifest'].includes(req.destination))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);
  if(isHashed(req.url)||['image','font'].includes(req.destination)){const saved=await cache.match(req);if(saved)return saved;}
  try{const response=await (isHashed(req.url)?fetch(req):fresh(req));if(response.ok)await cache.put(req,response.clone());return response;}
  catch{return await cache.match(req)||new Response('',{status:503});}
 })());
});
