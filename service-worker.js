/* Dansk-Snerydning V59 */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

function v59RouteTag(tag){
  return typeof tag==='string'&&(tag==='ds-v56-test'||/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}-(?:assignment|admin-assignment|reminder)$/i.test(tag));
}

async function tryRouteSound(tag){
  if(!v59RouteTag(tag)||typeof MessageChannel==='undefined')return false;
  try{
    const clients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(self.registration.scope));
    const client=clients.find(c=>c.focused&&c.visibilityState==='visible')||clients.find(c=>c.visibilityState==='visible')||clients[0];
    if(!client)return false;
    const initiallyVisible=client.visibilityState==='visible';
    const channel=new MessageChannel(),deadline=Date.now()+650;
    return await new Promise(resolve=>{
      let settled=false;let timer;
      const finish=ok=>{
        if(settled)return;
        settled=true;
        clearTimeout(timer);
        channel.port1.close();
        resolve(ok);
      };
      timer=setTimeout(()=>finish(false),750);
      channel.port1.onmessage=e=>finish(initiallyVisible&&e.data?.played===true&&e.data?.visible===true);
      try{
        client.postMessage({type:'ds-v59-route-sound',tag,deadline},[channel.port2]);
      }catch{finish(false);}
    });
  }catch{return false;}
}

self.addEventListener('push',event=>{
  let p={};
  try{p=event.data?.json()||{};}catch{}
  event.waitUntil((async()=>{
    const tag=String(p.tag||'vintertjeneste').slice(0,120);
    const playedVisible=await tryRouteSound(tag);
    const options={
      body:String(p.body||'Åbn appen for at se din rute.').slice(0,400),
      tag,
      icon:new URL('icon-192.png',self.registration.scope).href,
      data:{url:self.registration.scope}
    };
    if(playedVisible)options.silent=true;
    try{
      await self.registration.showNotification(String(p.title||'Dansk-Snerydning ApS').slice(0,120),options);
    }catch(e){
      if(!playedVisible)throw e;
      delete options.silent;
      await self.registration.showNotification(String(p.title||'Dansk-Snerydning ApS').slice(0,120),options);
    }
  })());
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const client=list.find(c=>c.url.startsWith(self.registration.scope));
    if(client){
      await client.focus();
      return;
    }
    await self.clients.openWindow(self.registration.scope);
  })());
});
