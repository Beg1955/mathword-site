// Fabriqué par generer.bat (calculatrice.cjs) : ne pas modifier.
const VERSION = 'mathword-pages-mxemu9q9';
const MOTEUR = 'mathword-moteur';
const BASE = ['calculatrice.html', 'manifest.json', 'icones/icone-192.png', 'icones/icone-512.png', 'moteur/fiche.js', 'moteur/fiche.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('mathword-pages-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const estMoteur = u => new URL(u).pathname.includes('/moteur/');
async function garder(req, rep) {
  if (!rep || !rep.ok) return;
  const u = new URL(req.url || req);
  if (estMoteur(u.href)) {
    const c = await caches.open(MOTEUR);
    // une seule version de chaque fichier du moteur
    for (const k of await c.keys()) { const v = new URL(k.url); if (v.pathname === u.pathname && v.search !== u.search) await c.delete(k); }
    await c.put(req, rep);
  } else {
    await (await caches.open(VERSION)).put(req, rep);
  }
}
async function chercher(req) {
  return (await caches.match(req)) || (await caches.match(req, { ignoreSearch: true }));
}

self.addEventListener('message', e => {
  const l = (e.data && e.data.garder) || [];
  e.waitUntil(Promise.all(l.map(async u => {
    if (new URL(u).origin !== location.origin || (await caches.match(u))) return;
    try { await garder(u, await fetch(u)); } catch (err) { /* hors ligne : tant pis */ }
  })));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  // vidéos : jamais mises en cache (lourdes, lues par morceaux), toujours demandées au site
  if (new URL(r.url).pathname.includes('/videos/')) return;
  // vérification de version de la page (?mwt=… demandé par la page) : toujours au site, jamais gardée
  if (r.mode !== 'navigate' && new URL(r.url).searchParams.has('mwt')) return;
  if (r.mode === 'navigate' || r.destination === 'document') {
    // le cache de l'hébergeur (WordPress.com) peut servir longtemps une ancienne page à l'adresse simple :
    // on demande la page avec un paramètre unique (?mwt=…), toujours servi à jour, et on la range sous l'adresse simple
    // hors ligne (ou réseau qui ne répond pas en 4 s) : la dernière version gardée s'ouvre tout de suite ;
    // la version du site, si elle arrive plus tard, est gardée pour la prochaine ouverture
    const u = new URL(r.url); u.searchParams.set('mwt', Date.now());
    // page rechargée avec ?mwt=… (page périmée détectée) : rangée et cherchée sous l'adresse simple
    const simple = new URL(r.url); simple.searchParams.delete('mwt'); const cle = simple.href;
    const reseau = fetch(u, { cache: 'no-store' }).then(rep => { if (rep.ok) garder(cle, rep.clone()); return rep; });
    e.waitUntil(reseau.catch(() => {}));
    e.respondWith((async () => {
      const garde = await chercher(cle);
      if (garde && self.navigator && self.navigator.onLine === false) return garde;
      try {
        const rep = await Promise.race([reseau, new Promise((_, ko) => setTimeout(() => ko(new Error('délai')), garde ? 4000 : 30000))]);
        if (rep.ok || !garde) return rep;
        return garde;
      } catch (err) {
        return garde || reseau;
      }
    })());
    return;
  }
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(rep => { garder(r, rep.clone()); return rep; }).catch(() => chercher(r))));
});
