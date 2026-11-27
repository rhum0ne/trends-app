# Sources et conditions d'utilisation

Une ligne par source, remplie **après lecture de la page officielle** : rien n'est affirmé sans lien et sans date de lecture. Une source sans ligne remplie n'est pas activée en production.

**État au 2026-11-23** : seules la licence des drapeaux (fichier `LICENSE` du paquet installé) et celle d'Archivo (`OFL.txt` du dépôt google/fonts) ont été lues. Toutes les autres lignes restent **à lire par l'humain** ; les liens indiqués sont les pages officielles probables, à confirmer en les ouvrant.

| Source | Usage dans trends° | Conditions (lien) | Lue le | Ce qui est permis / obligatoire | Statut |
| --- | --- | --- | --- | --- | --- |
| Google Trends (BigQuery `google_trends`) | Top et rising terms par pays | Fiche Marketplace « Google Trends » : https://console.cloud.google.com/marketplace/product/bigquery-public-datasets/google-search-trends (non lisible sans console) | — | à remplir (attribution « Data source: Google Trends », affichée sur le site) | à lire |
| Wikipédia Pageviews API | Articles les plus vus | https://wikimedia.org/api/rest_v1/ et politique User-Agent : https://foundation.wikimedia.org/wiki/Policy:User-Agent_policy | — | à remplir (User-Agent avec contact : `WIKIMEDIA_CONTACT`) | à lire |
| Bluesky `getTrendingTopics` | Sujets du moment | https://docs.bsky.app/ (consignes développeurs) | — | à remplir (point d'accès non stabilisé) | à lire |
| Hacker News (Algolia) | Première page 24 h | https://hn.algolia.com/api | — | à remplir | à lire |
| Claude, outil de recherche web | Analyse quotidienne | https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool | — | afficher les sources des résultats (fait : section « signals » et champ `sources`) | à lire |
| Pexels API | Photos des tendances | https://www.pexels.com/api/documentation/ ; licence : https://www.pexels.com/license/ | — | à remplir (crédit, limites 200/h et 20 000/mois par défaut) | à lire |
| Drapeaux (`flag-icons` 7.6.0) | Composant `Flag` | Licence MIT, fichier `LICENSE` du paquet npm `flag-icons` (© 2013 Panayiotis Lipiridis) ; https://github.com/lipis/flag-icons | 2026-11-22 | Usage, copie, modification et usage commercial permis ; garder la mention de copyright et de licence dans les copies (copiée dans `public/flags/LICENSE` par `scripts/copy-flags.mjs`) | lu |
| Archivo (Google Fonts) | Police unique, chargée par `next/font` et pour les images Open Graph ; glyphe « t » de l'icône (`pnpm build:icon`, police variable téléchargée au commit `95f4904` de google/fonts, empreinte vérifiée) | SIL Open Font License 1.1, fichier `OFL.txt` : https://github.com/google/fonts/blob/95f4904fc8bcf26d3420fe315560c96417c6dec7/ofl/archivo/OFL.txt (© 2020 The Archivo Project Authors) | 2026-11-23 | Usage, copie, modification, intégration et redistribution permis, y compris commercial ; la police ne se vend pas seule ; toute copie de la police garde la licence. Aucun « Reserved Font Name » déclaré. Les images produites avec la police (icône, images OG) ne sont pas des copies de la police. La police n'est pas commitée (cache dans `node_modules/.cache`) | lu |
| Resend (facultatif) | Email d'alerte admin | https://resend.com/legal/terms-of-service | — | service d'envoi, pas une source de données ; choix du fournisseur à confirmer | à décider |

## Sources candidates examinées le 2026-11-27

Procédure : gratuité (A) → conditions (B) → appel réel (C) → intégration (D) seulement si A, B et C passent. On s'arrête à la première étape qui échoue. Les pages ont été lues le 2026-11-27 sur les sites officiels ; les citations sont des extraits courts, mot pour mot, avec leur lien. **Résultat : aucune source ajoutée** ; deux sont en attente d'une décision humaine.

