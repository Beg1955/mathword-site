/* Calcul dans une fiche d'aide : branche Giac sur la barre de saisie et sur les boutons ▶ des exemples.
   Doit être chargé AVANT giacwasm.js (qui lit window.Module au démarrage). */
(function () {
  'use strict';
  const champ = document.getElementById('saisie');
  const bouton = document.getElementById('calculer');
  const sortie = document.getElementById('resultat');
  let pret = false, enAttente = false, modeAttente = 'calculer';
  // bouton « Tracer » à côté de « Calculer » : trace la saisie dans GeoGebra (nouvel onglet)
  const racine = new URL('../', document.currentScript.src).href;   // dossier qui contient moteur/ et geogebra/
  const boutonTracer = document.createElement('button');
  boutonTracer.id = 'tracer'; boutonTracer.type = 'button'; boutonTracer.textContent = 'Tracer';
  boutonTracer.title = 'Tracer dans GeoGebra (courbe, droite, cercle, plan, figure, graphique statistique…)';
  bouton.after(boutonTracer);

  const message = (t, classe) => { sortie.className = classe || 'message'; sortie.textContent = t; };

  window.Module = {
    print() {}, printErr() {},
    onRuntimeInitialized() {
      try {
        MW.installer(window.Module.cwrap('caseval', 'string', ['string']), window.MW_MACROS_GIAC);
        // programmes personnels définis dans la fiche (écrits par generer.cjs) : définis avant tout calcul d'exemple
        const pf = document.getElementById('programmes-fiche');
        if (pf && MW.programme) {
          for (const p of JSON.parse(pf.textContent)) {
            try { MW.programme(p.nom, p.params, p.corps); } catch (e) { console.warn('programme ' + p.nom + ' : ' + e.message); }
          }
        }
        pret = true;
        if (enAttente) (modeAttente === 'tracer' ? tracer : calculer)();
        else message(document.querySelector('.exemple .tracer') ? 'Prêt : cliquez Tracer à côté d\'un exemple, ou tapez une commande puis Tracer.' : 'Prêt : cliquez ▶ à côté d\'un exemple, ou tapez une commande puis Entrée.');
      } catch (e) {
        message('Le moteur de calcul n\'a pas pu démarrer : ' + e.message, 'erreur');
      }
    },
  };

  // « saisie = résultat », comme dans la fiche Word
  function affichage(saisie, r) {
    // (macros à étapes : la commande telle qu'elle a été tapée, fournie par le moteur)
    let gauche = r.gauche || '';
    if (r.seul) gauche = '';
    else if (!gauche) try { gauche = MW.versMathML(MW.versMaxima(MW.lire(saisie), { ordonner: false }), { systeme: true }).replace(/^<math>|<\/math>$/g, ''); } catch (e) { gauche = ''; }
    const droite = r.mathml.replace(/^<math>|<\/math>$/g, '');
    return '<math display="block">' + (gauche ? gauche + '<mo>=</mo>' : '') + droite + '</math>';
  }

  // tableau (tableau de variations) : copié en HTML, que Word colle comme un tableau modifiable
  function copierTableau(html, b) {
    const fini = () => { b.textContent = 'Copié : Ctrl+V dans Word'; };
    const repli = () => {
      const d = document.createElement('div');
      d.contentEditable = 'true'; d.style.cssText = 'position:fixed;left:-9999px;top:0';
      d.innerHTML = html; document.body.appendChild(d);
      const r = document.createRange(); r.selectNodeContents(d);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { if (document.execCommand('copy')) fini(); else b.textContent = 'Copie refusée'; } catch (e) { b.textContent = 'Copie refusée'; }
      sel.removeAllRanges(); d.remove();
    };
    // html : texte, ou promesse (arbre : image PNG fabriquée dans le navigateur)
    const h = Promise.resolve(html);
    if (navigator.clipboard && window.ClipboardItem && window.isSecureContext) {
      navigator.clipboard.write([new ClipboardItem({ 'text/html': h.then(x => new Blob([x], { type: 'text/html' })), 'text/plain': new Blob(['MathWord'], { type: 'text/plain' }) })]).then(fini, () => h.then(x => { html = x; repli(); }));
    } else h.then(x => { html = x; repli(); });
  }

  // copie pour Word : les étapes affichées l'une sous l'autre (tableau mtable aligné à gauche) sont copiées
  // dans un tableau sans alignement imposé : Word les colle sur plusieurs lignes, sans cadre (essai C).
  function aplatir(mathml) {
    try {
      const doc = new DOMParser().parseFromString(mathml, 'application/xml');
      if (doc.getElementsByTagName('parsererror').length) return mathml;
      const NS = 'http://www.w3.org/1998/Math/MathML';
      const el = (n, t) => { const e = doc.createElementNS(NS, n); if (t !== undefined) e.textContent = t; return e; };
      const tables = [...doc.getElementsByTagNameNS(NS, 'mtable')].filter(t => t.getAttribute('columnalign') === 'left' && !t.parentNode.closest('mtable'));
      for (const t of tables) {
        // tableau sans alignement imposé, une étape par ligne : Word colle les lignes l'une sous l'autre, sans cadre
        t.removeAttribute('columnalign'); t.removeAttribute('rowspacing');
        for (const td of [...t.getElementsByTagNameNS(NS, 'mtd')]) {
          td.removeAttribute('columnalign'); td.removeAttribute('style');
          const st = [...td.children];
          if (st.length === 1 && st[0].localName === 'mstyle') { while (st[0].firstChild) td.insertBefore(st[0].firstChild, st[0]); td.removeChild(st[0]); }
        }
      }
      // système (accolade + tableau) : délimiteur { sans fermante, que Word colle comme une accolade extensible
      for (const s of [...doc.getElementsByTagNameNS(NS, 'mrow')].filter(r => r.getAttribute('class') === 'systeme')) {
        const fe = el('mfenced'); fe.setAttribute('open', '{'); fe.setAttribute('close', '');
        const t = [...s.children].find(x => x.localName === 'mtable');
        if (!t) continue;
        fe.appendChild(t); s.parentNode.replaceChild(fe, s);
      }
      // élément encadré (PGCD, PPCM détaillés) : cadre de Word
      for (const r of [...doc.getElementsByTagNameNS(NS, 'mrow')].filter(x => x.getAttribute('class') === 'encadre')) {
        const m = el('menclose'); m.setAttribute('notation', 'box');
        while (r.firstChild) m.appendChild(r.firstChild);
        r.parentNode.replaceChild(m, r);
      }
      return new XMLSerializer().serializeToString(doc.documentElement);
    } catch (e) { return mathml; }
  }
  function calculer() {
    const s = champ.value.trim();
    if (!s) { message('Tapez une commande, par exemple ' + champ.placeholder); return; }
    if (!pret) { enAttente = true; modeAttente = 'calculer'; message('Le moteur de calcul se charge, le résultat arrive…'); return; }
    enAttente = false;
    try {
      const r = MW.calculer(s);
      sortie.className = 'resultat';
      if (r.tableau) {
        sortie.innerHTML = r.html;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'copier'; b.textContent = 'Copier pour Word';
        b.style.cssText = 'display:block;margin-top:4px;border:1px solid #b9d9d2;background:#fff;color:#2a7f6f;border-radius:5px;font:600 .75rem system-ui,sans-serif;cursor:pointer;padding:2px 7px';
        b.addEventListener('click', () => copierTableau(r.htmlWord, b));
        sortie.appendChild(b);
        // arbre : aussi en image SVG, que Word transforme en formes modifiables (clic droit > Convertir en forme)
        if (r.arbre) {
          const s = document.createElement('button');
          s.type = 'button'; s.className = 'copier'; s.textContent = 'Image SVG (modifiable dans Word)';
          s.style.cssText = b.style.cssText;
          s.addEventListener('click', () => {
            const h = r.html, d = h.indexOf('<svg'), e = h.lastIndexOf('</svg>');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + h.slice(d, e + 6)], { type: 'image/svg+xml' }));
            a.download = 'arbre-probabilite.svg';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            s.textContent = 'Enregistrée : dans Word, Insertion › Images, puis clic droit › Convertir en forme';
          });
          sortie.appendChild(s);
        }
        return;
      }
      sortie.innerHTML = affichage(s, r);
      // « Copier pour Word » : la formule est copiée en MathML, que Word transforme en équation au collage
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'copier'; b.textContent = 'Copier pour Word';
      b.style.cssText = 'margin-top:4px;border:1px solid #b9d9d2;background:#fff;color:#2a7f6f;border-radius:5px;font:600 .75rem system-ui,sans-serif;cursor:pointer;padding:2px 7px';
      b.addEventListener('click', () => {
        // (caractères non ASCII écrits &#x…; : sinon Word sous Windows remplace ≤ par = et ∑ par ?)
        const t = aplatir(affichage(s, r).replace('<math ', '<math xmlns="http://www.w3.org/1998/Math/MathML" ')).replace(/[^\x00-\x7f]/gu, c => '&#x' + c.codePointAt(0).toString(16) + ';');
        const fini = () => { b.textContent = 'Copié : Ctrl+V dans Word'; };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(fini, () => { b.textContent = 'Copie refusée'; });
        else { const z = document.createElement('textarea'); z.value = t; document.body.appendChild(z); z.select(); try { document.execCommand('copy'); fini(); } catch (e) { b.textContent = 'Copie refusée'; } z.remove(); }
      });
      sortie.appendChild(b);
    } catch (e) {
      message('Erreur : ' + e.message, 'erreur');
    }
  }

  function tracer() {
    const s = champ.value.trim();
    if (!s) { message('Tapez ce qu\'il faut tracer, par exemple ' + champ.placeholder); return; }
    if (!pret) { enAttente = true; modeAttente = 'tracer'; message('Le moteur de calcul se charge, le tracé arrive…'); return; }
    enAttente = false;
    try {
      const t = MW.ouvrirTrace(s, racine);
      sortie.className = 'resultat';
      sortie.innerHTML = t.html;
    } catch (e) {
      message('Erreur : ' + e.message, 'erreur');
    }
  }

  bouton.addEventListener('click', calculer);
  boutonTracer.addEventListener('click', tracer);
  champ.addEventListener('keydown', e => { if (e.key === 'Enter') calculer(); });
  document.querySelectorAll('.exemple').forEach(ex => {
    const b = ex.querySelector('.calculer, .tracer');
    if (!b) return;
    b.addEventListener('click', () => {
      champ.value = ex.dataset.saisie;
      document.querySelectorAll('.exemple.actif').forEach(x => x.classList.remove('actif'));
      ex.classList.add('actif');
      (ex.dataset.trace ? tracer : calculer)();
    });
  });
  const premier = document.querySelector('.exemple');
  if (premier) champ.placeholder = premier.dataset.saisie;
})();

