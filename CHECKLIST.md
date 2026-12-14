# CHECKLIST — à faire ou vérifier à la main

Ce que l'agent ne peut pas faire (comptes, clés, lectures de conditions, décisions). Détail pas à pas : `SETUP.md`.

## Clés et comptes
- [ ] Service Supabase auto-hébergé dédié à trends° dans Coolify ; domaines Kong `supabase.trends.uptake.me` et Studio protégé ou non exposé
- [ ] Enregistrer dans le gestionnaire de mots de passe les clés anon/service_role, JWT secret et mot de passe Postgres ; ne rien réutiliser d’upTake
- [ ] `SUPABASE_URL`, `SUPABASE_INTERNAL_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` définis dans Coolify ; service role côté serveur seulement
- [ ] `DATABASE_URL` interne définie dans l’application ; journaux du déploiement : `[migrate] applied …` ; RLS et bucket `trend-images` vérifiés
- [ ] Supabase Auth : Site URL + Redirect URL `/auth/callback` ; `ADMIN_EMAILS`
- [ ] Google Cloud : projet, API BigQuery, compte de service « BigQuery Job User » ; `GOOGLE_CLOUD_PROJECT`, `GOOGLE_SERVICE_ACCOUNT_JSON`
- [ ] **`pnpm bq:schema`** : confirmer le schéma réel des 4 tables Google Trends (non vérifié par l'agent, voir `docs/heat.md` § Précisions)
- [ ] `WIKIMEDIA_CONTACT` (contact pour le User-Agent)
- [ ] Clé Anthropic dédiée à trends° (`ANTHROPIC_API_KEY`), recherche web autorisée dans la Console, limite mensuelle dans la Console en plus de `AI_DAILY_BUDGET_USD`
- [ ] Clé Pexels (`PEXELS_API_KEY`)
- [ ] `CRON_SECRET` (`openssl rand -hex 32`)
- [ ] `INDEXNOW_KEY` dans Coolify (`openssl rand -hex 16`) ; après déploiement, `https://trends.uptake.me/{clé}.txt` renvoie la clé
- [ ] Facultatif : `RESEND_API_KEY` + `ALERT_FROM` (alertes), `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_UPTAKE_SCRIPT_SRC`

## Conditions des sources (`docs/sources.md`) — à lire et dater avant la production
- [ ] Google Trends sur BigQuery (fiche Marketplace, attribution, usage commercial)
- [ ] Wikimedia : API Pageviews et politique User-Agent
- [ ] Bluesky : consignes développeurs, `getTrendingTopics`
- [ ] Hacker News / Algolia
- [ ] Claude : outil de recherche web (affichage des sources)
- [ ] Pexels : conditions de l'API et licence (crédit, limites)
- [ ] Archivo : licence de la police (OFL, à confirmer)
- [x] `flag-icons` : MIT, lu le 2026-11-22
- [ ] Relire l'examen des nouvelles sources du 2026-11-27 (`docs/sources.md` § Sources candidates) : 7 rejetées, 2 en attente, aucune ajoutée, donc aucun drapeau à activer ni aucune clé à créer

## Décisions à prendre
- [ ] **Mastodon** : mastodon.social ne publie aucune condition pour les clients non inscrits de son API. Lire `/api/v1/trends/tags` (hashtags et comptes agrégés, aucune donnée personnelle) pour un service commercial sur cette seule base, ou demander une autorisation écrite à Mastodon GmbH (et à chaque autre instance retenue) ?
- [ ] **GitHub** : l'AUP (§ 7) n'énumère comme usages permis que la recherche en accès libre et l'archivage, et le § 6 demande une permission écrite pour « exploit » le service. La recherche de dépôts pour un signal publié par un service commercial est-elle couverte, ou faut-il demander une permission écrite à GitHub ?
- [ ] Facultatif : demander un accord écrit à Apple (flux RSS de l'App Store) ou une licence commerciale à TMDB, si ces signaux valent la démarche
- [ ] `noindex` d'une tendance avant 2 jours (`docs/pages.md`) : une tendance « 1-2 days » risque de n'être indexée qu'une fois refroidie. Garder ou indexer dès le premier jour ?
- [ ] Robots d'entraînement d'IA (GPTBot, CCBot, Google-Extended…) : autorisés aujourd'hui comme les autres. L'analyse étant le produit, n'autoriser que les robots de recherche (OAI-SearchBot, Claude-SearchBot, PerplexityBot) ?
- [ ] Fournisseur d'email pour les alertes (Resend codé par défaut, ou autre)
- [ ] Liste de mots bloqués (`src/lib/blocklist.ts`) : volontairement large (« dead », « army », « temple », « crash »…), à ajuster après les premières relectures
- [ ] Modèle de l'analyse : `claude-opus-5-5` par défaut ; surveiller le coût réel dans `/admin` (budget 2 $/jour)
- [ ] Interprétation retenue (à valider) : `sensitive: true` (jugé grave par l'IA) = jamais publié ; `brand_safe: false` = publié avec « Caution » et `risk`
- [ ] Sans clé, l'API sert la tendance du jour **sans angle** (business plan) : à confirmer

## Déploiement (`docs/deploy.md`)
- [ ] Secrets GitHub `NEXT_PUBLIC_*`, `COOLIFY_WEBHOOK_URL`, `COOLIFY_TOKEN`
- [ ] Applications dédiées trends° dans Coolify (Supabase + image GHCR, port 3000, health `/api/health`, domaine, variables)
- [ ] DNS `trends`, `supabase.trends` et éventuellement `studio-trends` → VPS (Cloudflare : SSL Full strict)
- [ ] Postgres non exposé ; ports publics limités à 80/443 et SSH
- [ ] Journaux de l'application : `[scheduler] started` au démarrage ; `/api/health` → `forecast: "today"` après 06:30
- [ ] Sauvegarde Postgres quotidienne, 14 jours, vers S3 externe ; volume Storage sauvegardé
- [ ] Restauration de sauvegarde testée le : __________ ; volume Storage vérifié le : __________
- [ ] Vérification mensuelle : image Supabase Coolify mise à jour après sauvegarde récente
- [ ] Mémoire VPS vérifiée avec upTake actif ; services Supabase optionnels désactivés (noter lesquels) : __________
- [ ] Vérification finale `/api/health` (`db: true`), photo Storage, exécution daily dans `cron_runs`, upTake intact
- [ ] Clé interne « upTake production » créée dans `/admin`, donnée à upTake avec `docs/uptake-integration.md`

## Diffusion (`docs/distribution.md`)
- [ ] Domaine d'envoi vérifié chez Resend (SPF, DKIM) ; `NEWSLETTER_FROM` dans Coolify ; puis `NEWSLETTER=true`
- [ ] S'inscrire soi-même depuis le pied de page : email de confirmation reçu, bouton « Confirm », email du lendemain matin reçu, lien de désinscription qui marche
- [ ] Compte Bluesky de trends° créé, bio qui dit que c'est un compte automatisé ; mot de passe d'application ; `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD`, puis `BLUESKY_POSTS=true`
- [ ] Lire et dater les conditions de Bluesky pour les comptes automatisés et celles de Resend (envoi de newsletter), comme pour les sources
- [ ] Le lendemain : `/admin` § distribution montre `ok` pour les deux canaux ; post visible sur Bluesky avec sa carte de lien
- [ ] Chaque matin (2 min) : copier les posts X / LinkedIn / Threads depuis `/admin`
- [ ] Après une semaine : relire les tendances rejetées « maker_fit 0 » et la part du sport ; ajuster le prompt si besoin

## Référencement (après déploiement)
- [ ] Rich Results Test / validateur schema.org sur `/` et une page `/t/{slug}` : `Article`, `BreadcrumbList`, `ItemList` sans erreur
- [ ] `curl -A GPTBot https://trends.uptake.me/t/{slug}` : `<title>`, canonical et JSON-LD présents, `<title>` avant `</head>`
- [ ] Google Search Console et Bing Webmaster Tools : site vérifié, sitemap envoyé

## Vérifications après le premier lancement réel (`pnpm run:daily` avec les clés)
- [ ] Au moins 5 tendances analysées, sûres, avec chaleur, pays, prévision et photo
- [ ] Relire chaque tendance : aucun sujet sensible, angles sans partenariat ni logo, chiffres vérifiables, sources ouvertes une par une
- [ ] Photos : aucune ne montre un logo, un produit ou une personne connue ; crédit visible
- [ ] Coût de l'analyse dans `/admin` (sous 2 $)
- [ ] `/` et `/t/{slug}` avec `PUBLIC_SITE=true` en local : rendu réel, téléphone (360 px) et ordinateur, thèmes night et day
- [ ] `/styleguide` : valider le rendu de chaque composant
- [ ] `/styleguide/admin` puis `/admin` connecté : valider le nouvel écran d'administration (night, day, téléphone)
- [ ] Vérifier l'icône dans un onglet Chrome, sur l'écran d'accueil iOS et sur Android
- [ ] Carte partageable `/t/{slug}/card` et image Open Graph : police Archivo largeur normale (limite de `next/og`), à valider
- [ ] Contraste 4,5:1 sur les photos réelles (texte sur dégradé sombre)
- [ ] Photos en thème day après déploiement de la courbe de tonalité : une heure après la mise en ligne (rattrapage horaire), toutes les photos de `/`, `/t/{slug}` et `/c/{code}` lisibles et de même intensité ; `select count(*) from trend_images where active and tone is null` → 0
- [ ] API : `curl` sans clé (tendance du jour, `powered_by`), avec la clé interne (tout), 31 appels sans clé → `429` avec `Retry-After`

## Refonte de l'accueil (05/12/2026)
- [ ] `/` avec de vraies données : 375, 768 et 1280 px, night et day ; un titre long (« merseyside derby ») tient sans déborder
- [ ] Une rangée « also heating up » seulement, jamais de carte coupée, en redimensionnant la fenêtre
- [ ] Mouvement réduit activé dans le système : pas d'ondulation, pas de halo qui respire, degré affiché tout de suite, curseur déjà en place
- [ ] Thème day avec une tendance hot ou scorching : titre et degré lisibles
- [ ] Carte newsletter avec `NEWSLETTER=true` : inscription de bout en bout ; pied de page sans formulaire
- [ ] Les pages `/t/{slug}`, `/c`, `/api` sans ticker : en-tête et pied de page corrects

## Catégories et nouvelles adresses (05/12/2026)
- [ ] Au déploiement : journaux `[migrate] applied 20261206000000_trends_url_category`
- [ ] Une ancienne adresse `https://trends.uptake.me/t/{slug}?utm_source=x` répond 301 vers `/trends/{catégorie}/{slug}?utm_source=x` ; idem `/t/{slug}/card` et `/t/{slug}/og`
- [ ] `/trends` et une page de catégorie avec de vraies données ; le sitemap liste `/trends` et les catégories indexables
- [ ] Search Console : soumettre à nouveau le sitemap ; les anciennes adresses doivent passer en « Page avec redirection »
- [ ] upTake : peut lire le champ `url` de l'API au lieu de construire `/t/{slug}` (les anciens liens continuent de marcher)

## Pages /today et /this-week (14/12)
- [ ] Avec de vraies données : `/today`, une variante `/today/fr`, `/this-week` et une semaine passée (`/this-week/2026-w50`) ; le sélecteur « I make a… » filtre les angles ; les phrases se lisent bien
- [ ] Les images Open Graph (`/today/opengraph-image`, `/this-week/opengraph-image`) montrent la tendance n° 1
- [ ] PostHog : l'événement `uptake_cta_clicked` arrive avec `page`
- [ ] Soumettre le sitemap à Google Search Console et à Bing Webmaster Tools ; vérifier que `/today`, `/this-week` et les semaines passées y sont, avec la date de la dernière mise à jour

## Relecture quotidienne (phase 0, ~10 min)
- [ ] `/admin` : sources lues, tendances rejetées et pourquoi, coût ; « Hide » si un sujet ne doit pas passer
- [ ] Signalements

- [ ] Après la prochaine analyse (06:30 ou « Run now » dans /admin) : « also heating up » montre plusieurs cartes, dont des tendances reportées des jours précédents (journal : « still-valid trends carried over ») ; noms affichés avec leur casse, logo upTake en haut à droite et dans le pied de page, drapeaux dans « by country »

## Mastodon et Threads (06/12)
- [ ] Mastodon : créer le compte trends° (mastodon.social ou autre instance qui accepte les bots), cocher « This is an automated account », écrire dans la bio que les textes sont écrits avec l'aide d'une IA ; créer l'application (write:statuses, write:media) ; renseigner `MASTODON_INSTANCE`, `MASTODON_ACCESS_TOKEN`, `MASTODON_POSTS=true`
- [ ] Threads : créer l'application Meta avec le cas d'usage Threads, ajouter le compte trends° comme testeur et accepter l'invitation dans Threads ; générer un jeton longue durée (threads_basic, threads_content_publish) ; renseigner `THREADS_USER_ID` (identifiant numérique), `THREADS_ACCESS_TOKEN`, `THREADS_POSTS=true`
- [ ] Le lendemain matin : les deux posts sont partis (`/admin` § distribution : ok et heure), avec image sur Mastodon et carte de lien sur Threads

## Photos par vision (06/12)
- [ ] Après la prochaine analyse : le rapport de `/admin` montre `pexels <id> (vision n/10)` ou `none (no_good_photo …)` pour les nouvelles tendances ; les photos évoquent le sujet du jour ; aucune avec un logo ou un visage en gros plan
- [ ] `ai_usage` : lignes `photo:structured` sur `claude-haiku-5-5`, de l'ordre d'un centime par jour ; si le modèle refuse les images ou la sortie structurée, renseigner `AI_VISION_MODEL` (ex. `claude-sonnet-5-5`)
