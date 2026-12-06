"""Vérifie que chaque lien et image relatif des pages du site (hors /aide) pointe vers un fichier existant de docs/."""
import re, sys
from pathlib import Path
from urllib.parse import unquote

DOCS = Path(__file__).resolve().parent.parent / "docs"
erreurs = 0
externes = set()
for f in DOCS.rglob("*.html"):
    if "aide" in f.relative_to(DOCS).parts[:1]:
        continue
    t = f.read_text(encoding="utf-8")
    for attr, url in re.findall(r'\b(href|src)="([^"]+)"', t):
        if url.startswith(("http:", "https:", "mailto:", "#", "data:")):
            if "mathword.fr" in url and not url.startswith("https://mathword.fr/sitemap") and "canonical" not in t[max(0, t.find(url) - 40):t.find(url)]:
                externes.add(url)
            continue
        if f.name == "404.html" and url.startswith("/"):
            cible = DOCS / unquote(url.lstrip("/").split("#")[0].split("?")[0])
        else:
            cible = (f.parent / unquote(url.split("#")[0].split("?")[0])).resolve()
        if cible.is_dir():
            cible = cible / "index.html"
        if not cible.exists():
            erreurs += 1
            print(f"MANQUANT  {f.relative_to(DOCS)} -> {url}")
print("liens absolus vers mathword.fr :", *sorted(externes), sep="\n  ") if externes else None
print(f"{erreurs} lien(s) cassé(s)")
sys.exit(1 if erreurs else 0)
