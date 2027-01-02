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

self.addEventListener('push',e=>{
 let kind='match'
 try{kind=e.data?.json()?.kind||'match'}catch{}
 const inbox=['request','accept','send','test'].includes(kind)
 const body=kind==='test'?'이 기기에서 메시지 알림을 받을 수 있어요.':kind==='request'?'새 대화 요청이 도착했어요.':kind==='accept'?'대화 요청이 수락됐어요.':
  kind==='send'?'새 메시지가 도착했어요.':kind==='room'?'모임에 새 메시지가 도착했어요.':'모임에 매칭 요청 또는 응답이 도착했어요.'
 const target=inbox?'messages':'member'
 e.waitUntil(self.registration.showNotification('루오넬 페어',{body,icon:'/icon-192.png',tag:'luonel-'+target,renotify:true,data:{target}}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const target=e.notification.data?.target==='messages'?'messages':'member'
 e.waitUntil((async()=>{
  const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true})
  for(const page of pages){
   const url=new URL(page.url)
   if(url.origin===self.location.origin&&url.pathname==='/'){
    page.postMessage(target)
    return page.focus()
   }
  }
  return self.clients.openWindow('/#'+target)
 })())
})
