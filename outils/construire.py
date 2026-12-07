"""Construit le site mathword.fr dans docs/ (dossier publié par GitHub Pages).

  python outils/construire.py            -> pages + médias + /aide (copié depuis Documents\\MathWord\\Site)
  python outils/construire.py --sans-aide -> sans recopier /aide (plus rapide)

Sources :
  sources/pages/<adresse>.html : 1re ligne = commentaire JSON {titre, titre_page, description, date, modifie, ancienne_adresse}
                                 puis le contenu HTML. <div class="video" data-youtube="ID"></div> pour une vidéo.
  sources/accueil.html         : contenu de la page d'accueil
  sources/assets/, sources/medias/ : copiés tels quels
  PLAN (ci-dessous)            : rubriques et ordre des leçons -> plan du site, accueil, liens précédent/suivant
Les liens internes s'écrivent depuis la racine (/equations/, /medias/...) ; ils sont rendus relatifs à la construction,
ce qui permet de consulter le site aussi bien sur mathword.fr que sur <compte>.github.io/mathword-site/.
"""
import html, json, os, re, shutil, subprocess, sys
from datetime import date
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SRC = RACINE / "sources"
DOCS = RACINE / "docs"
AIDE = Path(os.path.expandvars(r"%USERPROFILE%\OneDrive\Documents\MathWord\Site"))
DOMAINE = "https://mathword.fr"

PLAN = [
    ("Bien démarrer avec WordMat", "/medias/2025/04/presentation-de-Wordmat-800.jpg", [
        "quest-ce-que-wordmat", "presentation-de-wordmat", "parametres-de-wordmat-premiere-partie",
        "les-parametres-de-wordmat-partie-2", "les-nouveautes-de-la-version-1-35-4-de-wordmat", "wordmath-calculer"]),
    ("Équations et inéquations", "/medias/2025/09/trigo-800.jpg", [
        "equations", "simplifications-et-equations", "inequations-premiere-partie",
        "inequations-logarithmiques-et-exponentielles", "inequations-trigonometriques"]),
    ("Nombres", "/medias/2025/04/arithmetique-1.webp", ["arithmetique"]),
    ("Analyse", "/medias/2025/03/lequation-magique-800.jpg", ["fonctions-derivees-limites"]),
    ("Suites", "/medias/suites/escalier.svg", ["les-suites"]),
    ("Probabilités", "/medias/probabilites/binomiale.svg", ["les-probabilites"]),
    ("Statistiques", "/medias/statistiques/boite.svg", ["les-statistiques"]),
    ("Algèbre linéaire", "/medias/2025/04/image-2-matrice-800.jpg", ["matrices-premiere-partie", "matrices-deuxieme-partie", "algebre-lineaire"]),
]
OUTILS = [  # ressources de /aide, affichées sur l'accueil et dans le plan
    ("Téléchargement", "Les onglets dans Word", "Installer les macros et leurs onglets dans Word.", "/aide/telechargement/"),
    ("Aide", "Fiches d'aide des macros", "Une fiche par macro, avec des exemples calculés dans la page.", "/aide/index.html"),
    ("Outil", "La calculatrice WordMat", "Maxima et Giac dans le navigateur, rien à installer.", "/aide/calculatrice.html"),
    ("Manuel", "Le manuel WordMat en français", "Le manuel de WordMat, en cours de rédaction.", "/aide/manuel/index.html"),
    ("Lexique", "Les fonctions Maxima", "Toutes les fonctions Maxima utilisées dans les macros.", "/aide/lexique/index.html"),
    ("Exercices", "S'entraîner avec les macros", "Des exercices pour pratiquer les macros.", "/aide/exercices/"),
]
NAV = [("WordMat", "/quest-ce-que-wordmat/"), ("Leçons", "/plan-du-site/"), ("Fiches d'aide", "/aide/index.html"),
       ("Calculatrice", "/aide/calculatrice.html"), ("Télécharger", "/aide/telechargement/"), ("Qui suis-je ?", "/qui-suis-je/")]
