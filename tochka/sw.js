const prefix='nikita-tochka-',cacheName=prefix+'5508f4deae6f'
const home=self.registration.scope,manifest=home+'manifest.webmanifest'
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll([home,manifest].map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const names=await caches.keys()
  await Promise.all(names.filter(n=>n.startsWith(prefix)&&n!==cacheName).map(n=>caches.delete(n)))
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 url.search=''
 if(req.method!=='GET'||![home,home+'index.html',manifest].includes(url.href))return
 const key=url.href===manifest?manifest:home
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  try{
   const response=await fetch(req,{signal:AbortSignal.timeout(4500)})
   if(response.ok){
    await cache.put(key,response.clone()).catch(()=>{})
    return response
   }
   return await cache.match(key)||response
  }catch{
   return await cache.match(key)||Response.error()
  }
 })())
})
