self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>e.waitUntil(self.registration.showNotification('루오넬 페어',{body:'매칭 요청 또는 응답이 도착했습니다. 동의 여부와 결과를 확인하세요.',icon:'/icon-192.png',tag:'luonel-pair'})))
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{
 const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 for(const page of pages)if(new URL(page.url).origin===location.origin){page.postMessage('match');return page.focus()}
 return self.clients.openWindow('/#member')
})())})