REDIRECTIONS = {"elementor-page-1064": "wordmath-calculer"}  # ancienne adresse -> nouvelle
PAGE_IDS = {196: "quest-ce-que-wordmat", 208: "qui-suis-je", 239: "parametres-de-wordmat-premiere-partie", 261: "plan-du-site",
            294: "presentation-de-wordmat", 336: "simplifications-et-equations", 364: "fonctions-derivees-limites", 394: "equations",
            437: "matrices-premiere-partie", 469: "les-parametres-de-wordmat-partie-2", 517: "arithmetique",
            568: "matrices-deuxieme-partie", 627: "inequations-premiere-partie", 691: "inequations-logarithmiques-et-exponentielles",
            791: "inequations-trigonometriques", 847: "les-nouveautes-de-la-version-1-35-4-de-wordmat", 1064: "wordmath-calculer"}

# mesure d'audience GoatCounter (sans cookie, sans bandeau ; les visites depuis localhost ne sont pas comptées)
COMPTEUR = '<script data-goatcounter="https://mathword.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>'

MATHJAX = """<script>window.MathJax = { tex: { inlineMath: [['\\\\(', '\\\\)']], displayMath: [['\\\\[', '\\\\]'], ['$$', '$$']] }, chtml: { scale: 1.05 } };</script>
<script defer src="https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-chtml.js"></script>"""


def esc(t):
    return html.escape(t, quote=True)


def lire_page(slug):
    t = (SRC / "pages" / f"{slug}.html").read_text(encoding="utf-8")
    m = re.match(r"<!--\s*(\{.*?\})\s*-->\n?", t)
    return json.loads(m.group(1)), t[m.end():]


def video(m):
    vid = m.group(1)
    return (f'<div class="video"><a class="lancer" href="https://www.youtube.com/watch?v={vid}" data-youtube="{vid}" '
            f'aria-label="Lire la vidéo"><img src="https://i.ytimg.com/vi/{vid}/hqdefault.jpg" alt="" loading="lazy"><span></span></a></div>')


def relatif(contenu, profondeur):
    """/x -> ../x selon la profondeur de la page ; un lien vers un dossier vise son index.html (consultation hors serveur)."""
    pre = "../" * profondeur or "./"
    def r(m):
        attr, chemin = m.group(1), m.group(2)
        if chemin.startswith("//"):
            return m.group(0)
        chemin = chemin[1:]
        base, _, ancre = chemin.partition("#")
        if base == "" or base.endswith("/"):
            base += "index.html"
        return f'{attr}="{pre}{base}{"#" + ancre if ancre else ""}"'
    return re.sub(r'\b(href|src|poster)="(/[^"]*)"', r, contenu)


APERCU = f"{DOMAINE}/assets/apercu.png"  # image des partages (1200 x 630)


def index_fiches():
    """Commande -> (adresse de la fiche, titre), d'après la phrase « La commande X ... » de chaque fiche de /aide."""
    racine = AIDE if AIDE.exists() else DOCS / "aide"
    idx = {}
    for f in sorted(racine.rglob("*.html")):
        rel = f.relative_to(racine).as_posix()
        if "/" not in rel or rel.split("/")[0] in ("manuel", "animations", "examens", "exercices", "fiches-maths", "geogebra", "lexique", "telechargement"):
            continue
        t = f.read_text(encoding="utf-8", errors="ignore")
        texte = html.unescape(re.sub(r"<[^>]+>", " ", t[:30000]))
        m = re.search(r"\b(?:[Ll]a|[Ll]es)\s+commandes?\s+([A-Za-z]\w*)(?:\s+et\s+([A-Za-z]\w*))?", texte)
        titre = re.search(r"<title>(.*?)</title>", t)
        if not (m and titre):
            continue
        for c in filter(None, m.groups()):
            if c.lower() not in idx or f.stem == c.lower():  # à défaut, la fiche qui porte le nom de la commande l'emporte
                idx[c.lower()] = (f"/aide/{rel}", html.unescape(titre.group(1)).split(" — ")[0])
    return idx


def fiches_citees(corps, idx):
    """Fiches des macros citées dans la leçon (<code>macro</code> ou \\mathit{macro}), dans l'ordre d'apparition."""
    vus = {}
    for m in re.finditer(r"<code>([^<]+)</code>|\\mathit\{([A-Za-z]+)\}", corps):
        for mot in re.findall(r"[A-Za-z]\w*", m.group(1) or m.group(2)):
            if mot.lower() in idx and idx[mot.lower()][0] not in vus:
                vus[idx[mot.lower()][0]] = (idx[mot.lower()][1], mot)
    return vus


