// Page Python de la calculatrice (python.html) : éditeur, exécution dans moteur/python-worker.js, console, exemples.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const code = $('py-code'), numeros = $('py-numeros'), sortie = $('py-sortie'), etat = $('py-etat');
  const bExec = $('py-executer'), bStop = $('py-arreter'), consoleSaisie = $('py-console');
  const zone = $('py-zone');
  const DOSSIER = zone.dataset.pyodide;          // dossier de Pyodide, relatif à la page
  const SCRIPT = zone.dataset.worker;            // moteur/python-worker.js?v=…
  let worker = null, pret = false, occupe = false, aFaire = null;
  let reponses = [], graine = 0, dernierCode = '';
  // exercice (lien d'un sujet d'examen : python.html#exercice=…) : { titre, consigne, code, prelude, reference, tests }
  let exercice = null;
  const bVerif = $('py-verifier'), bRecom = $('py-recommencer');
  const cle = () => (exercice ? 'mathword-python-ex:' + exercice.titre : 'mathword-python');
  const historique = []; let posHist = 0;

  /* ---------------- éditeur ---------------- */
  const INDENT = '    ';
  function majNumeros() {
    const n = code.value.split('\n').length;
    let t = ''; for (let i = 1; i <= n; i++) t += i + '\n';
    numeros.textContent = t;
    numeros.scrollTop = code.scrollTop;
  }
  function remplacer(debut, fin, texte, curseur) {
    code.setRangeText(texte, debut, fin, 'end');
    if (curseur !== undefined) code.selectionStart = code.selectionEnd = curseur;
    majNumeros(); garder();
  }
  code.addEventListener('keydown', e => {
    const v = code.value, d = code.selectionStart, f = code.selectionEnd;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); executer(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      const dl = v.lastIndexOf('\n', d - 1) + 1;
      if (d === f && !e.shiftKey) { remplacer(d, f, INDENT); return; }
      // plusieurs lignes : décaler (ou ramener avec Maj+Tab) toutes les lignes sélectionnées
      const fl = f > d && v[f - 1] === '\n' ? f - 1 : f;
      const bloc = v.slice(dl, fl).split('\n');
      const nb = bloc.map(l => e.shiftKey ? l.replace(/^ {1,4}/, '') : INDENT + l);
      code.setRangeText(nb.join('\n'), dl, fl, 'select');
      majNumeros(); garder();
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const dl = v.lastIndexOf('\n', d - 1) + 1, ligne = v.slice(dl, d);
      let ind = ligne.match(/^\s*/)[0];
      if (/:\s*(#.*)?$/.test(ligne)) ind += INDENT;
      remplacer(d, f, '\n' + ind);
      return;
    }
    if (e.key === 'Backspace' && d === f && d > 0) {
      const dl = v.lastIndexOf('\n', d - 1) + 1, avant = v.slice(dl, d);
      if (avant.length && /^ +$/.test(avant)) { e.preventDefault(); const k = (avant.length - 1) % 4 + 1; remplacer(d - k, d, ''); }
    }
  });
  code.addEventListener('input', () => { majNumeros(); garder(); marquerLigne(null); });
  code.addEventListener('scroll', () => { numeros.scrollTop = code.scrollTop; });
  function garder() { try { localStorage.setItem(cle(), code.value); } catch (e) { /* stockage indisponible */ } }
  function marquerLigne(n) {
    const t = numeros.textContent.split('\n');
    numeros.innerHTML = t.map((x, i) => (i + 1 === n ? '<b>' + x + '</b>' : x)).join('\n');
    if (n) {
      // la ligne fautive est sélectionnée dans l'éditeur
      const l = code.value.split('\n'); let p = 0;
      for (let i = 0; i < n - 1 && i < l.length; i++) p += l[i].length + 1;
      code.focus(); code.setSelectionRange(p, p + (l[n - 1] || '').length);
    }
  }

  /* ---------------- sortie ---------------- */
  function ajouter(texte, classe) {
    const s = document.createElement('span');
    if (classe) s.className = classe;
    s.textContent = texte;
    sortie.appendChild(s);
    // pas plus de 200 000 caractères affichés (boucle sans fin qui affiche)
    while (sortie.textContent.length > 200000 && sortie.firstChild) sortie.removeChild(sortie.firstChild);
    sortie.scrollTop = sortie.scrollHeight;
  }
  function finLigne() { if (sortie.textContent && !sortie.textContent.endsWith('\n')) ajouter('\n'); }
  function message(t, classe) { etat.textContent = t; etat.className = 'message' + (classe ? ' ' + classe : ''); }

  /* ---------------- erreurs en français ---------------- */
  const TYPES = {
    SyntaxError: 'Erreur de syntaxe', IndentationError: 'Erreur d\'indentation (décalage des lignes)',
    TabError: 'Erreur d\'indentation (tabulations et espaces mélangés)', NameError: 'Nom inconnu',
    TypeError: 'Erreur de type', ValueError: 'Valeur incorrecte', ZeroDivisionError: 'Division par zéro',
    IndexError: 'Indice hors de la liste', KeyError: 'Clé absente du dictionnaire', AttributeError: 'Attribut inconnu',
    RecursionError: 'Trop d\'appels récursifs', OverflowError: 'Nombre trop grand', UnboundLocalError: 'Variable locale non définie',
    ModuleNotFoundError: 'Module introuvable', ImportError: 'Importation impossible', AssertionError: 'Assertion fausse',
    MemoryError: 'Mémoire insuffisante', StopIteration: 'Itération terminée', KeyboardInterrupt: 'Programme interrompu',
  };
  const MESSAGES = [
    [/^invalid syntax\. Perhaps you forgot a comma\?$/, 'syntaxe incorrecte : il manque peut-être une virgule'],
    [/^invalid syntax\. Maybe you meant '==' or ':=' instead of '='\?$/, 'syntaxe incorrecte : pour comparer, écrire == (et non =)'],
    [/^invalid syntax$/, 'syntaxe incorrecte'],
    [/^expected ':'$/, 'il manque les deux-points « : » en fin de ligne'],
    [/^expected an indented block after '(\w+)' statement on line (\d+)$/, (m, a, b) => `après « ${a} » (ligne ${b}), le bloc doit être décalé vers la droite`],
    [/^expected an indented block after function definition on line (\d+)$/, (m, b) => `après « def » (ligne ${b}), le corps de la fonction doit être décalé vers la droite`],
    [/^expected an indented block.*$/, 'le bloc doit être décalé vers la droite'],
    [/^unexpected indent$/, 'ligne décalée alors qu\'elle ne devrait pas l\'être'],
    [/^unindent does not match any outer indentation level$/, 'le décalage de cette ligne ne correspond à aucune ligne précédente'],
    [/^'(.)' was never closed$/, (m, a) => `la parenthèse ou le crochet « ${a} » n'est jamais fermé`],
    [/^unmatched '(.)'$/, (m, a) => `« ${a} » fermé sans avoir été ouvert`],
    [/^closing parenthesis '(.)' does not match opening parenthesis '(.)'.*$/, (m, a, b) => `« ${a} » ne correspond pas à « ${b} »`],
    [/^unterminated string literal.*$/, 'chaîne de caractères non fermée (guillemet manquant)'],
    [/^invalid character '(.)'.*$/, (m, a) => `caractère « ${a} » non autorisé (copié depuis un traitement de texte ?)`],
    [/^invalid decimal literal$/, 'nombre mal écrit (en Python, la virgule décimale est un point : 0.5)'],
    [/^cannot assign to (.+?)(?: here)?\..*$/, (m, a) => `affectation impossible (${a})`],
    [/^'return' outside function$/, '« return » en dehors d\'une fonction'],
    [/^name '(\w+)' is not defined\. Did you mean: '(\w+)'\?$/, (m, a, b) => `« ${a} » n'est pas défini ; vouliez-vous dire « ${b} » ?`],
    [/^name '(\w+)' is not defined.*$/, (m, a) => `« ${a} » n'est pas défini (variable sans valeur, fonction non définie ou module non importé)`],
    [/^cannot access local variable '(\w+)'.*$/, (m, a) => `la variable « ${a} » est utilisée avant d'avoir reçu une valeur dans la fonction`],
    [/^division by zero$/, 'division par zéro'],
    [/^(?:float )?division by zero$/, 'division par zéro'],
    [/^integer modulo by zero$/, 'reste d\'une division par zéro'],
    [/^list index out of range$/, 'l\'indice dépasse la longueur de la liste (les indices vont de 0 à len(L)-1)'],
    [/^list assignment index out of range$/, 'l\'indice dépasse la longueur de la liste (pour ajouter un élément : L.append(x))'],
    [/^string index out of range$/, 'l\'indice dépasse la longueur de la chaîne'],
    [/^unsupported operand type\(s\) for (.+): '(\w+)' and '(\w+)'$/, (m, o, a, b) => `opération « ${o} » impossible entre ${a} et ${b}`],
    [/^can only concatenate str \(not "(\w+)"\) to str$/, (m, a) => `on ne peut coller qu'une chaîne à une chaîne (ici ${a}) : utiliser str(…)`],
    [/^'(\w+)' object is not callable$/, (m, a) => `un objet de type ${a} n'est pas une fonction (multiplication oubliée : 2*x et non 2x ?)`],
    [/^'(\w+)' object is not subscriptable$/, (m, a) => `un objet de type ${a} ne s'utilise pas avec des crochets`],
    [/^'(\w+)' object is not iterable$/, (m, a) => `on ne peut pas parcourir un objet de type ${a} (range(n) pour une boucle sur 0, 1, …, n-1)`],
    [/^'(\w+)' object cannot be interpreted as an integer$/, (m, a) => `un entier est attendu, pas un ${a} (range(int(…)) ?)`],
    [/^(\w+)\(\) missing (\d+) required positional arguments?: (.+)$/, (m, f, n, a) => `${f}() : il manque ${n} argument(s) : ${a}`],
    [/^(\w+)\(\) takes (\d+) positional arguments? but (\d+) (?:was|were) given$/, (m, f, a, b) => `${f}() attend ${a} argument(s) mais en reçoit ${b}`],
    [/^math domain error$/, 'valeur hors du domaine de la fonction (racine d\'un négatif, logarithme d\'un nombre ≤ 0…)'],
    [/^invalid literal for int\(\) with base 10: (.+)$/, (m, a) => `${a} n'est pas un nombre entier`],
    [/^could not convert string to float: (.+)$/, (m, a) => `${a} n'est pas un nombre`],
    [/^maximum recursion depth exceeded.*$/, 'trop d\'appels récursifs (la fonction s\'appelle sans fin ?)'],
    [/^No module named '(\w+)'$/, (m, a) => `le module « ${a} » n'est pas disponible ici`],
    [/^module '(\w+)' has no attribute '(\w+)'$/, (m, a, b) => `le module ${a} n'a pas de fonction « ${b} »`],
    [/^'(\w+)' object has no attribute '(\w+)'$/, (m, a, b) => `un objet de type ${a} n'a pas d'attribut « ${b} »`],
    [/^Exceeds the limit \(\d+ digits\).*$/, 'nombre trop long à convertir en texte'],
  ];
  function traduire(type, msg) {
    for (const [re, t] of MESSAGES) { const m = msg.match(re); if (m) return typeof t === 'function' ? t(...m) : t; }
    return msg;
  }
  function afficherErreur(r) {
    const [, type, msg, ligne] = r;
    finLigne();
    const lignes = code.value.split('\n');
    const tr = msg ? traduire(type, msg) : '', nom = TYPES[type] || type;
    let t = nom + (ligne ? ' ligne ' + ligne : '') + (tr && tr.toLowerCase() !== nom.toLowerCase() ? ' : ' + tr : '');
    if (ligne && lignes[ligne - 1] !== undefined && sortie.dataset.mode !== 'console') t += '\n    ' + lignes[ligne - 1].trim();
    ajouter(t + '\n', 'py-err');
    if (ligne && sortie.dataset.mode !== 'console') marquerLigne(ligne);
  }

  /* ---------------- moteur ---------------- */
  function demarrer() {
    pret = false;
    worker = new Worker(SCRIPT, { type: 'module' });
    worker.onmessage = recevoir;
    worker.onerror = e => { message('Python n\'a pas pu démarrer' + (e.message ? ' : ' + e.message : '') + '.', 'erreur'); };
    worker.postMessage({ type: 'demarrer', base: new URL(DOSSIER, location.href).href });
  }
  function recevoir(e) {
    const m = e.data;
    if (m.type === 'pret') {
      pret = true; message('Python ' + m.version + ' est prêt. Ctrl+Entrée exécute le programme.');
      if (aFaire) { const f = aFaire; aFaire = null; f(); }
    } else if (m.type === 'sortie') {
      for (const x of m.morceaux) ajouter(x.texte, x.erreur ? 'py-err' : '');
    } else if (m.type === 'fin') {
      occupe = false; bStop.disabled = true; bExec.disabled = false; bVerif.disabled = false;
      const r = m.resultat;
      if (r[0] === 'verifie') afficherVerification(r[1]);
      else if (r[0] === 'ok') {
        message(sortie.dataset.mode === 'console' ? 'Prêt.' : 'Programme terminé. Les fonctions et variables du programme sont utilisables dans la console.', 'ok');
        if (sortie.dataset.mode !== 'console') aideConsole();
      }
      else if (r[0] === 'entree') demanderEntree(r[1]);
      else { afficherErreur(r); message('Le programme s\'est arrêté sur une erreur.', 'erreur'); }
    } else if (m.type === 'etat') {
      message(m.message);
    } else if (m.type === 'traduit') {
      afficherTraduction(m.resultat);
    } else if (m.type === 'echec') {
      occupe = false; bStop.disabled = true; bExec.disabled = false; bVerif.disabled = false;
      message('Erreur du moteur Python : ' + m.message, 'erreur');
    }
  }
  function envoyer(msg) {
    const f = () => { occupe = true; bStop.disabled = false; bExec.disabled = true; bVerif.disabled = true; worker.postMessage(msg); };
    if (pret) f(); else { aFaire = f; message('Python se charge (la première fois, quelques secondes)…'); }
  }
  // « ... » laissés dans le script (les trous de l'énoncé) : while ... : tournerait sans fin
  function trous() {
    const l = code.value.split('\n');
    for (let i = 0; i < l.length; i++) {
      const sansTexte = l[i].replace(/#.*$/, '').replace(/(["'])(?:\\.|(?!\1).)*\1/g, '""');
      if (/\.\.\.|…/.test(sansTexte)) return i + 1;
    }
    return 0;
  }
  function avantExecution() {
    if (occupe) return false;
    const n = trous();
    if (n) {
      sortie.textContent = ''; sortie.dataset.mode = 'programme';
      ajouter('Ligne ' + n + ' : il reste des « ... » à compléter.\n    ' + code.value.split('\n')[n - 1].trim() + '\n', 'py-err');
      marquerLigne(n); message('Complétez d\'abord les « ... » du script.', 'erreur');
      return false;
    }
    dernierCode = code.value;
    sortie.textContent = ''; sortie.dataset.mode = 'programme';
    marquerLigne(null);
    return true;
  }
  function executer(garderReponses) {
    if (garderReponses !== true && !avantExecution()) return;
    if (garderReponses === true) { sortie.textContent = ''; sortie.dataset.mode = 'programme'; }
    else { reponses = []; graine = Math.floor(Math.random() * 2 ** 31); }
    message('Exécution…');
    envoyer({ type: 'executer', code: code.value, reponses, graine, prelude: exercice ? exercice.prelude : '' });
  }
  function verifier() {
    if (!exercice || !avantExecution()) return;
    graine = Math.floor(Math.random() * 2 ** 31);
    message('Vérification…');
    envoyer({ type: 'verifier', code: code.value, prelude: exercice.prelude, reference: exercice.reference, tests: exercice.tests, graine });
  }
  function afficherVerification(res) {
    finLigne();
    ajouter('Vérification du script :\n', 'py-titre');
    let bons = 0;
    for (const [t, ok, obtenu, attendu, err] of res) {
      if (ok) { bons++; ajouter('✔ ' + t + ' = ' + obtenu + '\n', 'py-ok'); }
      else if (err) ajouter('✘ ' + t + ' : erreur — ' + (TYPES[err[0]] || err[0]) + (err[1] ? ' : ' + traduire(err[0], err[1]) : '') + (err[2] ? ' (ligne ' + err[2] + ')' : '') + '\n', 'py-err');
      else ajouter('✘ ' + t + ' : votre script donne ' + obtenu + ', il faudrait ' + attendu + '\n', 'py-err');
    }
    if (bons === res.length) { ajouter('Bravo : le script est juste' + (res.length > 1 ? ' sur les ' + res.length + ' essais' : '') + '.\n', 'py-ok'); message('Script juste.', 'ok'); }
    else message(bons + ' essai' + (bons > 1 ? 's' : '') + ' juste' + (bons > 1 ? 's' : '') + ' sur ' + res.length + ' : corrigez le script et vérifiez à nouveau.', 'erreur');
  }
  // input() : la réponse est demandée dans la page, puis le programme est relancé depuis le début avec les réponses
  // déjà données (et le même hasard), car le moteur ne peut pas attendre au milieu d'un calcul
  function demanderEntree(invite) {
    message('Le programme attend une réponse (input).');
    const l = document.createElement('div'); l.className = 'py-entree';
    const lab = document.createElement('label'); lab.textContent = invite || 'Réponse :';
    const ch = document.createElement('input'); ch.autocomplete = 'off'; ch.spellcheck = false;
    const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = 'Valider';
    const valider = () => { reponses.push(ch.value); executer(true); };
    ch.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); valider(); } });
    ok.addEventListener('click', valider);
    lab.appendChild(ch); l.append(lab, ok); finLigne(); sortie.appendChild(l); ch.focus();
  }
  function arreter() {
    if (!occupe) return;
    worker.terminate(); occupe = false; bStop.disabled = true; bExec.disabled = false;
    finLigne(); ajouter('Programme arrêté.\n', 'py-err');
    message('Programme arrêté. Python redémarre…');
    demarrer();
  }

  /* ---------------- traduction en programme de la calculatrice ---------------- */
  let NOMS = [];
  try { NOMS = JSON.parse(zone.dataset.noms || '[]'); } catch (e) { /* liste absente */ }
  function versCalculatrice() {
    if (occupe) return;
    const f = () => worker.postMessage({ type: 'versCalc', code: code.value, noms: NOMS });
    if (pret) f(); else { aFaire = f; message('Python se charge (la première fois, quelques secondes)…'); }
  }
  // définition (va dans les données de la calculatrice) ou ligne de calcul
  const estDefinition = l => /^\s*[A-Za-z]\w*\s*(\([^()]*\))?\s*:=/.test(l);
  function afficherTraduction(r) {
    sortie.textContent = ''; sortie.dataset.mode = 'programme'; marquerLigne(null);
    if (!r.lignes.length) {
      ajouter('Rien à traduire.\n', 'py-err');
      for (const a of r.avertissements) ajouter('  · ' + a + '\n', 'py-err');
      message('Traduction impossible.', 'erreur');
      return;
    }
    ajouter('Programme pour la calculatrice (et pour Word) :\n', 'py-titre');
    for (const l of r.lignes) ajouter(l + '\n');
    if (r.avertissements.length) { ajouter('À vérifier :\n', 'py-titre'); for (const a of r.avertissements) ajouter('  · ' + a + '\n', 'py-err'); }
    const calculs = r.lignes.filter(l => !estDefinition(l));
    if (calculs.length > 5) ajouter('La calculatrice a 5 lignes de calcul : seules les 5 premières sont ouvertes.\n', 'py-err');
    const u = 'calculatrice.html#feuille=' + encodeURIComponent(JSON.stringify(r.lignes.filter(estDefinition).concat(calculs.slice(0, 5))));
    if (!window.open(u, '_blank')) location.href = u;
    message('Traduction ouverte dans la calculatrice (nouvel onglet). Les programmes y sont dans les « Données ».', 'ok');
  }
  $('py-vers-calc').addEventListener('click', versCalculatrice);

  // programme qui ne fait que définir des fonctions (rien d'affiché) : comment les appeler dans la console
  function aideConsole() {
    const affiche = sortie.innerText.split('\n').some(l => l.trim() && !l.startsWith('#'));
    const defs = [...dernierCode.matchAll(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/gm)].map(d => d[1] + '(' + d[2].split(',').map(a => a.trim().replace(/=.*$/, '')).filter(Boolean).map(() => '…').join(', ') + ')');
    if (affiche || !defs.length) return;
    finLigne();
    ajouter('Le programme définit ' + (defs.length > 1 ? 'les fonctions ' : 'la fonction ') + defs.join(', ') + ' sans rien afficher.\n'
      + 'Pour l\'exécuter, tapez son appel dans la console ci-dessous (>>>), par exemple ' + defs[0].replace(/…/g, '1') + ', puis Entrée.\n', 'py-titre');
    consoleSaisie.value = defs[0].includes('…') ? '' : defs[0];
    consoleSaisie.focus();
  }

  /* ---------------- console ---------------- */
  consoleSaisie.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const x = consoleSaisie.value.trim(); if (!x || occupe) return;
      historique.push(x); posHist = historique.length; consoleSaisie.value = '';
      if (sortie.dataset.mode !== 'console') { finLigne(); sortie.dataset.mode = 'console'; }
      ajouter('>>> ' + x + '\n', 'py-cmd');
      envoyer({ type: 'evaluer', expr: x });
    } else if (e.key === 'ArrowUp' && posHist > 0) { e.preventDefault(); consoleSaisie.value = historique[--posHist]; }
    else if (e.key === 'ArrowDown') { e.preventDefault(); posHist = Math.min(historique.length, posHist + 1); consoleSaisie.value = historique[posHist] || ''; }
  });

  /* ---------------- boutons ---------------- */
  bExec.addEventListener('click', () => executer());
  bVerif.addEventListener('click', verifier);
  bRecom.addEventListener('click', () => {
    if (!exercice) return;
    code.value = exercice.code; majNumeros(); garder(); sortie.textContent = ''; marquerLigne(null);
    message('Script de l\'énoncé rétabli.');
  });
  bStop.addEventListener('click', arreter);
  $('py-effacer').addEventListener('click', () => { sortie.textContent = ''; marquerLigne(null); });
  function copier(t, quoi) {
    const fin = () => message(quoi + ' copié' + (quoi === 'La sortie' ? 'e' : '') + '.', 'ok');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fin, () => message('Copie refusée par le navigateur.', 'erreur'));
  }
  $('py-copier').addEventListener('click', () => copier(code.value, 'Le programme'));
  $('py-copier-sortie').addEventListener('click', () => copier(sortie.innerText, 'La sortie'));
  $('py-lien').addEventListener('click', () => {
    const u = location.href.split('#')[0] + (exercice ? '#exercice=' + encodeURIComponent(JSON.stringify(Object.assign({}, exercice, { code: code.value }))) : '#code=' + encodeURIComponent(code.value));
    copier(u, 'Le lien');
  });
  const choix = $('py-exemples');
  choix.addEventListener('change', () => {
    const o = choix.selectedOptions[0];
    if (o && o.value) {
      quitterExercice();
      code.value = document.getElementById(o.value).textContent.replace(/^\n/, '');
      majNumeros(); garder(); sortie.textContent = ''; marquerLigne(null);
      message('Exemple chargé : cliquez sur Exécuter (ou Ctrl+Entrée).');
    }
    choix.value = '';
  });

  /* ---------------- démarrage ---------------- */
  function quitterExercice() {
    if (!exercice) return;
    exercice = null; $('py-exercice').hidden = true; bVerif.hidden = true; bRecom.hidden = true;
    history.replaceState(null, '', location.pathname + location.search);
  }
  function ouvrirExercice(x) {
    exercice = { titre: x.titre || 'Exercice', consigne: x.consigne || '', code: x.code || '', prelude: x.prelude || '', reference: x.reference || '', tests: x.tests || [] };
    const z = $('py-exercice'); z.textContent = '';
    const h2 = document.createElement('h2'); h2.textContent = exercice.titre; z.appendChild(h2);
    if (exercice.consigne) { const p = document.createElement('p'); p.textContent = exercice.consigne; z.appendChild(p); }
    const p2 = document.createElement('p');
    p2.textContent = 'Remplacez les « ... » du script, puis cliquez sur ' + (exercice.reference && exercice.tests.length ? '« Vérifier » : le script est essayé avec ' + exercice.tests.join(', ') + ' et comparé au corrigé.' : '« Exécuter ».');
    z.appendChild(p2);
    if (exercice.prelude) {
      const d = document.createElement('details'), s = document.createElement('summary'), pr = document.createElement('pre');
      s.textContent = 'Déjà défini avant le script (fonctions de l\'énoncé)'; pr.textContent = exercice.prelude;
      d.append(s, pr); z.appendChild(d);
    }
    z.hidden = false;
    bVerif.hidden = !(exercice.reference && exercice.tests.length); bRecom.hidden = false;
    let g = null; try { g = localStorage.getItem(cle()); } catch (e) { /* stockage indisponible */ }
    code.value = g || exercice.code;
  }
  const h = location.hash.match(/^#code=(.*)$/s), hx = location.hash.match(/^#exercice=(.*)$/s);
  if (hx) { try { ouvrirExercice(JSON.parse(decodeURIComponent(hx[1]))); } catch (e) { /* lien abîmé */ } }
  else if (h) { try { code.value = decodeURIComponent(h[1]); } catch (e) { /* lien abîmé */ } }
  else { try { const g = localStorage.getItem('mathword-python'); if (g) code.value = g; } catch (e) { /* stockage indisponible */ } }
  majNumeros();
  if (location.protocol === 'file:') {
    message('Python ne fonctionne pas dans une page ouverte depuis le disque : ouvrez la page sur mathword.fr (ou dans l\'application installée).', 'erreur');
    bExec.disabled = true;
  } else demarrer();
})();
