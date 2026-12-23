// Обновляем управление один раз при установке, не прерывая текущую партию.
const prefix='nikita-tochka-',cacheName=prefix+'b50adf26e282-touch'
const home=self.registration.scope,manifest=home+'manifest.webmanifest'
const css=".touch button,.touch #death{touch-action:manipulation}\n"
const controls="// Некоторые мобильные браузеры увеличивают страницу даже при touch-action: none.\n// Игровое поле и кнопки боя уже получают действия через pointerdown / pointerup.\nif(mobile){\n let startTap=null,lastTap=null\n const clearTaps=()=>{startTap=lastTap=null}\n const near=(a,b,r)=>hypot(a.clientX-b.clientX,a.clientY-b.clientY)<=r\n document.addEventListener('touchstart',e=>{\n  if(e.touches.length!==1){clearTaps();return}\n  startTap=e.touches[0]\n },{passive:true,capture:true})\n document.addEventListener('touchmove',e=>{\n  if(startTap&&!near(startTap,e.touches[0],12))clearTaps()\n },{passive:true,capture:true})\n document.addEventListener('touchcancel',clearTaps,{passive:true,capture:true})\n document.addEventListener('touchend',e=>{\n  const t=e.changedTouches[0],now=e.timeStamp\n  const tap=startTap&&!e.touches.length&&t&&t.identifier===startTap.identifier&&near(startTap,t,12)\n  const repeated=tap&&lastTap&&now-lastTap.time<450&&near(lastTap,t,48)\n  startTap=null\n  lastTap=tap?{time:now,clientX:t.clientX,clientY:t.clientY}:null\n  if(!e.cancelable)return\n  if(e.target===cv||e.target.closest('#pads')){e.preventDefault();return}\n  if(!repeated)return\n  e.preventDefault()\n  // Отмена жеста убирает и обычный щелчок. Возвращаем ровно одно нажатие.\n  const button=e.target.closest('button,#death')\n  if(button?.contains(document.elementFromPoint(t.clientX,t.clientY)))button.click()\n },{passive:false,capture:true})\n document.addEventListener('dblclick',e=>e.preventDefault(),{capture:true})\n addEventListener('blur',clearTaps)\n}\n\n"

async function updateGame(response){
 if(!response.ok)throw Error('Не удалось получить игру')
 const file=await response.blob()
 const a=15161,b=27206984
 // Позиции в байтах относятся только к прошлой версии. Проверяем оба места.
 if(file.size===27221297&&await file.slice(a,a+css.length).text()===css){
  return new Response(file,{headers:{'Content-Type':'text/html; charset=utf-8'}})
 }
 if(file.size!==27219557||
    !((await file.slice(a,a+80).text()).startsWith('#world{inset:0'))||
    !((await file.slice(b,b+80).text()).startsWith('// У каждого пальца своё'))){
  throw Error('Другая версия страницы')
 }
 const next=new Blob([file.slice(0,a),css,file.slice(a,b),controls,file.slice(b)])
 const headers=new Headers(response.headers)
 for(const name of ['Content-Encoding','Content-Length','ETag','Last-Modified'])headers.delete(name)
 headers.set('Content-Type','text/html; charset=utf-8')
 return new Response(next,{headers})
}

self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  const old=await caches.match(home,{cacheName:prefix+'5508f4deae6f'})
  const page=await (old?updateGame(old).catch(()=>null):null)||
             await updateGame(await fetch(home,{cache:'reload'}))
  await Promise.all([cache.put(home,page),cache.add(new Request(manifest,{cache:'reload'}))])
  await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  await self.clients.claim()
  await caches.delete(prefix+'5508f4deae6f')
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url)
 url.search=''
 if(request.method!=='GET'||![home,home+'index.html',manifest].includes(url.href))return
 const key=url.href===manifest?manifest:home
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const saved=await cache.match(key)
  if(saved)return saved
  const response=await fetch(request)
  return key===home&&response.ok?updateGame(response):response
 })())
})