def gabarit(titre, contenu, *, slug="", description="", profondeur=0, courant="", math=False, tete="", image=APERCU, ld=None):
    nav = "".join(f'<a href="{u}"{" aria-current=\"page\"" if u == courant else ""}>{esc(n)}</a>' for n, u in NAV)
    titre_complet = f"{titre} – Des maths dans Word" if slug else "Des maths dans Word – WordMat, Maxima et GeoGebra"
    canon = f"{DOMAINE}/{slug + '/' if slug else ''}"
    desc = description or "Faire des mathématiques dans Word avec WordMat, Maxima et GeoGebra : leçons en vidéo, fiches d'aide des macros et calculatrice en ligne."
    page = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(titre_complet)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{canon}">
<meta property="og:title" content="{esc(titre)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:type" content="{'article' if ld else 'website'}">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Des maths dans Word">
<meta property="og:image" content="{image}">
<meta name="twitter:card" content="summary_large_image">{ld_json(ld)}
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v={VERSION}">
{MATHJAX if math else ""}{tete}
<script defer src="/assets/site.js?v={VERSION}"></script>
{COMPTEUR}
</head>
<body>
<a class="aller-contenu" href="#contenu">Aller au contenu</a>
<header class="site"><div class="conteneur">
  <a class="marque" href="/"><span class="logo" aria-hidden="true">∑</span>Des maths dans Word</a>
  <nav class="principal" aria-label="Navigation principale">{nav}</nav>
</div></header>
{contenu}
<footer class="site"><div class="conteneur">
  <span>mathword.fr — Des maths dans Word</span>
  <span>Contact : <a href="mailto:contact@mathword.fr">contact@mathword.fr</a> · <a href="/plan-du-site/">Plan du site</a></span>
