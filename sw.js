const CACHE='ednamoda-v9';
const FILES=['/','/index.html','/styles/tokens.css','/styles/base.css','/styles/components.css','/styles/views.css','/styles/transitions.css','/js/app.js','/js/router.js','/js/store.js','/js/db.js','/js/utils/storage.js','/js/views/render.js','/js/advisor/colorimetry.js','/js/advisor/rules.js','/js/advisor/outfitEngine.js','/js/advisor/provider.js','/js/advisor/safety.js','/js/config.js'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key))))));
// Red primero: así siempre se ve la versión más nueva; la caché solo se usa sin conexión.
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return;event.respondWith(fetch(event.request).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));return response}).catch(()=>caches.match(event.request).then(cached=>cached||caches.match('/index.html'))))});
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
