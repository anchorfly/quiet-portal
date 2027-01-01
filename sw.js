// A changed page generates a new worker. Keep the last usable page during upgrades.
const version='127da7ab5de6878f'
const base=self.registration.scope
const shell=new URL('index.html',base).href
const pages='quiet-portal-app-v1'
const lifespan=14*86400000
async function refresh(){
 const reply=await fetch(shell+'?build='+version,{cache:'no-store'})
 if(!reply.ok||!reply.headers.get('content-type')?.includes('text/html'))throw Error('page unavailable')
 const html=await reply.text()
 if(!html.includes('id="planBody"')||!html.includes('</html>'))throw Error('incomplete response')
 const headers=new Headers({'Content-Type':'text/html;charset=utf-8','X-Saved-At':String(Date.now()),'X-Release':version})
 const response=new Response(html,{headers})
 await (await caches.open(pages)).put(shell,response.clone())
 return response
}
self.addEventListener('install',event=>event.waitUntil(refresh().then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const r=event.request
 if(r.method!=='GET'||r.mode!=='navigate')return
 const u=new URL(r.url)
 u.search='';u.hash=''
 if(u.href!==base&&u.href!==shell)return
 const found=caches.open(pages).then(cache=>cache.match(shell)).catch(()=>null)
 const stored=found.then(page=>!page||Date.now()-Number(page.headers.get('X-Saved-At'))>=lifespan?refresh().catch(()=>null):null)
 event.waitUntil(stored.then(()=>undefined))
 event.respondWith(found.then(async page=>page||await stored||fetch(r)))
})