</div></footer>
</body>
</html>
"""
    return relatif(page, profondeur)


def ld_json(ld):
    if not ld:
        return ""
    return '\n<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False).replace("</", "<\\/") + "</script>"


def donnees_lecon(slug, meta, corps, rubrique):
    """Données structurées d'une leçon (schema.org) : ressource pédagogique, et sa vidéo YouTube s'il y en a une."""
    url = f"{DOMAINE}/{slug}/"
    ld = {"@context": "https://schema.org", "@type": "LearningResource", "name": meta.get("titre_page") or meta["titre"],
          "description": meta.get("description", ""), "url": url, "inLanguage": "fr", "isAccessibleForFree": True,
          "learningResourceType": "Leçon", "datePublished": meta["date"], "dateModified": meta.get("modifie") or meta["date"],
          "isPartOf": {"@type": "WebSite", "name": "Des maths dans Word", "url": f"{DOMAINE}/"}}
    if rubrique:
        ld["about"] = rubrique
    vids = re.findall(r'data-youtube="([\w-]{11})"', corps)
    if vids:
        ld["video"] = [{"@type": "VideoObject", "name": meta["titre"] + (f" ({i + 1})" if len(vids) > 1 else ""),
                        "description": meta.get("description") or meta["titre"],
                        "thumbnailUrl": f"https://i.ytimg.com/vi/{v}/hqdefault.jpg", "uploadDate": meta["date"],
                        "embedUrl": f"https://www.youtube-nocookie.com/embed/{v}", "url": f"https://www.youtube.com/watch?v={v}"}
                       for i, v in enumerate(vids)]
    image = f"https://i.ytimg.com/vi/{vids[0]}/hqdefault.jpg" if vids else APERCU
    return ld, image


def ecrire(chemin_rel, texte):
    f = DOCS / chemin_rel
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(texte, encoding="utf-8", newline="\n")


def construire_pages():
    ordre = [s for _, _, pages in PLAN for s in pages]
    rubrique = {s: r for r, _, pages in PLAN for s in pages}
    metas = {}
    idx = index_fiches()
    for f in sorted((SRC / "pages").glob("*.html")):
        slug = f.stem
        meta, corps = lire_page(slug)
        metas[slug] = meta
        ld, image = donnees_lecon(slug, meta, corps, rubrique.get(slug))
        cites = fiches_citees(corps, idx)
        if cites:  # renvoi vers les fiches d'aide des macros utilisées dans la leçon
            items = "".join(f'<li><a href="{u}">{esc(t)}</a> — <code>{esc(c)}</code></li>' for u, (t, c) in cites.items())
            corps = corps.rstrip() + f'\n<section class="fiches-lecon"><h2>Les fiches d\'aide de cette leçon</h2>\n<ul>{items}</ul></section>\n'
        corps = re.sub(r'<div class="video" data-youtube="([\w-]{11})"></div>', video, corps)
        math = bool(re.search(r"\\\[|\\\(|\$\$", corps))
        h1 = meta.get("titre_page") or meta["titre"]
        fil = '<p class="fil"><a href="/">Accueil</a> › <a href="/plan-du-site/">Leçons</a>' + (f" › {esc(rubrique[slug])}" if slug in rubrique else "") + "</p>"
        suite = ""
        if slug in ordre:
            i = ordre.index(slug)
            prec = ordre[i - 1] if i > 0 else None
            suiv = ordre[i + 1] if i + 1 < len(ordre) else None
            g = f'<a href="/{prec}/">← {esc(lire_page(prec)[0]["titre"])}</a>' if prec else "<span></span>"
            d = f'<a href="/{suiv}/">{esc(lire_page(suiv)[0]["titre"])} →</a>' if suiv else "<span></span>"
            suite = f'<nav class="suite" aria-label="Leçon précédente et suivante">{g}{d}</nav>'
        date_txt = f'<p class="date">Publié le {fr_date(meta["date"])}' + (f' · mis à jour le {fr_date(meta["modifie"])}' if meta.get("modifie") and meta["modifie"] != meta["date"] else "") + "</p>"
        contenu = f'<main class="article" id="contenu">\n{fil}\n<h1>{esc(h1)}</h1>\n{date_txt}\n{corps.strip()}\n{suite}\n</main>'
        courant = f"/{slug}/" if any(u == f"/{slug}/" for _, u in NAV) else "/plan-du-site/"
        ecrire(f"{slug}/index.html", gabarit(meta["titre"], contenu, slug=slug, description=meta.get("description", ""), profondeur=1, courant=courant, math=math,
                                                   image=image, ld=ld if slug in rubrique else None))
    return metas


MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split()


def fr_date(iso):
    a, m, j = iso.split("-")
    return f"{int(j)}{'er' if j == '01' else ''} {MOIS[int(m) - 1]} {a}"


def construire_plan(metas):
    blocs = []
    for rub, _, pages in PLAN:
        items = "".join(f'<li><a href="/{s}/">{esc(metas[s]["titre"])}</a></li>' for s in pages)
        blocs.append(f"<h2>{esc(rub)}</h2>\n<ul>{items}</ul>")
    items = "".join(f'<li><a href="{u}">{esc(t)}</a> — {esc(d)}</li>' for _, t, d, u in OUTILS)
    blocs.append(f"<h2>Outils et documentation</h2>\n<ul>{items}</ul>")
    blocs.append('<h2>À propos</h2>\n<ul><li><a href="/qui-suis-je/">Qui suis-je ?</a></li><li><a href="mailto:contact@mathword.fr">Me contacter</a></li></ul>')
    contenu = ('<main class="article plan" id="contenu">\n<p class="fil"><a href="/">Accueil</a></p>\n<h1>Plan du site</h1>\n'
               '<p class="date">Toutes les leçons, dans l\'ordre conseillé. Chaque leçon s\'accompagne d\'une vidéo.</p>\n' + "\n".join(blocs) + "\n</main>")
    ecrire("plan-du-site/index.html", gabarit("Plan du site", contenu, slug="plan-du-site", profondeur=1, courant="/plan-du-site/",
                                             description="Toutes les leçons du site : WordMat, équations, inéquations, nombres, analyse, suites, probabilités, statistiques, algèbre linéaire."))


def construire_accueil(metas):
    t = (SRC / "accueil.html").read_text(encoding="utf-8")
    cartes = "".join(f'<a class="carte" href="{u}"><span class="etiquette">{esc(e)}</span><h3>{esc(ti)}</h3><p>{esc(d)}</p></a>' for e, ti, d, u in OUTILS)
    themes = ""
    for rub, img, pages in PLAN:
        items = "".join(f'<li><a href="/{s}/">{esc(metas[s]["titre"])}</a></li>' for s in pages)
        themes += f'<div class="theme"><img src="{img}" alt="" loading="lazy"><div><h3>{esc(rub)}</h3><ul>{items}</ul></div></div>'
    t = t.replace("{{OUTILS}}", cartes).replace("{{THEMES}}", themes)
    # anciens liens https://mathword.fr/?page_id=NNN
    carte_ids = json.dumps({str(k): v for k, v in PAGE_IDS.items()})
    tete = f"<script>(function(){{var m=/[?&]page_id=(\\d+)/.exec(location.search),t={carte_ids};if(m&&t[m[1]])location.replace(t[m[1]]+'/');}})();</script>"
    ecrire("index.html", gabarit("Accueil", t, profondeur=0, tete=tete))


def construire_annexes(metas):
    # redirections des adresses renommées
    for ancien, nouveau in REDIRECTIONS.items():
        ecrire(f"{ancien}/index.html", f'<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Page déplacée</title>'
                                       f'<link rel="canonical" href="{DOMAINE}/{nouveau}/"><meta http-equiv="refresh" content="0; url=../{nouveau}/">'
                                       f'</head><body><p>Cette page a déménagé : <a href="../{nouveau}/">{DOMAINE}/{nouveau}/</a></p></body></html>\n')
    # page 404 (GitHub Pages la sert telle quelle : liens absolus)
    contenu = ('<main class="article" id="contenu"><h1>Page introuvable</h1><p>Cette adresse n\'existe pas (ou plus) sur le site.</p>'
               '<p><a class="bouton plein" href="/">Revenir à l\'accueil</a> &nbsp; <a href="/plan-du-site/">Voir le plan du site</a></p></main>')
    p404 = gabarit("Page introuvable", contenu, slug="404", profondeur=0)
    p404 = re.sub(r'\b(href|src)="\./', r'\1="/', p404).replace('/index.html"', '/"')
    ecrire("404.html", p404)
    # plan pour les moteurs de recherche
    urls = [""] + ["plan-du-site/"] + [f"{s}/" for s in sorted(metas)]
    modif = {f"{s}/": metas[s].get("modifie") or metas[s]["date"] for s in metas}
    lignes = "".join(f"<url><loc>{DOMAINE}/{u}</loc>{'<lastmod>' + modif[u] + '</lastmod>' if u in modif else ''}</url>" for u in urls)
    ecrire("sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{lignes}</urlset>\n')
    ecrire("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {DOMAINE}/sitemap.xml\nSitemap: {DOMAINE}/aide/sitemap.xml\n")
    # fichiers à servir à la racine tels quels (vérification Bing Webmaster Tools...)
    for f in (SRC / "racine").glob("*"):
        if f.is_file():
            shutil.copy2(f, DOCS / f.name)
    ecrire(".nojekyll", "")
    ecrire("CNAME", "mathword.fr\n")  # domaine personnalisé de GitHub Pages (bascule du 06/12/2026)


IGNORES = {".site-mathword", ".nojekyll"}


def copier_dossier(src, dst):
    """Synchronise dst sur src fichier par fichier (OneDrive refuse souvent de supprimer un dossier entier)."""
    voulus = set()
    for f in src.rglob("*"):
        if f.is_dir() or f.name in IGNORES:
            continue
        rel = f.relative_to(src)
        voulus.add(rel)
        cible = dst / rel
        if cible.exists() and cible.stat().st_size == f.stat().st_size and cible.stat().st_mtime >= f.stat().st_mtime:
            continue
        cible.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(f, cible)
    if dst.exists():
        for f in sorted(dst.rglob("*"), reverse=True):
            if f.is_file() and f.relative_to(dst) not in voulus:
                f.unlink()
            elif f.is_dir() and not any(f.iterdir()):
                try:
                    f.rmdir()
                except OSError:
                    pass


if __name__ == "__main__":
    # empreinte de site.css + site.js : change dès que l'un des deux change (les navigateurs rechargent alors)
    import hashlib
    VERSION = hashlib.sha1(b"".join((SRC / "assets" / n).read_bytes() for n in ("site.css", "site.js"))).hexdigest()[:8]
    DOCS.mkdir(exist_ok=True)
    for f in ("assets", "medias"):
        copier_dossier(SRC / f, DOCS / f)
    metas = construire_pages()
    construire_plan(metas)
    construire_accueil(metas)
    construire_annexes(metas)
    if "--sans-aide" not in sys.argv:
        if not AIDE.exists():
            sys.exit(f"Dossier introuvable : {AIDE}")
        copier_dossier(AIDE, DOCS / "aide")
        print(f"/aide recopié depuis {AIDE}")
    print(f"{len(metas)} pages + accueil + plan construits dans {DOCS}")
