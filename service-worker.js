/* V9 — ingen privat data eller sessioner caches. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
  let p={};try{p=event.data?.json()||{};}catch{}
  event.waitUntil(self.registration.showNotification(String(p.title||'Dansk-Snerydning ApS').slice(0,120),{
    body:String(p.body||'Åbn appen for at se din rute.').slice(0,400),
    tag:String(p.tag||'vintertjeneste').slice(0,120),
    icon:new URL('icon-192.png',self.registration.scope).href,
    data:{url:self.registration.scope}
  }));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=list.find(c=>c.url.startsWith(self.registration.scope));
    if(client){await client.focus();return;}
    await self.clients.openWindow(self.registration.scope);
  })());
});
