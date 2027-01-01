# Mesure d'audience

Le but : voir quelles pages du site sont consultées, sans cookie ni bandeau de consentement. L'outil est Vercel Web Analytics, pages vues seulement.

## Ce qui est mesuré

`<Analytics />` (`@vercel/analytics/next`), dans [`app/[locale]/layout.tsx`](../../app/[locale]/layout.tsx), compte une page vue au chargement et à chaque changement de page. Les versions FR et EN ont chacune leur adresse, donc leur propre ligne dans le tableau de bord. Changer seulement l'ancre (`#…`) d'une page ne compte pas.

Vercel ajoute à chaque page vue la provenance, le pays, la région et la ville, le type d'appareil, le système et le navigateur. Le visiteur est reconnu par une empreinte de la requête, oubliée après 24 heures ([documentation](https://vercel.com/docs/analytics/privacy-policy)). Les mentions légales présentent l'outil dans leur section « Cookies ».

## Où les données partent

- **Production** : envoyées dès que Web Analytics est activé sur le projet Vercel.
- **En local et en e2e local** : `/_vercel/insights/script.js` n'existe pas, rien n'est envoyé. L'erreur de chargement dans la console est normale.
- **En e2e contre un site déployé** (`PLAYWRIGHT_BASE_URL`) : le script s'arrête quand `navigator.webdriver` est vrai, ce qui est le cas avec Playwright (lu dans le script servi le 1er janvier 2027).

## Limites du plan Hobby

Vérifiées le 1er janvier 2027 sur la [page officielle](https://vercel.com/docs/analytics/limits-and-pricing) :

- 50 000 événements par mois, pour tous les projets de l'équipe ; au-delà, la collecte continue 3 jours, puis s'arrête 7 jours, sans facturation ;
- 1 mois d'historique ;
- pas d'événements personnalisés : les clics ne peuvent pas être suivis. `track()` ne servirait à rien sur ce plan.

Décision de Julien du 1er janvier 2027 : garder Vercel sans les clics, plutôt que Umami Cloud (gratuit, avec les clics, mais un prestataire tiers de plus) ou Plausible (payant).

## À faire par Julien

- [ ] Activer Web Analytics dans le tableau de bord Vercel (projet `julien-gaudet` → Analytics → Enable), puis attendre le déploiement de production suivant.
- [ ] Ouvrir une page du site et vérifier qu'elle apparaît dans l'onglet Analytics. Un bloqueur de publicité peut empêcher l'envoi.

Le changement de domaine ne demande aucun réglage ici : la mesure est liée au projet Vercel, et le script est appelé par un chemin relatif.

## Tests

[`features/legal.feature`](../../features/legal.feature) vérifie que les mentions légales citent Vercel Web Analytics dans les deux langues.
