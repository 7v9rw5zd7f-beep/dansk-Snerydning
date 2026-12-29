/* Dansk-Snerydning V59 — almindelig Web Push med valgfri lokal rutestemme. Ingen privat data/sessioner caches. */
/* V66: cache only the static emergency document, never online app/API/auth responses. */
const DS_EMERGENCY_CACHE='ds-v66-emergency-shell-1';
const dsOfflineURL=()=>new URL('offline.html',self.registration.scope).href;
const dsOfflineCanonical=()=>new URL('offline',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil((async()=>{
  // Cloudflare Pages redirects /offline.html to /offline. Follow that exact redirect only.
  const res=await fetch(dsOfflineURL(),{cache:'reload',credentials:'same-origin',redirect:'follow'});
  if(![dsOfflineURL(),dsOfflineCanonical()].includes(res.url))throw Error('Uventet adresse for nødvisningen.');
  if(!res.ok||!(res.headers.get('content-type')||'').includes('text/html'))throw Error('Nødvisning mangler.');
  const page=await res.text();
  if(!page.includes('DS-V66-EMERGENCY-1')||page.length>250000)throw Error('Forkert nødvisning.');
  const cache=await caches.open(DS_EMERGENCY_CACHE);
  await cache.put(dsOfflineURL(),new Response(page,{status:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-DS-NOEDDRIFT':'66','X-Content-Type-Options':'nosniff'}}));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if((name.startsWith('ds-v64-emergency-shell-')||name.startsWith('ds-v65-emergency-shell-')||name.startsWith('ds-v66-emergency-shell-'))&&name!==DS_EMERGENCY_CACHE)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('message',event=>{
  if(event.data?.type==='ds-v65-offline-version'&&event.ports?.[0])event.ports[0].postMessage({version:65});
});
async function dsEmergencyResponse(){
  const cache=await caches.open(DS_EMERGENCY_CACHE),res=await cache.match(dsOfflineURL());
  return res||new Response('Nødruten er ikke klargjort på enheden. Tilslut internet.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
}
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url),scope=new URL(self.registration.scope);
  // The app tests this exact static-cache endpoint through its actual controlling worker.
  // Never send a success response unless the authenticated version of the static shell is cached.
  if(request.method==='GET'&&u.origin===scope.origin&&u.pathname===new URL('offline.html',scope).pathname&&u.search==='?ds-v66-ready=1'){
    event.respondWith((async()=>{
      try{
        const cache=await caches.open(DS_EMERGENCY_CACHE),res=await cache.match(dsOfflineURL());
        const ready=!!(res?.ok&&res.headers.get('X-DS-NOEDDRIFT')==='66');
        return new Response(JSON.stringify({version:66,ready}),{status:ready?200:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-DS-READY-PROBE':'66'}});
      }catch{return new Response(JSON.stringify({version:66,ready:false}),{status:503,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-DS-READY-PROBE':'66'}});}
    })());return;
  }
  if(request.method!=='GET'||request.mode!=='navigate'||u.origin!==scope.origin||u.search)return;
  if(u.href===dsOfflineURL()||u.href===dsOfflineCanonical()){event.respondWith(dsEmergencyResponse());return;}
  if(u.pathname!==scope.pathname&&u.pathname!==new URL('index.html',scope).pathname)return;
  event.respondWith((async()=>{
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
    try{
      const res=await fetch(request,{signal:controller.signal});
      // Do not replace authorization errors, redirects or other HTTP errors with private-looking content.
      if([502,503,504].includes(res.status))return await dsEmergencyResponse();
      return res;
    }catch{return await dsEmergencyResponse();}finally{clearTimeout(timeout);}
  })());
});
function v59RouteTag(tag){return typeof tag==='string'&&(tag==='ds-v56-test'||/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}-(?:assignment|admin-assignment|reminder)$/i.test(tag));}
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
      const finish=ok=>{if(settled)return;settled=true;clearTimeout(timer);channel.port1.close();resolve(ok);};
      timer=setTimeout(()=>finish(false),750);
      channel.port1.onmessage=e=>finish(initiallyVisible&&e.data?.played===true&&e.data?.visible===true);
      try{client.postMessage({type:'ds-v59-route-sound',tag,deadline},[channel.port2]);}catch{finish(false);}
    });
  }catch{return false;}
}
self.addEventListener('push',event=>{
  let p={};try{p=event.data?.json()||{};}catch{}
  event.waitUntil((async()=>{
    const tag=String(p.tag||'vintertjeneste').slice(0,120);
    // Behold systemlyden som standard. Kun hvis en synlig app har startet stemmen,
    // forsøger vi silent=true. Browseren kan ignorere dette; vis altid notifikationen.
    const playedVisible=await tryRouteSound(tag);
    const options={body:String(p.body||'Åbn appen for at se din rute.').slice(0,400),tag,
      icon:new URL('icon-192.png',self.registration.scope).href,data:{url:self.registration.scope}};
    if(playedVisible)options.silent=true;
    try{await self.registration.showNotification(String(p.title||'Dansk-Snerydning ApS').slice(0,120),options);}
    catch(e){if(!playedVisible)throw e;delete options.silent;await self.registration.showNotification(String(p.title||'Dansk-Snerydning ApS').slice(0,120),options);}
  })());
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
