# Diffusion quotidienne — trends°

Pourquoi : le site n'avait aucune boucle de retour (2 semaines en ligne, 27 visites). Chaque matin, la prévision part d'elle-même là où sont les lecteurs. Ajouté le 2026-12-05.

| Canal | Envoi | Drapeau et variables |
| --- | --- | --- |
| Newsletter | Automatique, une fois par jour | `NEWSLETTER=true`, `RESEND_API_KEY`, `NEWSLETTER_FROM` (sinon `ALERT_FROM`) |
| Bluesky | Automatique, un post par jour | `BLUESKY_POSTS=true`, `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` (mot de passe d'application, jamais celui du compte), `BLUESKY_SERVICE` (défaut `https://bsky.social`) |
| Mastodon | Automatique, un post par jour | `MASTODON_POSTS=true`, `MASTODON_INSTANCE` (ex. `https://mastodon.social`), `MASTODON_ACCESS_TOKEN` |
| Threads | Automatique, un post par jour | `THREADS_POSTS=true`, `THREADS_USER_ID`, `THREADS_ACCESS_TOKEN` (jeton longue durée, renouvelé ensuite en base) |
| X, LinkedIn | À la main : textes prêts à copier dans `/admin` § distribution (Threads aussi, en secours) | aucun (pas d'API gratuite et simple pour publier) |
| RSS | `/feed.xml`, toujours ouvert avec le site | aucun |

Un drapeau à `false` ou une clé manquante cache entièrement le canal (pas de formulaire, pas d'envoi).

## Quand

Le superviseur (`/api/cron/tick`, toutes les 5 min) lance `distribute(day)` (`src/lib/pipeline/distribute.ts`) :

- après une analyse du jour réussie, jamais dans le tick qui l'a lancée (le cache des pages n'est invalidé qu'après) ;
- entre 07:00 et 14:00, heure de Paris (`decideDistribute`, `schedule.ts`) : après 14:00 sans analyse réussie, rien ne part ce jour-là ;
- une fois par jour et par canal : la ligne `distributions (day, channel)` est le verrou. Un canal tenté (réussi ou en échec) n'est jamais relancé automatiquement, pour ne jamais envoyer deux fois. L'état du jour se lit dans `/admin`.

Les tendances envoyées sont celles du jour encore valides, lues sans cache (`readDayUncached`). Rien à dire = rien n'est envoyé.

## Newsletter

- **Double confirmation** : `POST /api/subscribe` crée l'abonné (`subscribers`) et envoie un lien ; aucun email quotidien avant le clic sur « Confirm my subscription » (`/newsletter`). Les liens de l'email mènent à une page avec un bouton, jamais à une action directe.
- **Désinscription** : lien dans chaque email (page `/newsletter`, un clic), plus les en-têtes `List-Unsubscribe` et `List-Unsubscribe-Post` (RFC 8058, `POST /api/newsletter/unsubscribe`).
- **Contenu** (`buildDailyEmail`, testé) : la tendance du jour avec son image 1200×630 (`/trends/{catégorie}/{slug}/og` ; pas de photo Pexels brute, le filtre thermique ne passe pas dans un email), chaleur, pourquoi, « Handle with care » si besoin, la première idée de post, « Write it in upTake » (lien suivi), puis 4 autres tendances. Pied : désinscription, « Data source: Google Trends », « Powered by upTake ».
- **Données** : l'email et un jeton aléatoire, rien d'autre (pas d'IP, pas de suivi d'ouverture ni de clic hors paramètres `utm_*` sur nos propres liens). C'est la seule autre adresse stockée avec celles de la liste d'attente et des clés (CLAUDE.md § 9).
- Envoi groupé par Resend (100 par appel). Un échec total est marqué `failed` dans `distributions`.

## Bluesky

- API AT Protocol officielle : `createSession` → `uploadBlob` (image `/trends/{catégorie}/{slug}/og`, sans image au-delà de 1 Mo) → `createRecord` (`src/lib/social/bluesky.ts`).
- Texte (`buildPost`, testé) : « Today's internet weather: {sujet}, {chaleur}°. », pourquoi, « Handle with care » si besoin, l'idée de post, le lien suivi (`utm_source=bluesky`). 300 graphèmes au plus : l'idée de post saute d'abord, puis le pourquoi est coupé au mot. Lien en facette (octets UTF-8) et carte de lien.
- Compte à créer par l'humain, marqué comme compte automatisé dans sa bio (CHECKLIST).

## Mastodon (ajouté le 2026-12-06)

- API officielle (`src/lib/social/mastodon.ts`) : `POST /api/v2/media` (image `/trends/{catégorie}/{slug}/og`, avec description ; si le traitement répond 202, relecture de `GET /api/v1/media/:id` pendant 20 s au plus, sinon le post part sans image), puis `POST /api/v1/statuses` (`visibility=public`, `language=en`, en-tête `Idempotency-Key: trends-{jour}-{slug}` : un nouvel essai dans l'heure ne publie jamais deux fois).
- Texte : `buildPost(…, "mastodon")`, 500 caractères, chaque lien compté 23.
- Jeton : compte de l'instance → Preferences → Development → New application, portées `write:statuses` et `write:media`. Le compte est marqué « This is an automated account » (bot) et sa bio dit que les textes sont écrits avec l'aide d'une IA (règle de mastodon.social).

## Threads (ajouté le 2026-12-06)

- API Threads officielle de Meta (`src/lib/social/threads.ts`, `https://graph.threads.net/v1.0`) : `POST /{user-id}/threads` (`media_type=TEXT`, `text`, `link_attachment` = lien suivi : carte de lien avec l'image OG de la page), état du conteneur relu toutes les 10 s (`GET /{container-id}?fields=status`, 6 fois au plus, `FINISHED` attendu), puis `POST /{user-id}/threads_publish` (`creation_id`).
- Texte : `buildPost(…, "threads")`, 500 caractères.
- Accès : application Meta avec le cas d'usage Threads, portées `threads_basic` et `threads_content_publish`, le compte trends° ajouté comme **testeur** de l'application (sans accès avancé, l'API ne publie que pour les testeurs ; pas d'examen d'application nécessaire pour son propre compte).
- Jeton : longue durée, 60 jours. Renouvelé une fois par semaine au moment de publier (`refresh_access_token`, `grant_type=th_refresh_token` ; possible seulement s'il a 24 h et n'a pas expiré) et gardé dans `social_tokens` (clé service seulement, RLS sans politique). `THREADS_ACCESS_TOKEN` ne sert qu'au premier envoi. Un renouvellement en échec garde l'ancien jeton ; plus de 60 jours sans publication = jeton expiré, à recréer.

## Conditions lues (2026-12-06)

| Plateforme | Pages | Ce qui compte pour nous |
| --- | --- | --- |
| Threads | [docs Threads API](https://developers.facebook.com/docs/threads/posts/), [jetons longue durée](https://developers.facebook.com/docs/threads/get-started/long-lived-tokens), [Meta Platform Terms](https://developers.facebook.com/terms/) (mise à jour du 3 février 2026) | Publication par API permise pour les testeurs de l'application ; 250 posts par 24 h au plus ; 500 caractères, 5 liens au plus ; rien sur l'étiquetage des comptes automatisés ; les scripts comptent comme partie de l'application (respect des conditions de Meta, données des utilisateurs non concernées ici) |
| Mastodon | [statuses](https://docs.joinmastodon.org/methods/statuses/), [media](https://docs.joinmastodon.org/methods/media/), [règles de mastodon.social](https://mastodon.social/api/v1/instance/rules) | Comptes automatisés acceptés (drapeau bot) ; règle de l'instance : l'usage d'une IA générative doit être signalé (bio du compte) ; 500 caractères, lien compté 23. Une autre instance peut avoir d'autres règles : les relire avant de changer `MASTODON_INSTANCE` |

## Kit à copier (`/admin`)

`buildPostKit` prépare, pour la tendance du jour, un post X (280 caractères, lien compté 23), LinkedIn (plus long, avec l'exemple et les autres tendances), Threads (500) et Bluesky. Bouton « Copy post ».

## Règles

- Vocabulaire météo, jamais « viral », pas d'emoji (CLAUDE.md § 10).
- Une tendance non sûre pour une marque n'est jamais présentée sans « Handle with care ».
- Les chiffres publiés sont ceux de la page (chaleur) ; jamais de donnée brute des sources (CLAUDE.md § 7).