| Source | Usage visé | Conditions (liens) | Lue le | Gratuit | Commercial | Stockage / dérivés | Attribution | Faisable | Décision | Raison |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GDELT (API DOC 2.0) | Volume d'actualité mondial par sujet et par pays | [Terms of Use](https://www.gdeltproject.org/about.html#termsofuse), [DOC 2.0](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/) | 2026-11-27 | Oui | Oui | Oui, sans limite | Citation + lien gdeltproject.org | **Non** | **Rejetée : technique** | Pas de classement (une requête par sujet), 1 requête / 5 s, réponses en 10–15 s et 429 répétés |
| Mastodon (mastodon.social) | `/api/v1/trends/tags` | [Trends API](https://docs.joinmastodon.org/methods/trends/), [ToS mastodon.social](https://mastodon.social/terms-of-service) | 2026-11-27 | Oui (public, sans clé) | Introuvable | Introuvable | Introuvable | Non testé | **En attente : question juridique** | Les conditions ne visent que les inscrits ; aucune condition d'API |
| App Store (RSS d'Apple) | Top apps par pays | [RSS Builder](https://rss.marketingtools.apple.com/) (sans conditions), [Terms of Use apple.com](https://www.apple.com/legal/internet-services/terms/site.html) (lien du pied de page des outils marketing) | 2026-11-27 | Oui | Non sans accord écrit | Non sans accord écrit | — | Non testé | **Rejetée : conditions** | Usage commercial soumis à un accord écrit préalable d'Apple |
| GitHub (recherche de dépôts) | Dépôts récents les plus étoilés | [ToS § H](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#h-api-terms), [AUP § 6–7](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#7-information-usage-restrictions), [Search API](https://docs.github.com/en/rest/search/search) | 2026-11-27 | Oui (10 req/min sans jeton) | Ambigu | Non dit | Aucune | Oui (appel fait) | **En attente : question juridique** | L'AUP n'énumère que la recherche et l'archivage comme usages permis |
| npm (téléchargements) | Croissance des téléchargements | [Open Source Terms](https://docs.npmjs.com/policies/open-source-terms), [download counts](https://github.com/npm/registry/blob/main/docs/download-counts.md) | 2026-11-27 | Oui | Oui | Réplication permise ; dérivés non dits | Aucune | **Non** | **Rejetée : technique** | Comptes par paquet nommé seulement : aucun moyen de découvrir un sujet, aucun pays |
| Twitch (Get Top Games) | Jeux les plus regardés | [Developer Agreement](https://legal.twitch.com/legal/developer-agreement/) | 2026-11-27 | Licence sans redevance | **Non** | Cache 24 h au plus | Lien vers la source | Non testé | **Rejetée : conditions** | Données et analyses dérivées non monétisables sans accord écrit |
| Steam (jeux les plus joués) | Classement des jeux | [Steam Web API Terms](https://steamcommunity.com/dev/apiterms), [liste officielle des interfaces](https://partner.steamgames.com/doc/webapi) | 2026-11-27 | Oui (clé, 100 000 appels/jour) | Ambigu (« personal use ») | — | Liens Valve sans `nofollow` | **Non** | **Rejetée : technique** | `ISteamChartsService` répond mais n'est pas documenté officiellement |
| TMDB | Films et séries en tendance | [FAQ développeurs](https://developer.themoviedb.org/docs/faq) ; [API Terms](https://www.themoviedb.org/api-terms-of-use) (403 à la lecture automatique) | 2026-11-27 | **Non** pour un usage commercial | Sous licence | — | Logo TMDB + mention | Non testé | **Rejetée : non gratuite** | Gratuit seulement en non commercial ; licence à demander |
| YouTube (`videos.list?chart=mostPopular`) | Vidéos populaires par pays | [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), [videos.list](https://developers.google.com/youtube/v3/docs/videos/list), [historique](https://developers.google.com/youtube/v3/revision_history) | 2026-11-27 | Non vérifié (sans objet) | — | **Non** : pas d'agrégation, 30 jours au plus | — | Non testé | **Rejetée : conditions** | Agrégation interdite ; statistiques gardées 30 jours au plus |

### GDELT (API DOC 2.0) — Rejetée : technique

- **A. Gratuité** : oui, sans clé ni inscription (« without fee », Terms of Use).
- **B. Conditions** ([Terms of Use](https://www.gdeltproject.org/about.html#termsofuse)) :
  1. Commercial : oui — « unlimited and unrestricted use for any academic, commercial, or governmental use ».
  2. Stockage et calcul : oui, sans durée limite (même phrase).
  3. Résultat dérivé publié : oui — « redistribute, rehost, republish, and mirror any of the GDELT datasets in any form ».
  4. Attribution : « must include a citation to the GDELT Project and a link » vers https://www.gdeltproject.org/.
  5. Approbation : aucune.
  6. API officielle : oui (`https://api.gdeltproject.org/api/v2/doc/doc`).
- **C. Appels réels (2026-11-27, sans clé)** :
  - `mode=timelinevolraw&timespan=3d&format=json` pour « black friday » : HTTP 200 en **15,2 s** (au-delà du délai de 10 s). Format : `timeline[0].data[] = { date, value, norm }`, pas de 15 min sous 72 h.
  - Appel suivant aussitôt : **429**, message « Please limit requests to one every 5 seconds ». Trois appels espacés de 6 s ensuite : encore **429**, chacun en 10–12 s.
  - Pas de liste de sujets ni de rang : l'API répond à une requête, donc une requête par sujet. 10 candidats = 50 s au moins, avec des réponses plus lentes que le délai de 10 s. Couverture par pays possible (`timelinesourcecountry`), en codes FIPS et non ISO.
- **Conclusion** : point d'accès trop lent et trop limité pour le contrat d'une source (10 s, une panne n'arrête rien). Conditions compatibles : à rouvrir sous une autre forme (piste non vérifiée : jeux de données GDELT sur BigQuery, que trends° lit déjà ; coût en octets lus à mesurer).

### Mastodon (mastodon.social) — En attente : question juridique

- **A. Gratuité** : oui ; `GET /api/v1/trends/tags` est marqué « OAuth: Public » ([doc](https://docs.joinmastodon.org/methods/trends/)), 20 tags au plus, avec `history[]` (`uses`, `accounts` par jour).
- **B. Conditions** : [conditions de mastodon.social](https://mastodon.social/terms-of-service) (lues via `/api/v1/instance/terms_of_service`, en vigueur au 2026-08-31), politique de confidentialité et règles de l'instance.
  - Les conditions disent : « These terms do not apply to anyone who is not a registered user ». Aucune condition d'API ni pour les développeurs n'a été trouvée.
  - 1, 2, 3, 5 (commercial, stockage, dérivés, approbation) : **introuvables**. La phrase des conditions sur les contenus indexés par des tiers est un avertissement aux inscrits, pas une licence pour nous.
  - 4. Attribution : rien d'exigé pour l'API.
  - 6. API officielle et documentée : oui.
  - `trends/links` est exclu dans tous les cas : ses cartes contiennent des auteurs (données personnelles).
- **C. Non faite** (arrêt à l'étape B).
- **Question à trancher** : mastodon.social (Mastodon GmbH) ne publie aucune condition pour les clients non inscrits de son API publique. Peut-on lire `/api/v1/trends/tags` (noms de hashtags et comptes agrégés, aucune donnée personnelle) pour un service commercial sur cette seule base, ou faut-il une autorisation écrite de Mastodon GmbH, et de chaque autre instance retenue ?

### App Store (générateur RSS d'Apple) — Rejetée : conditions

- **A. Gratuité** : oui, flux publics sans clé.
- **B. Conditions** : la page [RSS Builder](https://rss.marketingtools.apple.com/) n'a aucun lien de conditions. Les [outils marketing d'Apple](https://toolbox.marketingtools.apple.com/en-us) renvoient, en pied de page, aux [conditions du site apple.com](https://www.apple.com/legal/internet-services/terms/site.html).
  1. Commercial : **non sans accord** — rien ne peut être republié « for any commercial enterprise, without Apple's express prior written consent ».
  2. et 3. Stockage, dérivés : même phrase (copie, republication, distribution).
  4. Attribution : rien de précisé.
  5. Approbation : accord écrit préalable d'Apple.
  6. Flux officiel : oui (le flux n'est pas du scraping).
- **Conclusion** : usage commercial seulement sous accord écrit, donc rejet (règle « sous contrat »). À rouvrir si Apple donne un accord écrit.

### GitHub (API de recherche) — En attente : question juridique

- **A. Gratuité** : oui. Recherche limitée à 10 requêtes/min sans jeton, 30 avec ([Search API](https://docs.github.com/en/rest/search/search)).
- **B. Conditions** :
  1. Commercial : **ambigu**. L'[AUP § 7](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies#7-information-usage-restrictions) énumère les usages permis des informations (même collectées par l'API) : la recherche (publications en accès libre seulement) et l'archivage. Un service de tendances commercial n'y figure pas. L'AUP § 6 interdit d'« exploit any portion of the Service » sans permission écrite.
  2. Stockage : non dit.
  3. Dérivés publiés : ambigu (mêmes paragraphes).
  4. Attribution : aucune.
  5. Approbation : permission écrite pour « exploit » (§ 6), portée incertaine. Le [ToS § H](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#h-api-terms) interdit le spam, la revente de données personnelles et le partage de jetons pour dépasser les limites.
  6. API officielle : oui.
  - Données personnelles : le nom complet d'un dépôt contient le nom de son propriétaire (souvent une personne). Il faudrait ne garder que le nom du dépôt.
- **C. Appel fait pendant la lecture (pour information)** : `search/repositories?q=created:>2026-11-20&sort=stars` → 200, `X-RateLimit-Limit: 10`, champs `full_name`, `stargazers_count`, `description`. Le signal existe (les premiers dépôts du jour parlaient de GTA VI), sans pays.
- **Question à trancher** : l'AUP de GitHub (§ 7) n'énumère comme usages permis que la recherche en accès libre et l'archivage, et le § 6 demande une permission écrite pour « exploit » le service. Lire la recherche de dépôts pour en tirer un signal publié par un service commercial est-il couvert, ou faut-il demander une permission écrite à GitHub ?

### npm (API des téléchargements) — Rejetée : technique

- **A. Gratuité** : oui, sans clé.
- **B. Conditions** ([npm Open Source Terms](https://docs.npmjs.com/policies/open-source-terms)) :
  1. Commercial : oui — « You are free to use npm Open Source for commercial projects ».
  2. Stockage : « You may replicate data from the Public Registry using the Public APIs ».
  3. Dérivés : non dit explicitement.
  4. Attribution : aucune.
  5. Approbation : aucune.
  6. API publique documentée par npm : oui.
- **C. Appel réel** : `/downloads/point/last-day/react,next,vite` → 200 en 0,9 s, `{ downloads, start, end, package }` par paquet, cache 5 min. Requêtes groupées : 128 paquets non scopés au plus, 18 mois d'historique. Monde entier seulement.
- **Conclusion** : aucun point d'accès ne donne les paquets qui montent ; il faudrait connaître le nom du paquet à l'avance, et les sujets de trends° (jeux, événements, culture) ne correspondent pas à des paquets. Pas de signal exploitable par le calcul de chaleur, pas de pays.

### Twitch (Helix, Get Top Games) — Rejetée : conditions

- **A. Gratuité** : licence « royalty-free » ; compte développeur et identifiant d'application obligatoires.
- **B. Conditions** ([Developer Agreement](https://legal.twitch.com/legal/developer-agreement/)) :
  1. Commercial : **non**. Les données Twitch, y compris les « insights derived from that data », ne peuvent être « sold, licensed, monetized, distributed for commercial purposes » sans permission écrite (§ VI).
  2. Stockage : interdit, sauf autorisation écrite ou cache de 24 h au plus. Impossible de tenir 7 jours d'historique.
  3. Dérivés publiés : non (même § VI).
  4. Attribution : chemin clair vers la source.
  5. Approbation : les services de marketing passent par un accord séparé et une approbation ; la recherche sur les tendances n'est prévue qu'en non commercial.
  6. API officielle : oui.

### Steam (jeux les plus joués) — Rejetée : technique

- **A. Gratuité** : « Valve makes the Steam Web API available free », avec une clé et 100 000 appels par jour ([API Terms](https://steamcommunity.com/dev/apiterms), mises à jour en juillet 2010).
- **B. Conditions** (lues, sans conclusion nécessaire) : la licence permet de distribuer les données « to end users for their personal use », ce qui reste ambigu pour un service commercial. Liens vers Valve sans `nofollow`.
- **C.** `ISteamChartsService/GetMostPlayedGames/v1` répond sans clé (rangs par `appid`, `last_week_rank`, `peak_in_game`). Mais l'interface **n'est pas** dans la [liste officielle des interfaces](https://partner.steamgames.com/doc/webapi), et son adresse de doc renvoie à l'accueil de Steamworks. Elle ne donne que des identifiants : les noms viennent d'un autre point d'accès.
- **Conclusion** : point d'accès non documenté officiellement, donc rejet technique (consigne).

### TMDB — Rejetée : non gratuite

- **A.** [FAQ développeurs](https://developer.themoviedb.org/docs/faq) : « free to use for non-commercial purposes ». Pour un usage commercial, une licence se demande à TMDB. La page des [conditions de l'API](https://www.themoviedb.org/api-terms-of-use) a renvoyé 403 à la lecture automatique : non lue, sans effet sur la décision.

### YouTube (`videos.list?chart=mostPopular`) — Rejetée : conditions

Examinée en dernier, comme demandé.

- **État** : `chart=mostPopular` est toujours documenté ([videos.list](https://developers.google.com/youtube/v3/docs/videos/list)). D'après l'[historique des versions](https://developers.google.com/youtube/v3/revision_history) (note du 10 juillet 2025), il reprend depuis le 21 juillet 2025 les classements Musique, Films et Jeux vidéo, la page Trending étant supprimée.
- **B.** [Developer Policies](https://developers.google.com/youtube/terms/developer-policies) : « Do not aggregate API Data », sauf pour les chaînes d'un même ayant droit. Les statistiques non autorisées ne se gardent pas plus de 30 jours. Agréger des vidéos de tout le monde en score et garder un historique en archive, c'est exactement ce qui est interdit.
- Gratuité (quota) non vérifiée : rejet avant d'en avoir besoin.

### Déjà écartées (rappel, non réexaminées)

Reddit (gratuit seulement en non commercial, sur approbation), Product Hunt (usage commercial interdit), X, TikTok, Instagram (pas d'accès gratuit utilisable).
