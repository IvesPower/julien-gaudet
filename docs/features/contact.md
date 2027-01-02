# Contact

Le formulaire de contact est dans le bloc contact de l'accueil (`/fr#contact`, `/en#contact`). Il envoie un e-mail à Julien par Resend. Rien n'est stocké sur le site.

## Le chemin d'un message

1. **Formulaire** : [`components/home/contact-form.tsx`](../../components/home/contact-form.tsx). Quatre champs : sujet, nom, e-mail, message. Sans JavaScript, il envoie un `POST` à la Server Action et revient sur `#contact`. Avec JavaScript, il vérifie chaque champ quand on le quitte (l'erreur apparaît ou disparaît à ce moment-là, une fois le clic en cours terminé pour ne pas déplacer le bouton visé) et tous les champs à l'envoi, mesure le délai depuis l'affichage (`elapsed`) et envoie sans recharger la page. Les vérifications ([`lib/contact-validation.ts`](../../lib/contact-validation.ts), avec Zod) ne sont téléchargées que quand un visiteur entre dans un champ ; si elles n'arrivent pas, la Server Action vérifie tout. Ce dont le formulaire a besoin dès l'affichage est dans [`lib/contact-fields.ts`](../../lib/contact-fields.ts), qui ne doit pas importer Zod.
2. **Server Action** : `sendContact` dans [`app/[locale]/actions.ts`](../../app/[locale]/actions.ts). Elle appelle `handleContact(form, createSender())`.
3. **Traitement** : `handleContact` dans [`lib/contact.ts`](../../lib/contact.ts) applique l'anti-spam, valide les champs, construit l'e-mail (`buildEmail`) et l'envoie. Il renvoie un état : `sent`, `invalid` (avec les erreurs par champ), `tooFast` ou `unavailable`.
4. **Envoi** : `createSender` dans [`lib/contact-sender.ts`](../../lib/contact-sender.ts) appelle Resend. Un échec est journalisé sans jamais écrire le nom, l'e-mail ni le message du visiteur.

L'accueil reste statique : le sujet pré-rempli par l'URL est lu dans le navigateur, jamais pendant le rendu.

## Champs et limites

- Sujet : `talk` (« Une conférence »), `project` (« Un projet ») ou `question` (« Une question », par défaut).
- Nom : 1 à 100 caractères. E-mail valide, 254 au plus. Message : 10 à 5 000 caractères. Tout est rogné avant la vérification.
- Sujet pré-rempli par l'URL : `?sujet=conference|projet|question` sur `/fr`, `?topic=talk|project|question` sur `/en`. Une valeur inconnue est ignorée.

L'e-mail reçu a pour objet « <nom> te contacte pour une conférence » (ou « un projet », « une question ») et pour `Reply-To` l'adresse du visiteur : répondre suffit. Il est toujours écrit en français, puisque Julien est le seul à le lire.

## L'e-mail reçu

`contactEmailHtml` dans [`lib/contact-email.ts`](../../lib/contact-email.ts) construit la version HTML, aux couleurs du site : bandeau rouille avec le sujet, le nom et l'avatar, puis l'adresse et le message. Si le message vient du site anglais, une ligne le dit sous l'adresse. Une version texte brut part avec elle.

- Tout ce que saisit le visiteur est échappé dans cette fonction.
- Mise en page en tableaux et styles en ligne : les messageries ne lisent ni les variables CSS ni les polices du site. Les couleurs viennent de `lib/og-tokens.ts`, tenu égal à `app/tokens.css` par un test.
- L'avatar est `public/email/wave.png`, chargé depuis le site en production. En local, l'image n'apparaît pas dans un e-mail envoyé.

## Anti-spam

- **Champ piège** (`website`) : caché aux visiteurs, les robots le remplissent. S'il est rempli, la réponse est « envoyé » sans rien envoyer, pour ne rien leur apprendre.
- **Délai minimal** : `elapsed` inférieur à 3 000 ms donne une erreur visible (`tooFast`). Sans JavaScript, le délai ne peut pas être mesuré : le champ est vide et le message est accepté.
- **Pare-feu Vercel** : limite de débit, voir plus bas.

## Variables d'environnement

| Variable          | Rôle                                                      |
| ----------------- | --------------------------------------------------------- |
| `RESEND_API_KEY`  | Clé d'API Resend.                                         |
| `CONTACT_FROM`    | Adresse d'expédition, sur un domaine vérifié dans Resend. |
| `CONTACT_TO`      | Adresse qui reçoit les messages.                          |
| `CONTACT_DRY_RUN` | Tests uniquement : `1` n'envoie rien (voir ci-dessous).   |

Les trois premières se règlent dans Vercel (Production et Preview). Aucune adresse ni clé n'est dans le dépôt. Si l'une manque, l'envoi échoue et le visiteur voit « pas envoyé, réessaie dans quelques minutes ».

### `CONTACT_DRY_RUN` pour les tests

Avec `CONTACT_DRY_RUN=1`, `createSender` ne contacte pas Resend : il journalise « dry run » et réussit. Deux déclencheurs, présents dans le texte du message, servent aux scénarios :

- `[dry-run-fail]` : l'envoi échoue (état `unavailable`) ;
- `[dry-run-slow]` : l'envoi prend environ 2 s (pour voir l'état « envoi en cours »).

