# Photos des tendances — Pexels + filtre thermique

Chaque tendance publiée a une vraie photo, choisie automatiquement sur Pexels à partir de mots-clés visuels, copiée dans notre stockage et affichée avec un filtre « caméra thermique ».

## 0. La règle (décision du 06/12/2026)

**Une seule règle : automatisé et légal.** Tout le reste de ce fichier décrit l'état actuel et peut évoluer dans ce cadre (autres banques, requêtes qui nomment le sujet, choix par vision).

- **Automatisé** : aucune image choisie ou ajoutée à la main ; l'admin peut seulement passer à la suivante ou retirer (« Next photo », « Remove photo »).
- **Légal** : licence lue par API au moment du choix et gardée avec l'image ; elle doit permettre l'usage commercial (site, API, posts) **et** la modification (filtre thermique). CC0, domaine public, CC BY, CC BY-SA, licence Pexels : oui. NC, ND, « fair use », « editorial only », kits presse : non. Crédit affiché selon la licence.
- Citer la source ne vaut pas licence : jamais d'image trouvée au hasard sur le web, ni de capture ou de visuel officiel sans licence libre. Pas de personne privée reconnaissable (droit à l'image).
- Toute nouvelle banque passe par `docs/sources.md` avant d'être branchée.
- Au moindre doute sur une image : pas d'image (dégradé de repli).

## 1. Requêtes de photos (`image_query`)

- Produites par l'analyse quotidienne (§ 6 de CLAUDE.md) : 2 ou 3 requêtes en anglais, de la meilleure à la moins bonne, séparées par « | » et rangées dans la colonne `image_query` (une seule pour les tendances d'avant le 06/12/2026, `parseImageQueries` lit les deux).
- Chaque requête : 2 à 6 mots, une scène réelle et bien éclairée (une photo sombre sort presque noire du filtre).
- L'IA part du `why` du jour. La première requête peut nommer le sujet ou son cadre réel quand un photographe a pu le prendre (une ville, un sport, un type d'appareil, un festival) ; les autres sont des clins d'œil que les fans reconnaissent :
  - « Fortnite », nouvelle saison → `storm clouds green field | llama portrait bright sky | teenagers gaming couch`
  - « Black Friday » → `shopping bags city street | store sale crowd`
- Jamais de requête qui demande un visuel officiel : il n'est jamais sous licence libre.
- Contrôle (`checkImageQueries`, testé), requête par requête : lettres latines et chiffres, 2 à 6 mots, aucun mot de `src/lib/blocklist.ts`, aucun mot qui demande un visuel officiel (logo, screenshot, cover, poster, character, gameplay…). Les 3 premières valides sont gardées ; aucune → requête par défaut de la catégorie (`CATEGORY_IMAGE_QUERY` dans `src/lib/images/queries.ts`).

## 2. Recherche et copie

- `PEXELS_API_KEY` dans `.env.example`, vide. Ne jamais inventer de clé.
- `src/lib/images/pexels.ts` : `GET https://api.pexels.com/v1/search?query=…&orientation=landscape&per_page=15&size=large`, en-tête `Authorization: <clé>`, délai 10 s. Une erreur, un 429 ou l'absence de clé ne font jamais échouer le pipeline : tendance publiée sans photo.
- Candidates (`attachPhoto`) : une recherche par requête de l'analyse, puis la requête de la catégorie (4 recherches au plus) ; dans chaque résultat, les 4 premières photos utilisables (`usablePhotos` : ni utilisée dans les 30 derniers jours, ni trop sombre — `avg_color` de luminosité < 0,12, `MIN_BRIGHTNESS`), 12 au plus en tout.
- **Choix par vision** (`src/lib/images/vision.ts`) : un appel `generateStructured` par nouvelle tendance, modèle léger (`AI_VISION_MODEL`, `claude-haiku-5-5` par défaut), sans réflexion, avec les vignettes `src.medium` de Pexels. Chaque photo reçoit un score de 0 à 10 (lien avec la tendance du jour, lisibilité dans le filtre) et deux drapeaux : `brand_or_text` (logo, marque, texte lisible, écran de jeu ou d'appli) et `private_person` (visage reconnaissable en gros plan). `rankByVision` (pur, testé) écarte les photos marquées, classe les autres (score, puis paysage d'au moins 1600 px, puis ordre des requêtes) et garde la meilleure si elle atteint **6/10** (`MIN_VISION_SCORE`) ; sinon **pas de photo** (dégradé de repli, journal `no_good_photo`). Les photos classées sont gardées dans cet ordre pour « Next photo ».
- Vision indisponible (pas de `ANTHROPIC_API_KEY`, `IMAGE_VISION=false`, plafond de dépense atteint, erreur) : première photo utilisable, de préférence en paysage d'au moins 1600 px (`pickPhoto`), comme avant.
- Copie : télécharger `src.large2x` dans Supabase Storage (bucket public `trend-images`, nom `{slug}-{pexels_id}.jpg`). Le site et l'API ne servent jamais l'adresse de Pexels.
- Table `trend_images` : `trend_id`, `pexels_id`, `storage_path`, `width`, `height`, `avg_color`, `alt` (le `alt` de Pexels, sinon `image_query`), `photographer`, `photographer_url`, `pexels_url`, `query`, `active`, `created_at` ; une image active par tendance.
- Volume : 4 recherches Pexels et un appel de vision au plus par **nouvelle** tendance, pendant l'analyse quotidienne (80 recherches par jour au plus, sous la limite de 200 par heure ; vision de l'ordre d'un centime par jour). Jamais pendant une visite ni une requête d'API.
- Admin : « Next photo » (photo suivante des résultats gardés, sinon nouvelle recherche) et « Remove photo ».
- `docs/sources.md` : Pexels avec la date de lecture, le lien vers les conditions et ce qui est permis (usage commercial, crédit, limites). Vérifier sur la page officielle avant d'écrire.

