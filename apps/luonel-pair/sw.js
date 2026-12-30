const key='luonel-shell-001'
const staticFiles=['/offline.html','/look.css','/media/pretendard.woff2','/icon-192.png','/icon-512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(staticFiles)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k!==key&&k.startsWith('luonel-shell-'))await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET'||u.search)return
 if(e.request.mode==='navigate')e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')))
 else if(staticFiles.includes(u.pathname))e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
})
