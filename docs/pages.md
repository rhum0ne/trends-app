# Pages publiques — trends°

Toutes les pages partagent l'**en-tête** (68 px, fine bordure basse : logo `trends°`, navigation Today · What to post · This week · By category · By country · API, la page en cours à l'encre (« By category » aussi sur les pages tendance, qui sont sous `/trends`), pastille « Powered by upTake ») et le **pied de page** sur une ligne (logo, « The internet's weather report, for makers. » ; « What to post today » et « This week » (liens vers `/today` et `/this-week`), « Data: Google Trends · Photos: Pexels » avec liens, RSS, Report a trend, bouton de thème Night/Day mode, « Powered by upTake »). Plus de ticker LIVE (retiré le 05/12/2026).

Données : uniquement ce que sert notre propre API (`src/lib/trends/queries.ts` appelé par les pages et par `/api/v1`, mêmes fonctions). Pages rendues côté serveur, revalidées toutes les 10 minutes.

## `/` — accueil

De haut en bas :

Contenu dans `HomeView` (`src/components/site/HomeView.tsx`), la page ne fait que lire les données. Sections espacées de 72 px.

1. **Héros, centré et sans photo** (`HomeHero`, `HeroThermalWord`, `HeatScale`)
   - Ligne mono « RIGHT NOW · WORLDWIDE · #1 IN {n} OF {total} COUNTRIES » (la dernière partie seulement si la tendance est n° 1 quelque part ; « UPDATED {date} » si la journée garde la veille).
   - Le titre (`h1`) en Archivo condensé 800, `clamp(120px, 24vw, 300px)`, interligne 0,8, réduit pour un mot long. Rempli d'un dégradé thermique (`background-clip: text`, 250 %, qui ondule sur 7 s) dont les couleurs suivent le niveau (`lv0`…`lv4` : cold heat-0/heat-1, mild heat-0 → heat-2, warm heat-0 → heat-2 + heat-3, hot heat-1 → heat-4, scorching heat-2 → heat-4). En `day`, l'orange est assombri vers l'encre et le jaune réservé au halo, pour rester lisible sur fond clair.
   - Derrière, un halo radial flou (36 px) de la couleur du niveau qui grossit et s'atténue sur 4 s. Degré en exposant (Martian Mono 700, `clamp(28px, 4vw, 48px)`, couleur du niveau ; pastille en `day` pour hot et scorching), qui compte de 0 en 400 ms au montage (`requestAnimationFrame`), valeur directe si le mouvement est réduit.
   - Stickers catégorie (−6°, coin haut gauche) et Brand-safe / Caution (+4°, coin bas droit).
   - Échelle thermique (640 px au plus) : segments aux seuils 0 / 40 / 60 / 75 / 90, curseur blanc à `left: {heat}%` qui glisse depuis 0 en 400 ms, libellés à leur seuil (le niveau actuel en gras ; seuils seuls sous 520 px).
   - Phrase « why » (18/27, 600 px au plus), prévision 5 jours sur une ligne mono (`today 63° → sun 40° → …`, chaque degré dans une petite pastille de sa couleur).
   - Boutons « Read the trend » (primary, le seul de l'écran) et « N ways to post about it » (line).
2. **« also heating up »** : une seule rangée de cartes story (`TrendCard`, photo thermique, barres, pays, stickers, titre, why sur 3 lignes, degré, statut). Jusqu'à 10 tendances dans la page ; 2, 3, 4 ou 5 visibles selon la largeur (620, 860, 1100 px), les autres masquées (`display: none`, donc hors du parcours clavier). Jamais de deuxième rangée ni de carte coupée. Liens « What to post today → » (`/today`) et « See the week → » (`/this-week`).
3. **Deux colonnes** (1,5fr / 1fr, empilées sous 860 px), panneaux `surface` arrondis à 14 px :
   - **« this week, worldwide »** (`id="week"`) : classement de la semaine (`TrendRow` sans vignette : rang, ▲ / ▼ / NEW, nom, `catégorie · pays`, courbe 7 jours, degré), ligne qui change de fond au survol, lien « This week → » vers `/this-week` (classement des 7 derniers jours, différent de la semaine ISO de `/this-week`).
   - **« by country »** (`id="countries"`, `CountryList`) : les 8 pays les plus chauds (code pays en pastille mono, nom, sa tendance la plus chaude, degré), lien vers `/c/{code}` ; « All {n} → » vers `/c`.
4. **Newsletter et API côte à côte** (empilées sous 860 px) :
   - « tomorrow's forecast, by email » (si `NEWSLETTER=true` et Resend configuré, `docs/distribution.md`) : carte sombre (jetons `night` forcés, rayon 24), email et bouton sur une ligne, case de consentement dessous. Seule newsletter de la page (plus dans le pied).
   - « the forecast, as json » (`id="api"`) : carte claire, extrait `curl` raccourci (titre, chaleur, niveau, prévision de la tendance du jour), « Read the API docs → ». Pleine largeur si la newsletter est fermée.
5. Pied de page.

Sans tendance du jour (pipeline en échec) : la dernière tendance encore valide avec « Updated {date} ». Jamais de page vide.

- **Sans aucune prévision publiée** (premier jour, base vide) : écran `EmptyForecast` qui dit l'état réel, avec les règles du superviseur (`forecastStatus`) : analyse en cours, prochaine prévision à 06:30 (heure de Paris et UTC), en retard avec l'heure du prochain essai, ou reportée au lendemain. La page se recharge seule (30 s pendant l'analyse). Puis « how it works » en trois étapes et l'échelle de chaleur ; un seul bouton principal, « Explore the API ».

## Adresses

- Une tendance : **`/trends/{catégorie}/{slug}`** (par exemple `/trends/sport/psg`). La catégorie de l'adresse (`trends.url_category`) est celle de la première publication, figée par un déclencheur en base comme le slug : si une nouvelle analyse change la catégorie, le sticker et les listes suivent, l'adresse ne bouge pas. Une adresse avec une autre catégorie redirige vers la bonne (308).
- Une catégorie : `/trends/{catégorie}` ; toutes : `/trends`. Pas de sous-catégorie (taxonomie à décider, pages trop souvent vides avec 10 tendances par jour).
- Anciennes adresses `/t/{slug}`, `/t/{slug}/card`, `/t/{slug}/og` : 301 vers les nouvelles, paramètres `utm` conservés (liens déjà partagés, emails, posts, upTake).
- Construction des adresses : uniquement `src/lib/trends/paths.ts` (`trendPath`, `categoryPath`). L'API sert `url` (adresse absolue) dans chaque tendance.

## `/trends` et `/trends/{catégorie}` — catégories

- `/trends` : les 12 catégories en grille, celles qui chauffent aujourd'hui d'abord (nom en grand, « N today » ou « N in 30 days », tendance la plus chaude du jour avec son degré).
- `/trends/{catégorie}` : fil d'Ariane Today / Categories / {Category}, ligne mono (tendances du jour, sur 30 jours), nom en grand ; « today » (cartes story, toutes, en grille) ; « this week » (classement de la semaine filtré, sans flèche : le rang de la veille n'a pas de sens après filtrage) et « last 30 days » (lignes sans rang, « Last seen {date} ») côte à côte. `ItemList` en JSON-LD. `noindex` tant que la catégorie a moins de 3 tendances sur 30 jours (même règle dans le sitemap). Une catégorie inconnue → 404.
- Les listes d'une catégorie suivent `url_category`, pour que la page soit le vrai parent de ses adresses.
- Mise en avant : rangée « by category » sur l'accueil (catégories actives sur 30 jours, « All categories → ») ; sticker de catégorie cliquable dans le héros de l'accueil et de la page tendance ; fil d'Ariane de la page tendance. Dans les cartes et les lignes, le sticker reste un simple texte (pas de lien dans un lien).

## `/trends/{catégorie}/{slug}` — une tendance

1. Fil d'Ariane : Today / {Category} (lien vers `/trends/{catégorie}`) / {title}.
2. **Héros** : photo thermique en fond, stickers, titre géant, why, quatre chiffres (chaleur, variation depuis la veille, première apparition, « ~N days before it cools »), boutons « See 3 post angles » (primary) et « Share the card ». À droite, la **carte story partageable** (9:16) ; « Share the card » télécharge une image PNG de la carte (rendue côté serveur, `next/og`, avec « trends.uptake.me » dessus) ou ouvre le partage natif sur téléphone.
3. **Courbe de chaleur** (`HeatCurve`) : 7 jours mesurés (trait coloré par l'échelle thermique, aire légère) et 4 jours de prévision en pointillés sur fond `surface-2` ; repères 40°, 60°, 75°, 90° ; titre parlant (« peak tomorrow, then it cools ») choisi par règle selon la prévision, jamais par l'IA ; légende Measured / Forecast ; phrase qui explique la chaleur.
4. **« where it's hot »** : les 8 pays les plus chauds, drapeau, nom, barre de chaleur colorée, degré ; mention « #2 there » quand la tendance n'est pas n° 1 du pays ; lien « All countries ».
5. **« audiences »** : 2 à 4 audiences avec leur part (barres), mention « estimated ».
6. **« 3 ways to post about it »** : `AngleCard` (photo thermique, sticker, titre, exemple, réseaux conseillés, « Copy » et « Write it in upTake » avec le lien suivi). Phrase d'en-tête : « Talk about the moment, not the brand. »
7. **« brand safety »** : sticker Brand-safe ou Caution et 3 ou 4 règles (ce qu'on peut évoquer, pas de logo ni de visuel, pas de partenariat sous-entendu, le risque de `risk`).
8. **« signals »** : comment la tendance a monté, sans données brutes : facteurs de croissance arrondis (« ▲ ×6.2 in 7 days » pour la recherche, la vidéo, l'actualité selon les sources disponibles), nombre de pays où elle est dans le top 3, heure de mise à jour, liens vers les sources de l'analyse.
9. **« related trends »** : 3 tendances de la même catégorie ou des mêmes pays (vignette, titre, catégorie, degré).
10. Pied de page.

Tendance expirée : même page en version `CooledCard` (photo en gris, « This trend has cooled. It peaked at 91° on Oct 31. », bouton vers aujourd'hui), jamais de suggestion de poster.

## `/today` et `/today/{pays}` — « What to post today » (14/12/2026)

Adresse stable qui répond à une question de maker, mise à jour chaque jour. **Aucune IA** : choix et phrases par règle (`src/lib/trends/editorial.ts`, testé), à partir de l'analyse déjà publiée.

- `<title>` « What to post today: Dec 14, 2026 · trends° » et H1 avec la même date : celle des données affichées. Ligne « Trending topics for makers » au-dessus.
- Intro par gabarit (`todayIntro`) : « 3 topics are hot right now and still have room for your post ».
- **Les 5 du jour** (`pickToday`) : les plus chaudes parmi les tendances **postables** = statut `rising` ou `peaked` (`trendStatus` : nouvelle ou +3° et plus → rising ; stable à ±2° et à 85 % au moins de son maximum sur 7 jours → peaked ; sinon fading), sûres pour une marque, non expirées, pas déjà sous 60° (`cools_in_days` 0). Celles en fin de vie sont exclues. Aucune postable : les 3 plus chaudes sûres pour une marque, avec une intro qui dit que tout refroidit (jamais de page vide).
- Pour chacune : photo thermique (la première en `priority`, les autres en lazy-load), degré (du pays dans une variante pays), pays où elle est la plus chaude (drapeau), **hook** (titre de la 1re idée de post de l'analyse, sinon le `why`), le `why`, la **fenêtre restante** (`windowPhrase` : « Still rising, about 3 days left », « At its peak, post today » ; les jours viennent de `cools_in_days`, jamais inventés), **un angle par type de produit** (`segmentAngles` : SaaS, App, Game, Shop ; un conseil par gabarit plus « Start from: » une des idées de post de l'analyse, en boucle), lien vers la page de la tendance. L'analyse n'a pas de champ `hook` ni `angles_by_segment` : ils sont dérivés par règle, sans changer le schéma de l'IA (décision du 14/12/2026).
- **Sélecteur « I make a… »** (Anything / SaaS / App / Game / Shop) : radios et `:has()` en CSS, **sans JavaScript** ; l'adresse ne change pas, « Anything » (tous les segments) par défaut.
- En bas : « how to turn a trend into a post » (3 étapes fixes, `POST_STEPS`), carte upTake « write this post with your product's numbers in upTake » (lien `?ut=trends&utm_campaign=today`, événement PostHog `uptake_cta_clicked` avec `page`, rien de personnel), liens vers `/this-week`, les catégories et les variantes pays (12 pays les plus chauds).
- **`/today/{pays}`** : même page classée par la chaleur dans le pays, `canonical` vers elle-même ; 404 pour un code inconnu ou un pays sans tendance ce jour-là ; `noindex` sous 7 jours de données (même règle que `/c/{code}`).
- Sans données du jour (avant l'analyse de 06:30) : celles de la veille, avec « Updated yesterday » (ou « Updated {date} »).
- JSON-LD `ItemList` (les tendances affichées) et `BreadcrumbList`. Image Open Graph du jour : celle de la tendance n° 1, ligne « What to post today · {date} » (`today/opengraph-image.tsx`).
- Mise à jour : mêmes lectures en cache que l'accueil (tag `trends`, invalidé juste après chaque analyse).
- Aperçu avec données d'exemple : `/styleguide/today` (avec `/this-week`).

## `/this-week` et `/this-week/{yyyy}-w{ww}` — « Trending topics this week » (14/12/2026)

- Les 10 tendances de la **semaine ISO** en cours (lundi → dimanche), classées par **chaleur cumulée** (somme des chaleurs du jour ; un jour absent compte 0 ; égalité : chaleur maximale) — `rankWeek`, `getIsoWeekTrends`. À ne pas confondre avec le classement de l'accueil (moyenne des 7 derniers jours).
- Chaque ligne : rang, nom, catégorie et pays le plus chaud, **courbe de la semaine** (`WeekCurve`, SVG écrit à la main, jours à venir vides), statut **Rising / Peaked / Fading** lu sur la courbe (`weekStatus`), chaleur maximale de la semaine ; lien vers la page de la tendance.
- Résumé par gabarit (`weekSummary`) : « Gaming leads the week, tech comes second. Hottest: GTA VI at 94°. » (catégories classées par chaleur cumulée ; seuls des chiffres affichés sur la page).
- **Archive** : `/this-week/2026-w50`, une page figée par semaine passée, indexable, `canonical` vers elle-même, liens semaine précédente / suivante. La semaine en cours redirige vers `/this-week` ; une semaine future, avant les premières données ou invalide → 404. `/this-week` liste les semaines passées (`#archive`) et pointe vers la précédente.
- Lundi avant la première analyse : la semaine précédente, avec la mention « This week's first forecast comes out at 06:30 (Paris) ».
- Carte upTake (`?ut=trends&utm_campaign=week`, `uptake_cta_clicked`). JSON-LD `ItemList` et `BreadcrumbList`. Image Open Graph : la n° 1 de la semaine.

## Liens vers les pages fixes

Menu (« What to post », « This week »), pied de page, accueil (« also heating up » et le panneau de la semaine), et chaque page de tendance (« See everything trending today → », « Trending topics this week → »).

## `/c` et `/c/{code}` — pays

- `/c` : toutes les tuiles pays (une cinquantaine), triées par chaleur.
- `/c/{code}` : drapeau et nom, tendance n° 1 du pays en héros réduit, top 10 du jour, classement de la semaine du pays. `noindex` tant que le pays n'a pas 7 jours de données.

## `/archive`

Les tendances du jour des 30 derniers jours, une `CooledCard` ou `TrendCard` par jour.

## `/newsletter`

`noindex`. Confirmation (`?action=confirm&token=…`) et désinscription (`?action=unsubscribe&token=…`) par un bouton, jamais au simple chargement du lien (les robots des messageries ouvrent les liens) ; puis message de résultat (`?done=confirmed|unsubscribed|invalid`).

## `/api`

Documentation de `v1` (points d'accès, champs, limites, exemples), formulaire « Get API access » (liste d'attente en phase 1, clé gratuite en phase 2), rappel « Powered by upTake » obligatoire en gratuit.

## Partage et référencement

- Chaque page a son image Open Graph générée (la carte story de la tendance, 1200×630 et 1080×1920).
- Titres de page : « {topic} is heating up · trends° » (60 caractères au plus) : le sujet court (« Spotify Wrapped 2026 ») plutôt que le titre affiché en grand, sauf s'il dépasse 40 caractères (`trendName`).
- Slugs courts et stables : 5 mots et 40 caractères au plus, tirés du slug proposé par l'analyse (`shortSlug`) ; le slug d'une tendance existante ne change jamais.
- Flux RSS `/feed.xml` (lien `alternate` dans le `<head>` et dans le pied de page). Pied de page : formulaire de newsletter quand elle est ouverte.
- Le script de mesure d'upTake est installé sur le site (lien suivi `?ut=trends` vers upTake).
- **Données structurées** (`src/lib/seo/jsonld.ts`, composant `JsonLd`) : `Organization` (trends°, rattachée à upTake) et `WebSite` sur toutes les pages publiques ; `Article` (titre, `why`, dates de première apparition et de mise à jour, catégorie, photo créditée, sources en `citation`) et `BreadcrumbList` (Today / catégorie / tendance) sur la page d'une tendance ; `ItemList` sur les pages de catégorie ; `ItemList` des tendances sur l'accueil et `/archive`. Jamais de note, d'avis ni de chiffre absent de la page.
- **Robots d'IA** : `htmlLimitedBots` (`src/lib/seo/bots.ts`) leur sert, comme à Bingbot, les métadonnées dans le `<head>` et la page sans streaming ; ils n'exécutent pas le JavaScript.
- **Sitemap** : `/trends` et les catégories indexables (3 tendances sur 30 jours) en plus des tendances et des pays ; `/today` (date de la dernière analyse), les `/today/{pays}` indexables, `/this-week` et chaque semaine passée avec la date de la dernière mise à jour de ses données (`trend_days.updated_at`).
- **IndexNow** : après l'analyse, les nouvelles adresses de tendance, `/`, `/archive`, `/trends` et les catégories touchées.
- **IndexNow (clé)** : fichier de clé à la racine (`/{INDEXNOW_KEY}.txt`, réécrit vers `/api/indexnow-key`), sinon IndexNow refuse les URL hors du dossier de la clé.
