# TODO — trends° by upTake

Plan de réalisation du premier jet (PROMPT.md). Coché = fait et vérifié par `pnpm typecheck`, `pnpm lint`, `pnpm test`.
Les vérifications humaines sont dans `CHECKLIST.md`.

## Retours du 06/12
- [x] Logo upTake (repris d'uptake.me, `UptakeMark`) dans la pastille « Powered by upTake » de l'en-tête et dans le pied de page
- [x] « by country » de l'accueil : drapeaux (`Flag`) à la place du code pays
- [x] Noms de tendance avec leur casse (« GTA VI », « Fortnite ») sur le site : `displayTitle` reprend la casse de `topic` ; l'API v1 garde `title` en minuscules
- [x] « also heating up » n'avait qu'une carte : une tendance n'était au « today » que si une source la citait encore le matin même, et l'IA gardait peu de nouveaux sujets. Correctif : report des tendances non expirées des 3 derniers jours (`carry.ts`, testé) et consigne de l'IA « 6 to 10 trends ». Effet visible après la prochaine analyse de 06:30 (ou « Run now »)

## Illustrations — règle du 06/12 : automatisé et légal (CLAUDE.md § 9, `docs/images.md` § 0)
- [x] Requêtes Pexels plus précises : 2 ou 3 requêtes par tendance (« | »), parties du `why` du jour, clins d'œil reconnaissables ; `checkImageQueries` permet le nom du sujet et refuse les mots qui demandent un visuel officiel
- [x] Choix par vision (`src/lib/images/vision.ts`) : vignettes notées par `claude-haiku-5-5` via `generateStructured` (nouvelle option `images`, `thinking: false`), refus si marque/texte ou personne en gros plan ; repli sur la première photo si la vision est indisponible
- [x] Seuil de qualité : sous 6/10, pas de photo (dégradé de repli)
- [ ] Ajuster `MIN_VISION_SCORE` après une semaine de journaux (`vision n/10` et `no_good_photo` dans le rapport de l'analyse)
- [ ] Lire les conditions de Wikimedia Commons (API) et Openverse, les noter dans `docs/sources.md` ; filtrer par licence (commercial + modification) ; utile surtout pour le sport, les lieux, les événements
- [ ] Remplir la ligne Pexels de `docs/sources.md` (encore « à lire »)

## Diffusion Mastodon et Threads (06/12)
- [x] Post quotidien Mastodon (`src/lib/social/mastodon.ts`, drapeau `MASTODON_POSTS`) et Threads (`src/lib/social/threads.ts`, drapeau `THREADS_POSTS`), jeton Threads renouvelé chaque semaine en base (`social_tokens`, migration `20261206010000`)
- [ ] Non testé contre les vraies API : comptes et jetons à créer par l'humain (CHECKLIST)

## Avant de commencer
- [x] Lire `CLAUDE.md` et `docs/`
- [x] Lire la doc de Next.js 16.4 (`node_modules/next/dist/docs/`) : Cache Components, `use cache`, proxy, route handlers, fonts
- [~] Schéma BigQuery `google_trends` : fiche officielle illisible hors console, pas de `gcloud` ici → script `pnpm bq:schema` (lit `INFORMATION_SCHEMA.COLUMNS`) + contrôle des colonnes à chaque collecte. Colonnes supposées notées dans `docs/heat.md`, **à confirmer** (CHECKLIST)

## Étape 1 — Socle
- [x] Next.js 16.4 App Router, TypeScript strict, pnpm, Tailwind 4 avec les jetons night/day
- [x] Archivo via `next/font/google` (axes `wdth` + graisse) ; Martian Mono pour les chiffres et le code depuis la refonte de l'accueil (05/12)
- [x] Styles de `bundle.css` repris dans `globals.css` + composants React
- [x] `.env.example` complet
- [x] `Dockerfile` (standalone), workflow GitHub Actions → `ghcr.io/<owner>/uptake-trends`, `docs/deploy.md`
- [x] `/styleguide` (noindex), deux thèmes côte à côte, données « Example »

## Étape 2 — Base de données
- [x] Migration `0001_init.sql` : toutes les tables, RLS partout, bucket `trend-images`
- [x] Client serveur (clé service) ; types écrits à la main dans `src/lib/supabase/database.types.ts` → à remplacer par `pnpm db:types` une fois le projet créé

## Étape 3 — Collecte
- [x] `normalizeTopic` + tests
- [x] Sources : BigQuery (international + US), Wikipédia, Bluesky, Hacker News ; délai 10 s ; une panne n'arrête pas les autres
- [x] Tests avec réponses simulées
- [x] `pnpm run:daily`

## Étape 4 — Analyse IA et sécurité de marque
- [x] `generateStructured` (seul point d'appel), plafond `AI_DAILY_BUDGET_USD`, suivi du coût dans `ai_usage`
- [x] Recherche web (8 au plus) puis sortie structurée validée par zod
- [x] Contrôles : sources réellement trouvées, chiffres, longueurs, `checkImageQuery`, `blocklist.ts`
- [x] Nouvel essai, repli sur la veille, alerte admin une fois par incident

## Étape 5 — Chaleur, pays, prévision
- [x] `src/lib/heat/` : chaleur, niveaux, heatwave, pays, rangs, prévision, cools in, best window, titre de courbe, `expires_at`, facteurs — tout testé

## Étape 6 — Photos
- [x] Client Pexels, `pickPhoto`, copie dans Storage, `trend_images`, crédit, filtre thermique, repli

## Étape 7 — API v1
- [x] 4 points d'accès, cache 10 min, `powered_by`, limites IP/clé (`plans.ts`), 429 + `Retry-After`, tests du contrat

## Étape 8 — Site public
- [x] `/`, `/t/{slug}`, `/c`, `/c/{code}`, `/archive`, `/api`, en-tête, pied de page, thème, Shuffle, sélection de pays
- [x] Carte story partageable (`next/og`), images Open Graph, sitemap, IndexNow, `noindex`
- [x] Page d'attente quand `PUBLIC_SITE=false`
- [x] Accueil : héros à la hauteur de l'écran (ticker + en-tête + héros visibles sans défiler, vérifié 375×812, 800×600, 1280×720, 1440×900), voiles clairs en thème day, défilement magnétique centré sur les sections (`tr-snap`). Pas encore vu sur `/t/{slug}` et `/c/{code}` avec de vraies données en day (base locale arrêtée)
- [x] Photos thermiques homogènes : courbe de tonalité par photo (`trend_images.tone`, calculée à la copie, rattrapée chaque heure) et palette day dédiée sans opacité (`docs/images.md` § 4) ; vérifié sur les 9 photos de production, night et day
- [x] Icône « t° » générée par `pnpm build:icon` (glyphe Archivo wdth 62 / wght 800 → `<path>`, anneau `heat-4`) : `icon.svg`, `favicon.ico`, `apple-icon.png`, icônes PWA, `og-avatar.png`, `manifest.ts`, section du `/styleguide`

## Étape 9 — Administration
- [x] `/admin` (lien magique, `ADMIN_EMAILS`) : analyse, Hide, Make top, Next photo, Remove photo, Run now, signalements, clés, liste d'attente
- [x] Écran admin revu : vue `AdminDashboard` séparée de la lecture en base, aperçu avec données d'exemple sur `/styleguide/admin` ; page de connexion en carte centrée ; raison d'un lien magique non envoyé dans les journaux du serveur
- [ ] `.tr-wrap`, `.tr-status-dot` (et les autres classes `tr-*` hors `@layer`) l'emportent sur les utilitaires Tailwind (`max-w-*`, `bg-*`) : les passer dans `@layer components` quand on retouchera `globals.css`

## Étape 10 — Tâches planifiées et mise en service
- [x] `/api/cron/daily`, `/api/cron/hourly`, `cron_runs`, ligne cron dans `docs/deploy.md`
- [x] `SETUP.md`, `docs/uptake-integration.md`

## Déploiement Coolify / Supabase auto-hébergé
- [x] Instance dédiée trends° documentée dans Coolify, réseau interne, tunnel SSH et variables sans dépendance à supabase.com
- [x] Image standalone non-root, `/api/health` avec contrôle DB limité à 2 s, GH Actions → GHCR → webhook Coolify
- [x] Procédure de déploiement, DNS, cron, sauvegardes, restauration, mémoire, mise à jour mensuelle et ports publics documentés
- [x] Chargement d'images autorisé depuis `supabase.trends.uptake.me` (ancien nom `api-trends` abandonné) ; panneau pays élargi sous la grille
- [ ] Configuration du VPS, secrets, sauvegardes et vérifications réelles : suivre `CHECKLIST.md`
- [x] Migrations appliquées au démarrage du conteneur (`scripts/migrate.mjs`, `DATABASE_URL` interne)
- [x] Superviseur intégré (`/api/cron/tick` toutes les 5 min) : rattrapage, nouveaux essais espacés, bail en base, incident `daily_missing` ; plus de cron externe
- [x] Écran sans prévision selon l'état réel (en cours, prévue, en retard, reportée) ; thème du système par défaut, suivi en direct
- [x] Analyse incrémentale (sujets nouveaux et tendances à rafraîchir seulement), `AI_EFFORT`, 8 recherches au total relances comprises
- [x] Photo du héros invisible : `.tr-photo { position: relative }` hors calque écrasait `absolute` (0 px de haut) → position par défaut dans `@layer components`. Photos trop sombres écartées (`avg_color`, `MIN_BRIGHTNESS`) ; sans photo, dégradé jaune → orange → violet
- [x] Checkup SEO/GEO (23/11) : robots d'IA en rendu bloquant (`htmlLimitedBots`, `src/lib/seo/bots.ts` : métadonnées dans le `<head>`, contenu sans streaming) ; clé IndexNow à la racine `/{clé}.txt` (en sous-dossier, IndexNow refusait les URL `/t/…`) ; JSON-LD `Organization` + `WebSite` (toutes les pages), `Article` + `BreadcrumbList` (`/t/{slug}`), `ItemList` (accueil, archive) ; canonical de l'accueil. Vérifié en local (GPTBot/ClaudeBot : `<title>` dans le `<head>`, réécriture de la clé) ; JSON-LD d'une vraie tendance non vu en local (base locale en erreur), couvert par les tests
- [x] Page tendance ouverte tout en bas après un clic depuis l'accueil défilé : Next garde l'accueil caché dans le DOM (Cache Components), `html:has(.tr-snap)` restait vrai et le pied de page devenait le seul point d'accroche → `<ScrollSnap />` pose `html[data-snap]` tant que l'accueil est affiché. Cause vérifiée en production (règle neutralisée → page en haut) ; le correctif lui-même n'est pas vu en local (base locale en erreur)
- [x] `docs/api.md` : API `v1` (offres, limites, points d'accès, objet tendance, erreurs), routes du site, administration (Server Actions, pas d'API REST) et routes d'exploitation `CRON_SECRET` ; codes d'erreur vérifiés sur l'API en ligne le 23/11
- [ ] SEO, suite du checkup : soft 404 (`/t/inconnu` et `/c/zz` répondent 200 + `noindex`, `notFound()` sous `<Suspense>`) ; `http → https` en 302 (Traefik) ; repli du ticker « Today's forecast is being prepared. » lu en premier sans JS ; titres sans mot-clé (accueil, `title` au lieu de `topic`) ; `<h1>` « archive » / « by country » ; page publique « How heat works » ; `llms.txt` ; archives mensuelles pour les tendances de plus de 30 jours
- [x] Tendances « cooled » chaque nuit (GTA VI à 30°, 24/11) : `expires_at` tombait à minuit UTC, avant l'analyse de 06:30 → 09:00 heure de Paris (`EXPIRE_AT_PARIS_MINUTES`, heure de l'alerte `daily_missing`). Le rafraîchissement horaire recalcule maintenant aussi la prévision, `expires_at` et le pic (`refreshOutlook`) ; avant, la prévision gardait la chaleur du matin. Testé ; pas vu en production
- [ ] Sans Google, la chaleur plafonne à 40° (étendue et force viennent seulement de Google) : brancher BigQuery (CHECKLIST) ; envisager de reprendre les derniers signaux Google enregistrés quand la lecture du jour échoue
- [ ] Sujets écartés comme sensibles : encore réanalysés chaque jour s'ils restent dans les signaux (coût en recherches). Mémoriser les refus récents si `ai_usage` montre que ça pèse

## Audience : pertinence makers et diffusion (2026-12-05)
Constat : 27 visites en 30 jours (24 directes, 3 LinkedIn), Search Console non branché, 9 tendances sur 15 sont des matchs de foot.
- [x] Note `maker_fit` (0–3) dans l'analyse : 0 jamais publié ; sport plafonné à 2 par jour ; tendance du jour notée 2+ si possible (`selectForMakers`, `pickTop`, aussi dans le rafraîchissement horaire) ; bonus Hacker News dans les candidats ; migration `20261205000000_trends_maker_fit.sql`
- [x] Sujet court (48 car.), slug court (5 mots, 40 car., `shortSlug`), titres de page sur le sujet (`trendName`). Les anciens slugs longs restent (jamais changés)
- [x] Flux RSS `/feed.xml` (14 jours), lien `alternate` et pied de page
- [x] Newsletter à double confirmation (`subscribers`, `/api/subscribe`, `/newsletter`, désinscription RFC 8058), envoi quotidien par Resend, formulaire sur l'accueil (plus dans le pied de page depuis le 05/12), derrière `NEWSLETTER`
- [x] Post Bluesky quotidien (AT Protocol, carte de lien avec `/t/{slug}/og`) derrière `BLUESKY_POSTS` ; kit X / LinkedIn / Threads à copier dans `/admin` ; table `distributions` (un envoi par jour et par canal) ; migration `20261205010000_newsletter_and_social.sql`
- [ ] Non vérifié en vrai : aucun envoi Resend ni post Bluesky fait ici (pas de clés), flux RSS et pages non vus avec de vraies données (base locale en erreur). Formulaire, `/newsletter`, section admin vus en local (styleguide)
- [ ] Prompt `maker_fit` à juger sur une semaine de vraies analyses : part du sport, tendances rejetées « maker_fit 0 » dans `/admin` § Rejected
- [ ] Suite proposée (pas faite) : pages de moments récurrents (Spotify Wrapped, Black Friday, WWDC…), calendrier marketing, lancement (Show HN, Product Hunt), API ouverte / serveur MCP, widget à intégrer

## Refonte de l'accueil (05/12/2026, maquette « trends° — refonte homepage »)
- [x] Ticker LIVE retiré de toutes les pages (`Ticker`, `SiteTicker`, `--ticker-h`), défilement magnétique retiré (`ScrollSnap`)
- [x] Martian Mono (`--font-data`, `--font-code`) pour tous les chiffres et le code ; `.tr-wrap` à 1200 px / 24 px
- [x] Héros centré sans photo : `HomeHero`, `HeroThermalWord` (dégradé thermique, halo, degré qui compte), `HeatScale` (curseur aux vrais seuils, remplace l'ancienne échelle)
- [x] « also heating up » sur une rangée (2 à 5 cartes, jusqu'à 10 dans la page), Shuffle retiré ; semaine + top 8 pays (`CountryList`) côte à côte ; `ByCountry` et la grille de 12 tuiles retirés de l'accueil
- [x] Newsletter en carte sombre à côté de l'encart API, retirée du pied de page ; pied de page sur une ligne ; en-tête 68 px avec page en cours
- [x] Vu en local à 375 / 768 / 1280 px, night et day, avec des données d'exemple (page temporaire, supprimée) : la base locale ne répond pas
- [ ] Non vu avec de vraies données ni avec de vraies photos ; `prefers-reduced-motion` vérifié par lecture du code seulement (pas d'émulation dans le navigateur utilisé)
- [ ] Carte newsletter non vue en vrai (drapeau `NEWSLETTER` fermé ici) ; vue seulement dans `/styleguide`

## Catégories et adresses `/trends/{catégorie}/{slug}` (05/12/2026)
- [x] Migration `20261206000000_trends_url_category.sql` : `trends.url_category`, remplie depuis `category`, figée par un déclencheur (comme le slug)
- [x] `src/lib/trends/paths.ts` (seul endroit qui construit les adresses) + tests ; `url` ajouté aux réponses de l'API (compatible)
- [x] Page tendance déplacée vers `/trends/[category]/[slug]` (carte et OG aussi) ; `/t/{slug}` (+ `/card`, `/og`) redirige en 301 ; mauvaise catégorie → redirection
- [x] `/trends` (12 catégories) et `/trends/{catégorie}` (jour, semaine, 30 jours, `noindex` sous 3) ; rangée « by category » sur l'accueil ; stickers de catégorie et fil d'Ariane cliquables
- [x] Sitemap, JSON-LD (fil d'Ariane à 3 niveaux, `ItemList`), IndexNow, RSS, newsletter, Bluesky, kit de posts sur les nouvelles adresses
- [ ] Non vu avec de vraies données (base locale injoignable) ; pages vues avec des données d'exemple seulement
- [x] Lien « By category » dans la navigation de l'en-tête (vers `/trends`)
- [ ] Le lien des signalements dans `/admin` passe encore par `/t/{slug}` (redirection) : acceptable, à changer si on veut éviter le saut

## Nouvelles sources gratuites (examen du 2026-11-27, `docs/sources.md`)
- [x] 8 sources examinées dans l'ordre (gratuité → conditions → appel réel), plus YouTube en dernier. **Aucune ajoutée** : rien dans `src/lib/sources/`, pas de drapeau `SOURCE_<ID>_ENABLED`, `docs/heat.md` inchangé (la composante `sources` reste « sur 4 »)
- [x] Rejetées : GDELT (technique : 1 requête / 5 s, réponses en 10–15 s, 429, une requête par sujet), App Store RSS (conditions : accord écrit d'Apple pour tout usage commercial), npm (technique : pas de découverte de sujets, pas de pays), Twitch (conditions : données non monétisables, cache 24 h), Steam (technique : `ISteamChartsService` non documenté), TMDB (non gratuit en commercial), YouTube (conditions : agrégation interdite, 30 jours au plus)
- [ ] **En attente, question juridique** (CHECKLIST § Décisions) : Mastodon (aucune condition pour les clients non inscrits de mastodon.social), GitHub (AUP § 6–7). Si la réponse est oui : reprendre à l'étape C (appel réel), puis D (intégration derrière son drapeau)
- [ ] Quand une première source sera ajoutée : la composante `sources` doit compter les sources actives (drapeaux) au lieu de 4 (`FREE_SOURCE_COUNT`, `src/lib/heat/index.ts`, `src/lib/pipeline/hourly.ts`), la contrainte `signals.source` de la migration initiale s'élargir par une nouvelle migration, et `SourceName` / `database.types.ts` suivre
- [ ] Piste non vérifiée : GDELT a aussi des jeux de données publics sur BigQuery (mêmes conditions, sans la limite de 5 s) ; à évaluer (coût en octets lus, forme du signal) seulement sur demande

## Pages fixes /today et /this-week (14/12/2026)
- [x] `/today` et `/today/{pays}` : les 5 tendances postables (rising ou peaked, sûres, non expirées), hook, fenêtre restante, angle par type de produit (SaaS, app, jeu, boutique) par gabarit, sélecteur sans JavaScript, 3 étapes, carte upTake (`utm_campaign=today`)
- [x] `/this-week` et `/this-week/{yyyy}-w{ww}` : semaine ISO, chaleur cumulée, courbe SVG, statut, résumé par gabarit, archive indexable, carte upTake (`utm_campaign=week`)
- [x] Logique pure testée (`src/lib/trends/editorial.ts`) ; sitemap avec les vraies dates ; JSON-LD `ItemList` + `BreadcrumbList` ; images OG du jour ; liens depuis le menu, le pied, l'accueil et les pages de tendance ; événement `uptake_cta_clicked`
- [x] Aperçu sans base : `/styleguide/today`
- [ ] Newsletter hebdomadaire de la demande du 14/12 : abandonnée (la newsletter quotidienne existe déjà)
- [ ] `hook` et angles par segment viennent de règles : si les conseils par gabarit paraissent trop répétitifs, envisager d'ajouter `hook` et `angles_by_segment` à l'analyse quotidienne (même appel, champs internes), décision de l'humain
- [ ] Les pages appelées avec `notFound()` sous `<Suspense>` répondent 200 (comme `/c/{code}` et les catégories) avec `noindex` : à vérifier dans Search Console

## Questions ouvertes / blocages
- Email d'alerte : aucun fournisseur n'est fixé dans `CLAUDE.md`. Implémenté avec Resend si `RESEND_API_KEY` est présent, sinon l'incident est seulement visible dans `/admin`. **Décision humaine.**
- Script de mesure d'upTake : extrait inconnu ici → variable `NEXT_PUBLIC_UPTAKE_SCRIPT_SRC`.
- Image Open Graph : `next/og` ne gère pas les polices variables ni `font-stretch` ; le titre y est en Archivo largeur normale (fichier statique chargé depuis Google Fonts au rendu).
- Premier lancement réel (`pnpm run:daily` avec les clés) non fait ici : aucune clé dans cet environnement.
- Vérifié en local avec Supabase local (`npx supabase start`) et des données d'exemple : migration OK, accueil, `/t/{slug}`, `/c/{code}`, `/archive`, `/admin/login`, API, carte PNG et OG revus à l'œil (23/11).
  - Corrigé : `.env.development.local` utilisait encore `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` alors que le code lit `SUPABASE_URL` / `SUPABASE_ANON_KEY` (`.env.example`) → aucune lecture en base. `.env.local` a encore les anciens noms (vides) : à renommer en le remplissant.
  - Corrigé : carte et OG plantaient (« No fonts are loaded ») : Google Fonts ne sert plus de TTF au User-Agent MSIE ; un échec de police n'est plus gardé en cache et la carte répond 503 au lieu d'un flux cassé.
  - Ajouté : 404 et page d'erreur aux couleurs du site (la 404 par défaut de Next passait le fond en blanc).
  - Non vérifié : photos (aucune clé Pexels ici), `/admin` connecté (lien magique), thème `day`.
- `.env.development.local` pointe vers le Supabase local : à supprimer quand le vrai projet est prêt.
