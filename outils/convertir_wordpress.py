"""Conversion unique des pages Elementor exportées (_import/contenu/export-pages) en sources propres.

Produit sources/pages/<slug>.html : une ligne de métadonnées JSON en commentaire, puis le contenu HTML nettoyé.
Copie les images utilisées dans sources/medias/AAAA/MM/.
Lancement : python outils/convertir_wordpress.py
"""
import json, re, shutil, sys
from pathlib import Path
from urllib.parse import urlparse, unquote
from bs4 import BeautifulSoup, NavigableString, Comment

RACINE = Path(__file__).resolve().parent.parent
EXPORT = RACINE / "_import" / "contenu" / "export-pages"
UPLOADS = RACINE / "_import" / "medias" / "uploads"
SORTIE = RACINE / "sources" / "pages"
MEDIAS = RACINE / "sources" / "medias"

# anciens identifiants WordPress -> adresses
PAGE_IDS = {196: "quest-ce-que-wordmat", 208: "qui-suis-je", 211: "", 239: "parametres-de-wordmat-premiere-partie",
            261: "plan-du-site", 294: "presentation-de-wordmat", 336: "simplifications-et-equations", 364: "fonctions-derivees-limites",
            394: "equations", 437: "matrices-premiere-partie", 469: "les-parametres-de-wordmat-partie-2", 517: "arithmetique",
            568: "matrices-deuxieme-partie", 627: "inequations-premiere-partie", 691: "inequations-logarithmiques-et-exponentielles",
            791: "inequations-trigonometriques", 847: "les-nouveautes-de-la-version-1-35-4-de-wordmat", 1064: "wordmath-calculer"}
RENOMMES = {"elementor-page-1064": "wordmath-calculer"}
IGNORES = {"accueil", "plan-du-site"}  # refaites à la main

ATTRS_GARDES = {"a": {"href", "title"}, "img": {"src", "alt", "width", "height"}, "td": {"colspan", "rowspan"}, "th": {"colspan", "rowspan"},
                "ol": {"start", "type"}, "div": {"class"}, "span": set(), "iframe": {"src"}}
medias_copies = {}


def adresse_locale(url):
    """Réécrit un lien vers mathword.fr en lien relatif à la racine du site."""
    if not url:
        return url
    u = urlparse(url)
    if u.netloc not in ("mathword.fr", "www.mathword.fr", "mathwordfr.wpcomstaging.com"):
        return url
    m = re.search(r"page_id=(\d+)", u.query or "")
    if m and int(m.group(1)) in PAGE_IDS:
        s = PAGE_IDS[int(m.group(1))]
        return "/" + (s + "/" if s else "")
    chemin = u.path or "/"
    for ancien, nouveau in RENOMMES.items():
        chemin = chemin.replace("/" + ancien + "/", "/" + nouveau + "/")
    if chemin.startswith("/wp-content/uploads/"):
        return media(chemin)
    return chemin + (("#" + u.fragment) if u.fragment else "")


def media(src):
    """Copie l'original d'une image WordPress et renvoie son adresse dans le nouveau site."""
    u = urlparse(src)
    chemin = unquote(u.path)
    m = re.search(r"/wp-content/uploads/(.+)$", chemin)
    if not m:
        return src
    rel = m.group(1)
    rel = re.sub(r"-\d+x\d+(\.\w+)$", r"\1", rel)  # version redimensionnée -> original
    f = UPLOADS / rel
    if not f.exists():
        f2 = UPLOADS / m.group(1)
        if f2.exists():
            f, rel = f2, m.group(1)
        else:
            print("  ! média introuvable :", rel, file=sys.stderr)
            return src
    cible = MEDIAS / rel
    cible.parent.mkdir(parents=True, exist_ok=True)
    if not cible.exists():
        shutil.copy2(f, cible)
    medias_copies[rel] = f.stat().st_size
    return "/medias/" + rel


def nettoyer(fragment):
    """Nettoie le HTML d'un widget texte : attributs, styles, paragraphes vides."""
    for c in fragment.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()
    for t in fragment.find_all(True):
        if t.name in ("script", "style", "noscript"):
            t.decompose()
            continue
        if t.name == "div" and "mw-formules" in (t.get("class") or []):
            t.attrs = {"class": ["formules"]}
            continue
        gardes = ATTRS_GARDES.get(t.name, set())
        t.attrs = {k: v for k, v in t.attrs.items() if k in gardes}
        if t.name == "a" and t.get("href"):
            t["href"] = adresse_locale(t["href"])
        if t.name == "img" and t.get("src"):
            t["src"] = media(t["src"])
            t["loading"] = "lazy"
        if t.name == "span" and not t.attrs:
            t.unwrap()
    for t in fragment.find_all(["p", "div"]):
        if not t.get_text(strip=True) and not t.find(["img", "iframe"]):
            t.decompose()
    return fragment