## 3. Crédit

- Sous chaque photo en grand : « Photo: {photographer} on Pexels », nom lié à `photographer_url`, « Pexels » lié à `pexels_url`. Vignettes : crédit dans le `title` et sur la page de la tendance.
- Pied de page : « Photos provided by Pexels » avec lien.
- API `v1` : `image: { url, width, height, alt, avg_color, credit: { name, url }, source_url } | null`. Un client qui affiche l'image affiche le crédit.

## 4. Filtre thermique

Composant `ThermalImage` (`src/components/ThermalImage.tsx`) : `next/image` (`alt` obligatoire, dimensions connues) passé dans un filtre SVG en trois étapes : niveaux de gris → **courbe de tonalité de la photo** → palette. Palettes, courbe et tables dans `src/lib/images/thermal.ts` (pur, testé), partagé avec les images Open Graph.

**Courbe de tonalité** (`toneCurve`) : sans elle, la couleur dépend de la luminosité brute, et la médiane des photos va de 4 % à 67 % (mesuré sur les photos du 26/11) : une photo sombre sortait toute bleu nuit, une claire toute jaune. On égalise donc partiellement l'histogramme de chaque photo (70 % égalisation, 30 % photo d'origine, `TONE_STRENGTH`) : 11 valeurs de 0 à 1, calculées avec `sharp` à la copie (`toneOf`, vignette de 128 px) et gardées dans `trend_images.tone`. Les photos sans courbe (copiées avant, calcul en échec) sont rattrapées par le rafraîchissement horaire (`backfillTones`, 20 par passage). Le composant écrit pour chaque photo deux filtres (`#th-n-<clé>`, `#th-d-<clé>`, clé = empreinte de la courbe) et les passe en variables CSS (`--th-night`, `--th-day`) ; sans courbe, il retombe sur les filtres communs `#thermal` et `#thermal-day`. La courbe ne sort jamais dans l'API (`toPublicTrend` la retire).

Filtres communs, définis une seule fois dans le layout (sans courbe de tonalité) :

```html
<svg width="0" height="0" aria-hidden="true" style="position:absolute">
  <filter id="thermal" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer>
      <feFuncR type="table" tableValues="0.043 0.141 0.482 0.894 1 1"/>
      <feFuncG type="table" tableValues="0.039 0.341 0.235 0.208 0.478 0.847"/>
      <feFuncB type="table" tableValues="0.071 1 1 0.549 0.102 0.302"/>
    </feComponentTransfer>
  </filter>
</svg>
```

Correspondance : noir → `heat-0` → `heat-1` → `heat-2` → `heat-3` → `heat-4` (zones claires = zones chaudes).

Thème `day` : palette day (`DAY_PALETTE`, filtre `#thermal-day` ou `--th-day`) : mêmes couleurs dans le même ordre, éclaircies, et les ombres partent d'un indigo moyen (`#5a4fc4`) au lieu du noir : `#5a4fc4` → `#6f8fff` → `#ad8cff` → `#f58fbe` → `#ffb27a` → `#fff0b8`. La photo est affichée pleinement, sans opacité (l'ancienne photo night estompée à 45 % sortait grise et terne, parfois presque invisible). Voiles clairs, texte, stickers et boutons « on photo » à l'encre, crédit sur pastille claire. Les images Open Graph et la carte partageable restent en palette night, avec la même courbe de tonalité (calculée à la volée par `sharp`).

- Prop `variant: "thermal" | "natural" | "cooled"` (`thermal` par défaut ; `natural` pour l'aperçu admin ; `cooled` = niveaux de gris atténués pour les tendances passées).
- Pendant le chargement : fond `avg_color` passé dans le même dégradé, sans saut de mise en page.
- Sans photo : dégradé chaud jaune → orange → violet (`heat-4` → `heat-1`), le même pour toutes les catégories. Jamais d'image cassée.
- Le texte posé sur une photo l'est toujours sur un voile (sombre en `night`, clair en `day`, classe `tr-on-photo`) : contraste 4,5:1.
- Utilisé : héros de la page d'une tendance, cartes story (60 % du haut), vignettes des classements, panneau pays, `AngleCard`, tendances liées, images Open Graph (filtre appliqué au rendu côté serveur avec `sharp`).

## 5. Tests

`checkImageQuery`, `checkImageQueries`, `parseImageQueries`, `rankByVision`, `usablePhotos`, `pickPhoto` (déjà utilisées, trop sombres, format, liste vide), client Pexels avec HTTP simulé (200, 429, délai, sans clé), champ `image` de l'API (présent ou `null`, sans `tone`), `toneCurve` / `isTone` / `thermalLut` / palettes (`thermal.test.ts`).