/* Vidéo de la fiche : si videos/liste.js (fabriqué par generer.bat) annonce une vidéo pour cette page, un bloc
   « Voir la vidéo » est ajouté sous le titre. L'adresse fiche.html#video ouvre la fiche directement sur la vidéo.
   Une fiche peut avoir plusieurs vidéos (« autres ») : un bloc pour chacune, adresses #video, #video-2… */
(function () {
  'use strict';
  const script = document.currentScript;
  if (!script || !document.querySelector('main.feuille')) return;
  const racine = new URL('../', script.src).href;          // dossier qui contient moteur/
  const enLigne = /^https?:$/.test(location.protocol);
  const s = document.createElement('script');
  s.src = racine + 'videos/liste.js' + (enLigne ? '?t=' + Math.floor(Date.now() / 3600000) : '');
  s.onload = installer;
  s.onerror = () => {};                                       // pas de vidéo, ou hors ligne : rien à afficher
  document.head.appendChild(s);

  function installer() {
    const page = decodeURI(location.href.split(/[?#]/)[0]).slice(decodeURI(racine).length);
    const v = (window.MW_VIDEOS || {})[page];
    if (!v) return;
    let avant = null;
    [v, ...(v.autres || [])].forEach((x, i) => { avant = placer(x, 'video' + (i ? '-' + (i + 1) : ''), avant); });
    // une fois tous les blocs en place
    const vise = /^#video(-\d+)?$/.test(location.hash) && document.getElementById(location.hash.slice(1));
    if (vise && vise.ouvrirVideo) { vise.ouvrirVideo(false); vise.scrollIntoView(); }
  }

  function placer(v, id, avant) {
    const adr = f => racine + f + (enLigne && v.v ? '?v=' + v.v : '');
    const duree = v.duree ? (v.duree >= 60 ? Math.floor(v.duree / 60) + ' min ' + String(v.duree % 60).padStart(2, '0') : v.duree + ' s') : '';

    const bloc = document.createElement('section');
    bloc.id = id;
    bloc.className = 'video-fiche';
    bloc.setAttribute('aria-label', 'Vidéo de la fiche' + (v.sousTitre ? ' : ' + v.sousTitre : ''));
    const bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'video-ouvrir';
    bouton.innerHTML = '<span class="video-icone" aria-hidden="true">▶</span> <span class="video-titre"></span>' + (duree ? ' <span class="video-duree">(' + duree + ')</span>' : '');
    bouton.querySelector('.video-titre').textContent = 'Voir la vidéo' + (v.sousTitre ? ' : ' + v.sousTitre : '');
    bloc.appendChild(bouton);

    function ouvrir(lire) {
      if (bloc.querySelector('video')) return;
      const video = document.createElement('video');
      video.controls = true;
      video.preload = 'metadata';
      video.playsInline = true;
      if (v.affiche) video.poster = adr(v.affiche);
      const src = document.createElement('source');
      src.src = adr(v.mp4); src.type = 'video/mp4';
      video.appendChild(src);
      if (v.sousTitres) {
        const t = document.createElement('track');
        t.kind = 'subtitles'; t.srclang = 'fr'; t.label = 'Français'; t.src = adr(v.sousTitres);
        video.appendChild(t);
      }
      video.addEventListener('error', () => {
        bloc.insertAdjacentHTML('beforeend', '<p class="video-erreur">La vidéo ne peut pas être lue ici' + (enLigne ? '' : ' (elle n\'est peut-être pas encore copiée dans le dossier d\'aide)') + '.</p>');
      }, true);
      bouton.replaceWith(video);
      if (lire) { const p = video.play(); if (p && p.catch) p.catch(() => {}); }
    }
    bouton.addEventListener('click', () => ouvrir(true));

    bloc.ouvrirVideo = ouvrir;
    if (avant) { avant.after(bloc); return bloc; }

    // place : sous la ligne de chemin (« Suites > Sommes »), sinon en haut de la fiche
    const feuille = document.querySelector('main.feuille');
    const chemin = [...feuille.children].find(e => /border-bottom/.test(e.getAttribute('style') || ''));
    if (chemin) chemin.after(bloc);
    else { const nav = feuille.querySelector('nav.haut'); if (nav) nav.after(bloc); else feuille.prepend(bloc); }

    return bloc;
  }
})();
