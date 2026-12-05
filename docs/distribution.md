# Diffusion quotidienne — trends°

Pourquoi : le site n'avait aucune boucle de retour (2 semaines en ligne, 27 visites). Chaque matin, la prévision part d'elle-même là où sont les lecteurs. Ajouté le 2026-12-05.

| Canal | Envoi | Drapeau et variables |
| --- | --- | --- |
| Newsletter | Automatique, une fois par jour | `NEWSLETTER=true`, `RESEND_API_KEY`, `NEWSLETTER_FROM` (sinon `ALERT_FROM`) |
| Bluesky | Automatique, un post par jour | `BLUESKY_POSTS=true`, `BLUESKY_HANDLE`, `BLUESKY_APP_PASSWORD` (mot de passe d'application, jamais celui du compte), `BLUESKY_SERVICE` (défaut `https://bsky.social`) |
| X, LinkedIn, Threads | À la main : textes prêts à copier dans `/admin` § distribution | aucun (pas d'API gratuite et simple pour publier) |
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

## Kit à copier (`/admin`)

`buildPostKit` prépare, pour la tendance du jour, un post X (280 caractères, lien compté 23), LinkedIn (plus long, avec l'exemple et les autres tendances), Threads (500) et Bluesky. Bouton « Copy post ».

## Règles

- Vocabulaire météo, jamais « viral », pas d'emoji (CLAUDE.md § 10).
- Une tendance non sûre pour une marque n'est jamais présentée sans « Handle with care ».
- Les chiffres publiés sont ceux de la page (chaleur) ; jamais de donnée brute des sources (CLAUDE.md § 7).
