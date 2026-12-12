const CACHE='lilac-v4-original-png-shell';
const CORE=['./','./index.html','./src/main.js','./src/styles/app.css','./manifest.webmanifest','https://d2ol7oe51mr4n9.cloudfront.net/user_2vR3FxtTzyiiAnM7ZLJ4IYa6iHq/20ce028f-5873-4a2a-a64a-ac6b9d887a0a.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return r})))})