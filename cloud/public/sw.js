// Offline shell: the app's own files come from the cache; posters and fonts are kept once fetched.
// GitHub and TMDB API calls always go to the network.
const V = 'fd-0de97ff690d2';
const SHELL = ["/", "/config.js", "/i18n.js", "/brand.js", "/store.js", "/posters.js", "/fxcal.js", "/focus.js", "/diary.js", "/fxlb.js", "/play.js", "/statistics.js", "/wrapped.js", "/share.js", "/fxlist.js", "/cloudsync.js", "/content-editor.js", "/nav.js", "/catalog.js", "/atlas.js", "/geography.js", "/programmes.js", "/recommender.js", "/recommendations.js", "/personal.js", "/first-take.js", "/friends.js", "/search.js", "/discuss.js", "/rooms.js", "/clubs.js", "/home.js", "/in-focus.js", "/home-editor.js", "/lists.js", "/popular.js", "/admin.js", "/editorial.js", "/invites.js", "/news.js", "/planmap.js", "/discover.js", "/filmpage.js", "/planner.js", "/avatar.js", "/account.js", "/cloud.js", "/theme.js", "/focus.css", "/app.css", "/sample-plan.json", "/manifest.webmanifest", "/icon.svg", "/icon32.png", "/apple-touch-icon.png", "/icon192.png", "/icon512.png", "/maskable512.png", "/fonts/archivo-latin-ext-standard-italic.woff2", "/fonts/archivo-latin-ext-standard-normal.woff2", "/fonts/archivo-latin-standard-italic.woff2", "/fonts/archivo-latin-standard-normal.woff2", "/fonts/cormorant-garamond-latin-ext-wght-normal.woff2", "/fonts/cormorant-garamond-latin-wght-normal.woff2"];
// fetch past the browser's HTTP cache, so a new version never stores a file from the previous one
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, {cache: 'reload'})))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('fd-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (u.pathname.startsWith('/api/')) return;
    if (req.mode === 'navigate') {
      e.respondWith(fetch(req).catch(() => caches.open(V).then(c => c.match('/')).then(hit => hit ? new Response(hit.body, {status: 200, headers: hit.headers}) : Response.error())));
      return;
    }
    if (u.pathname.startsWith('/catalog/')) {
      e.respondWith(caches.open('fx-catalog').then(async c => {
        const hit = await c.match(req, {ignoreSearch: true});
        // Use the current catalogue on the very first visit after an editorial update.
        // Conditional GETs avoid downloading an unchanged catalogue twice.
        try {
          const r = await fetch(req, {cache:'no-cache'});
          if (!r.ok || !/json/.test(r.headers.get('content-type') || '')) return hit || r;
          e.waitUntil(c.put(req,r.clone()).catch(()=>{}));
          return r;
        } catch (err) { return hit || Response.error(); }
      }));
      return;
    }
    e.respondWith(caches.open(V).then(c => c.match(req, {ignoreSearch: true}).then(hit => hit || fetch(req))));
    return;
  }
  if (u.host === 'image.tmdb.org' || u.host === 'fonts.googleapis.com' || u.host === 'fonts.gstatic.com') {
    if (req.mode === 'cors' && u.host === 'image.tmdb.org') return;
    e.respondWith(caches.open('fx-media').then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }
      catch (err) { return Response.error(); }
    }));
  }
});
