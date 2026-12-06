# mathword.fr — Des maths dans Word

Site statique publié par **GitHub Pages** depuis le dossier `docs/` de la branche `main`.

## Organisation

| Dossier | Contenu |
|---|---|
| `sources/pages/` | une leçon par fichier (`<adresse>.html`) : 1re ligne = métadonnées JSON en commentaire, puis le HTML |
| `sources/accueil.html` | contenu de la page d'accueil |
| `sources/assets/` | `site.css` (charte « Encre »), `site.js` (vidéos YouTube au clic), icône |
| `sources/medias/` | images, rangées comme dans WordPress (`AAAA/MM/`) |
| `sources/racine/` | fichiers servis tels quels à la racine du site (`BingSiteAuth.xml` : vérification Bing Webmaster Tools) |

Référencement : chaque page a une description, une adresse canonique, une image d'aperçu (`assets/apercu.png`, ou la vignette de la vidéo) et des données structurées schema.org. Les leçons se terminent par la liste des fiches d'aide des macros qu'elles citent (`<code>macro</code>` ou `\mathit{macro}`). `robots.txt` déclare `sitemap.xml` et `aide/sitemap.xml` (ce dernier est fabriqué par le Générateur, `outils/site.cjs`).
| `outils/construire.py` | assemble le site dans `docs/` ; le plan des leçons (`PLAN`) et la navigation (`NAV`) sont en tête du fichier |
| `outils/verifier_liens.py` | vérifie que tous les liens et images internes existent |
| `docs/` | **site publié** (généré, ne pas modifier à la main) ; `docs/aide/` est recopié depuis `Documents\MathWord\Site` |

## Écrire une page

- Liens internes depuis la racine : `/equations/`, `/medias/2025/04/image.webp`, `/aide/calculatrice.html`.
- Formules : LaTeX entre `\[ … \]` (bloc, dans `<div class="formules">`) ou `\( … \)` (en ligne) ; MathJax n'est chargé que sur les pages qui en ont.
- Vidéo : `<div class="video" data-youtube="IDENTIFIANT"></div>`.
- Ajouter la page dans `PLAN` (`outils/construire.py`) pour qu'elle apparaisse dans le plan, sur l'accueil et dans les liens précédent/suivant.

## Publier

```
python outils/construire.py
python outils/verifier_liens.py
git add -A
git commit -m "…"
git push
```
GitHub Pages met le site à jour une ou deux minutes après le push.