def image(widget):
    img = widget.find("img")
    if not img:
        return ""
    src = img.get("data-orig-file") or img.get("src")
    alt = img.get("alt", "")
    if re.match(r"(?i)^(gemini_generated_image|image|img|capture)", alt) or alt == img.get("title"):
        alt_net = ""
    else:
        alt_net = alt
    lien = widget.find("a")
    nom = Path(urlparse(src).path).name.lower()
    # les illustrations décoratives (images générées, carrées) restent petites
    classe = ' class="illustration"' if re.search(r"gemini|generated|arithmetique|image-prof|wordmat|magique|matrice|trigo|inequations|nouveautes|simplification|presentation|sauvegardes", nom) else ""
    balise = f'<img src="{media(src)}" alt="{alt_net}" loading="lazy">'
    if lien and lien.get("href"):
        balise = f'<a href="{adresse_locale(lien["href"])}">{balise}</a>'
    legende = widget.find("figcaption")
    leg = f"<figcaption>{legende.get_text(strip=True)}</figcaption>" if legende and legende.get_text(strip=True) else ""
    return f"<figure{classe}>{balise}{leg}</figure>"


def video(widget):
    reglages = json.loads(widget.get("data-settings") or "{}")
    url = reglages.get("youtube_url", "")
    m = re.search(r"(?:youtu\.be/|v=|embed/)([\w-]{11})", url)
    if not m:
        print("  ! vidéo non reconnue :", reglages, file=sys.stderr)
        return ""
    return f'<div class="video" data-youtube="{m.group(1)}"></div>'


def convertir(fichier):
    texte = fichier.read_text(encoding="utf-8")
    meta = json.loads(re.match(r"<!-- META (.*?) -->", texte).group(1))
    slug = RENOMMES.get(meta["slug"], meta["slug"])
    soupe = BeautifulSoup(texte, "html.parser")
    morceaux = []
    titre_h1 = None
    for w in soupe.select("[data-widget_type], .e-heading-base, .e-paragraph-base"):
        if w.has_attr("data-widget_type"):
            genre = w["data-widget_type"].split(".")[0]
        elif "e-heading-base" in w["class"]:
            if not w.get_text(strip=True):
                continue
            genre, w = "heading", BeautifulSoup(f"<div>{w}</div>", "html.parser").div
        else:
            genre, w = "text-editor", BeautifulSoup(f"<div><p>{w.decode_contents()}</p></div>", "html.parser").div
        corps = w.find(class_="elementor-widget-container") or w
        if genre == "text-editor":
            morceaux.append(nettoyer(corps).decode_contents().strip())
        elif genre == "heading":
            h = corps.find(re.compile(r"^h[1-6]$")) or corps
            niveau = int(h.name[1]) if h.name and h.name[0] == "h" else 2
            txt = h.get_text(" ", strip=True)
            if niveau == 1 and titre_h1 is None:
                titre_h1 = txt
                continue
            niveau = max(2, niveau)
            a = h.find("a")
            contenu = f'<a href="{adresse_locale(a["href"])}">{txt}</a>' if a and a.get("href") else txt
            morceaux.append(f"<h{niveau}>{contenu}</h{niveau}>")
        elif genre == "image":
            morceaux.append(image(corps))
        elif genre == "video":
            morceaux.append(video(w))
        elif genre == "button":
            a = corps.find("a")
            if a and a.get("href"):
                morceaux.append(f'<p class="bouton-lien"><a class="bouton plein" href="{adresse_locale(a["href"])}">{a.get_text(" ", strip=True)}</a></p>')
        elif genre == "animated-headline":
            a = corps.find("a")
            txt = corps.get_text(" ", strip=True)
            morceaux.append(f'<p><a href="{adresse_locale(a["href"])}">{txt}</a></p>' if a else f"<p>{txt}</p>")
        else:
            print("  ! widget inconnu :", genre, file=sys.stderr)
    html = "\n".join(m for m in morceaux if m)
    html = re.sub(r"\n{3,}", "\n\n", html)
    titre = BeautifulSoup(meta["title"], "html.parser").get_text()
    infos = {"titre": titre, "titre_page": titre_h1 if titre_h1 and titre_h1.lower() != titre.lower() else "",
             "description": meta.get("yoast_desc") or "", "date": meta["date"][:10], "modifie": meta["modified"][:10],
             "ancienne_adresse": "/" + meta["slug"] + "/"}
    (SORTIE / f"{slug}.html").write_text(f"<!-- {json.dumps(infos, ensure_ascii=False)} -->\n{html}\n", encoding="utf-8")
    return slug, len(html)


if __name__ == "__main__":
    SORTIE.mkdir(parents=True, exist_ok=True)
    for f in sorted(EXPORT.glob("*.html")):
        if f.stem in IGNORES:
            continue
        slug, n = convertir(f)
        print(f"{slug:50} {n:7}")
    print(f"{len(medias_copies)} images copiées, {sum(medias_copies.values()) / 1e6:.1f} Mo")