La variable est ignorée quand `VERCEL_ENV=production`. [`playwright.config.ts`](../../playwright.config.ts) la fixe pour le serveur de test. Contre un site déployé (`PLAYWRIGHT_BASE_URL`), les scénarios tagués `@mail-dry-run` sont ignorés, comme les `@fixture-feed`.

## Règle du pare-feu Vercel

À créer dans Vercel (projet, Firewall, règle personnalisée) :

- **Nom** : `contact-form`
- **Si** : méthode `POST`, **et** le chemin ne commence pas par `/_vercel/`
- **Alors** : limite de débit (rate limit), fenêtre fixe de 10 minutes, 5 requêtes, clé `IP`
- **Action** : refuser (`deny`, réponse 429)

Pourquoi tous les `POST` : le site n'a pas d'autre point d'entrée `POST` que ce formulaire, et un envoi sans JavaScript est un `POST` multipart ordinaire, sans en-tête `Next-Action` (l'identifiant de l'action est dans le corps) et pas forcément sur `/fr` ou `/en`. Une règle limitée à cet en-tête ou à ces chemins le laisserait passer. Les chemins `/_vercel/` (outils de Vercel, comme Web Analytics) restent hors de la règle.

Vérification sur un déploiement de preview, une fois la règle créée : envoyer six `POST` multipart à `/fr` depuis la même IP. Les cinq premiers passent, le sixième doit répondre `429`. Ces requêtes ne portent pas d'identifiant d'action : aucun e-mail ne part.

```sh
for i in 1 2 3 4 5 6; do
  curl -s -o /dev/null -w "%{http_code}\n" -F probe=1 "https://<preview>.vercel.app/fr"
done
```

Si la preview est protégée (Vercel Authentication), ajouter l'en-tête de contournement de la protection, ou faire le test sur une preview publique.

Écart connu : Next.js rapporte un refus 429 comme n'importe quel appel rejeté. Le visiteur voit donc le même message « pas envoyé, réessaie dans quelques minutes » que pour une panne, pas un texte dédié.

## L'adresse `contact@`

Fait le 2 janvier 2027. Le domaine est déclaré dans Resend (enregistrements DNS chez OVH : `resend._domainkey`, `rsend`, `send` et `_dmarc`). Dans Vercel, `CONTACT_FROM` et `CONTACT_TO` utilisent l'adresse `contact@` du domaine, une boîte OVH dont un filtre transfère une copie vers l'adresse personnelle de Julien. Pour répondre en tant que `contact@`, passer par le webmail OVH.

Changer une de ces variables demande un redéploiement, pas de code.

## Si du spam passe

Ajouter Cloudflare Turnstile, dans une PR à part (voir la décision dans [`docs/superpowers/specs/2026-12-13-contact-form-design.md`](../superpowers/specs/2026-12-13-contact-form-design.md)). Le champ piège, le délai et le pare-feu restent en place.

## Données personnelles

Le nom, l'e-mail et le message ne servent qu'à répondre. Le site ne les stocke pas ; l'e-mail reçu reste dans la boîte de Julien. La section « Données personnelles » de `content/mentions-legales.<langue>.mdx` le décrit.
