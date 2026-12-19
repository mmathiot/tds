/* Fiches pratiques : fonctionnement hors connexion.
   Réseau d'abord (3 s max) pour toujours avoir la dernière version quand il y a du réseau, sinon copie gardée sur le téléphone. */
const V="fiches-v1",FILES=["./", "index.html", "bilan.html", "refus.html", "trousses.html", "organisme.html", "organismes.js", "inventaire.html", "formations.html", "formations-admin.html", "evacuation.html", "evacuation-admin.html", "controles.html", "materiel.html", "controles-admin.html", "pdf-lib.min.js", "app.js", "manifest.json", "icon-192.png", "icon-512.png", "icon-512-maskable.png", "apple-touch-icon.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:"reload"}))))).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{const r=e.request;if(r.method!=="GET")return;const u=new URL(r.url);if(u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(V);
  const net=fetch(r,{cache:"no-cache"}).then(res=>{if(res&&res.ok)c.put(r,res.clone());return res});
  try{return await Promise.race([net,new Promise((_,j)=>setTimeout(()=>j(new Error("lent")),3000))])}
  catch(_){net.catch(()=>{});const hit=await c.match(r,{ignoreSearch:true});return hit||(r.mode==="navigate"?await c.match("index.html"):Response.error())}})())});
