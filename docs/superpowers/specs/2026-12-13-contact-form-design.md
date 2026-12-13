# Formulaire de contact : design

13 décembre 2026 · premier chantier du lot 5 (« Contact et finitions ») · brief : document de conception local, section « Formulaire de contact » · maquette : artboard Accueil (FR et EN) du [canvas Site perso](https://claude.ai/artifact/R8bTr1kURQiuMejpL1wr5f), bloc `#contact` · lot précédent : [intégration UI](2026-11-29-lot-ui-integration-design.md)

## Intention

Sur l'accueil, le bloc contact n'a aujourd'hui qu'un bouton « Écrire un e-mail » (mailto). Julien veut un vrai formulaire, celui de la maquette, pour qu'un visiteur lui écrive depuis le site sans ouvrir sa messagerie. Le message lui arrive par e-mail. Le site ne stocke rien.

Le lot 5 regroupe quatre chantiers indépendants. Ce document ne couvre que le formulaire et la section « Données personnelles » des mentions légales. Les trois autres chantiers ont chacun leur design plus tard :

- le domaine et la redirection `contact@` ;
- les finitions : analytics, Open Graph, sitemap, audits ;
- la page 404 sans JavaScript.

## Objectifs

- Le formulaire de la maquette dans le bloc contact, en FR et en EN : choix du sujet, nom, e-mail, message.
- L'envoi par une Server Action qui appelle Resend. Julien reçoit le message dans sa boîte et peut répondre d'un clic.
- Le formulaire fonctionne sans JavaScript. Avec JavaScript, l'envoi se fait sans recharger la page.
- Un anti-spam sans CAPTCHA visuel : champ piège, délai minimal, limite par IP au pare-feu Vercel.
- Une section « Données personnelles » dans les mentions légales, FR et EN.

## Non-objectifs

- **Domaine et `contact@`** : chantier suivant. Ici, l'envoi part de l'adresse de test de Resend.
- **E-mail de confirmation au visiteur** : l'adresse de test ne peut écrire qu'au titulaire du compte Resend. Un accusé de réception n'apporterait d'ailleurs pas grand-chose.
- **Cloudflare Turnstile** : seulement si du spam passe malgré tout, dans une PR à part.
- **Liens « Me contacter » sur les autres pages** : la maquette n'en dessine pas. Le formulaire sait lire un sujet dans l'URL, mais aucun lien n'est ajouté ici.
- **Section « Cookies »** des mentions légales : inchangée. Elle sera revue avec Vercel Web Analytics, dans le chantier des finitions.

## Anti-objectifs

- Un message perdu sans que le visiteur le sache : si l'envoi échoue, il doit le voir et garder son texte.
- Un accueil qui n'est plus prérendu (`pnpm check:static`).
- Un formulaire inutilisable au clavier, sans JavaScript ou avec un lecteur d'écran.
- Une donnée du visiteur stockée par le site : ni base, ni fichier, ni log du contenu.
- La clé Resend ou une adresse de destination écrite dans le dépôt public.

## Contraintes

- Next.js 16 (App Router), React 19, TypeScript strict, Zod 4, next-intl, CSS Modules avec les seuls tokens de `app/tokens.css`. Rien de tout ça ne change.
- L'accueil (`app/[locale]/page.tsx`) reste généré au build. Le serveur ne lit donc ni la requête ni ses paramètres pour l'afficher.
- **Resend, offre gratuite** (doc Resend, consultée le 13 décembre 2026) :
  - 100 e-mails par jour et 3 000 par mois ;
  - contenu et historique des envois conservés 30 jours ;
  - avec l'expéditeur `onboarding@resend.dev`, le seul destinataire possible est l'adresse du compte Resend.
- **Pare-feu Vercel, plan Hobby** (doc Vercel, consultée le 13 décembre 2026) : une seule règle de limitation de débit par projet. Le comptage se fait par IP, sur une fenêtre fixe de 10 s à 10 min.
- Le plan Hobby de Vercel est réservé à un usage non commercial. Le formulaire ne propose donc aucune prestation payante (décision ci-dessous).

## Décisions prises avec Julien (13 décembre 2026)

1. **Mise en ligne avant le domaine.** L'expéditeur est `onboarding@resend.dev`, le destinataire l'adresse du compte Resend de Julien. Le passage à `contact@` ne demandera que de changer des variables d'environnement.
2. **Limite par IP au pare-feu Vercel** : la règle de limitation du plan Hobby, réglée dans le tableau de bord Vercel et documentée dans le dépôt. Pas de stockage partagé (Upstash), pas de compteur dans le code.
3. **Sujets** : _Une conférence_, _Un projet_, _Une question_ (EN : _A talk_, _A project_, _A question_). La puce « Un photo shoot » de la maquette est retirée, pour ne pas proposer de prestation payante sur le plan Hobby.
4. **Conservation** : 3 ans après le dernier échange, dans la boîte de Julien.
5. **Approche 1** (ci-dessous) : Server Action et formulaire amélioré par JavaScript.
6. **États absents de la maquette avec la charte actuelle** : pas de nouvelle couleur. Une erreur s'affiche en rouille (`--color-accent`, 6,7:1 sur le rosé), avec une icône « ! » et une bordure de champ plus épaisse. Le texte et l'icône portent le sens, pas la couleur seule. Le bouton « Envoi… » garde le verre rouille, atténué. Julien valide ces états sur les captures de la PR (formulaire en erreur, erreur générale, envoi en cours).

## Approches envisagées

| Approche                                                                       | Pour                                                                                       | Contre                                                                                    |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| **1. Server Action + formulaire amélioré par JavaScript** (retenue par Julien) | Fonctionne sans JavaScript ; pas de route d'API à protéger ; c'est ce que prévoit le brief | Le délai minimal ne se mesure qu'avec JavaScript (l'accueil est prérendu, voir Anti-spam) |
| 2. Route d'API `/api/contact` appelée en `fetch`                               | Schéma classique                                                                           | Plus rien ne marche sans JavaScript ; une route de plus à protéger                        |
| 3. Service externe (Formspree, Web3Forms)                                      | Aucun code serveur                                                                         | Un tiers de plus voit les messages ; Resend devient inutile ; contraire à la décision 1   |

## Le design

### Le formulaire

Il prend la place de la colonne de droite du bloc contact : le bouton mailto et sa note disparaissent. La colonne de gauche ne change pas (avatar, titre, présentation, liens réseaux). Il reprend la maquette :

- **« De quoi veux-tu parler ? »** (EN : _What do you want to talk about?_) : un `fieldset` avec trois puces. Ce sont de vrais boutons radio (`name="topic"`) habillés en puces, utilisables au clavier et sans JavaScript. _Une question_ est cochée par défaut _(choix du builder)_.
- **Nom** et **E-mail** côte à côte (empilés quand la place manque), puis **Message**. Tous les champs sont obligatoires, avec des `label` visibles et des attributs `autocomplete` (`name`, `email`).
- **Champ piège** `website` : caché à l'œil et aux lecteurs d'écran, hors de l'ordre de tabulation, comme dans la maquette.
- **Note** sous le formulaire, reprise de la maquette : « Ton message m'arrive par e-mail, rien n'est stocké sur le site. » suivie du lien Mentions légales, puis le bouton « Envoyer → » en verre rouille.
- **Après l'envoi** : la coche, « Merci, message envoyé ! », « Je te réponds au plus vite. » et le bouton « Écrire un autre message », qui remet le formulaire vide. Cet état est annoncé aux lecteurs d'écran (`role="status"`) et le focus s'y place.

Les textes FR et EN vont dans `messages/*.json`, clé `HomePage` comme le reste du bloc. Les clés `contactEmail` et `contactNote` sont remplacées.

### Sujet prérempli par l'URL

`?sujet=conference`, `?sujet=projet` ou `?sujet=question` coche la puce correspondante. En anglais, le paramètre est `topic`, avec `talk`, `project` et `question`. Un petit script client lit le paramètre une fois la page chargée : le serveur ne le lit jamais, pour que l'accueil reste prérendu. Une valeur inconnue est ignorée. Sans JavaScript, le paramètre est ignoré. Les noms exacts du paramètre et des valeurs sont le choix du builder, tant qu'ils sont lisibles dans la langue de la page.

### L'envoi

- **Sans JavaScript** : le `form` a pour `action` la Server Action. Le navigateur envoie le formulaire, puis la page revient avec l'écran « Merci » ou les erreurs, et le texte saisi est conservé.
- **Avec JavaScript** : un composant client (`"use client"`, `useActionState`) envoie sans recharger. Pendant l'envoi, le bouton passe à « Envoi… » et ne peut pas être cliqué deux fois. Les erreurs s'affichent sous les champs concernés (reliées par `aria-describedby`), et une erreur générale au-dessus du bouton. Le focus va au premier champ en erreur.
- **Validation** : un schéma Zod partagé par le client et le serveur. Le serveur valide toujours, même quand le client a validé. Limites proposées _(choix du builder)_ : nom de 1 à 100 caractères, e-mail valide, message de 10 à 5 000 caractères, sujet parmi les trois valeurs.
- **E-mail envoyé** _(choix du builder)_ :
  - expéditeur : variable `CONTACT_FROM` (aujourd'hui `onboarding@resend.dev`) ;
  - destinataire : variable `CONTACT_TO` ;
  - `reply-to` : l'adresse du visiteur ;
  - objet : `[Site] <sujet> — <nom>` ;
  - corps : texte brut avec le sujet, le nom, l'e-mail, la langue de la page et le message, échappé (pas de HTML venu du visiteur).
  - Le gabarit est en anglais, comme toute sortie du programme (règle du dépôt). Le message du visiteur reste tel qu'il l'a écrit.
- **Échecs** : si Resend refuse (quota, panne, clé absente), le visiteur voit « Le message n'est pas parti. Réessaie dans un moment, ou écris-moi sur LinkedIn. » et garde son texte. Côté serveur, on journalise l'erreur sans le contenu du message.
- **Clé** : `RESEND_API_KEY`, variable d'environnement Vercel (Production et Preview), jamais dans le dépôt. Le SDK officiel `resend` ou un appel HTTP direct : _(choix du builder)_.

### Anti-spam

- **Champ piège** : s'il est rempli, la Server Action répond comme si l'envoi avait réussi, sans rien envoyer. Le robot ne sait pas qu'il a été repéré.
- **Délai minimal** : le script client mesure dans le navigateur le temps écoulé depuis que le formulaire est devenu utilisable, et l'envoie dans un champ caché, en millisecondes. Il n'y a pas d'heure absolue, donc pas de souci d'horloge. Sous 3 secondes _(choix du builder pour la valeur)_, le serveur n'envoie rien et répond par une erreur visible : « Ton message est parti un peu vite. Vérifie-le, puis renvoie-le. ». Le texte reste dans les champs. Un humain pressé (remplissage automatique, message collé) ne perd ainsi jamais son message, quitte à ce qu'un robot qui exécute le JavaScript comprenne qu'il a été repéré _(choix du builder, pour respecter l'anti-objectif du message perdu)_. Sans JavaScript, ce champ est vide et l'envoi est accepté. L'accueil étant prérendu, le serveur ne peut pas fournir lui-même cette heure. Les envois sans JavaScript restent protégés par le champ piège et le pare-feu.
- **Limite par IP** : la règle de limitation de débit du pare-feu Vercel. Valeurs proposées _(choix du builder)_ :
  - conditions : méthode `POST`, chemin qui ne commence pas par `/_vercel/`. Le site n'a pas d'autre point d'entrée `POST`, et un envoi sans JavaScript est un `POST` multipart sans en-tête `Next-Action` (l'identifiant de l'action est dans le corps), que Next.js peut aussi accepter sur un autre chemin de page : une condition sur cet en-tête ou sur `/fr` et `/en` le laisserait passer ;
  - limite : 5 requêtes par IP sur une fenêtre de 10 minutes ;
  - action : refus (`429`).

  Comme la règle vit dans le tableau de bord Vercel, la documentation (`docs/features/contact.md`) en donne les réglages exacts. Côté interface, Next.js signale un refus `429` comme n'importe quel appel rejeté : le visiteur voit donc le même message que pour un échec d'envoi, « Le message n'est pas parti. Réessaie dans quelques minutes, ou écris-moi sur LinkedIn. » (écart relevé au plan, validé le 13 décembre 2026). Sans JavaScript, le visiteur voit la page d'erreur du pare-feu : c'est accepté.

### Mentions légales

Une section « Données personnelles » / « Personal data », insérée avant « Cookies » dans `content/mentions-legales.fr.mdx` et `.en.mdx`. Elle reprend le texte de la maquette, avec ces compléments :

- Le formulaire recueille le nom, l'e-mail, le sujet et le message, uniquement pour répondre. Ces données ne sont ni vendues ni transmises à d'autres fins.
- Elles transitent par Resend (Resend, Inc., États-Unis), le prestataire d'envoi, qui les conserve 30 jours. Elles sont ensuite conservées dans la boîte e-mail de Julien, au plus 3 ans après le dernier échange, puis supprimées.
- Droits RGPD (accès, rectification, suppression) en écrivant à l'adresse de `profile.email`, déjà passée en prop au MDX. Recours possible auprès de la CNIL.

La rédaction exacte, FR puis EN, est faite par le builder et relue par Julien dans la PR.

## Tests

- **Unitaires** (Vitest) :
  - le schéma Zod : sujet inconnu, e-mail invalide, message trop court ou trop long ;
  - la Server Action, avec l'envoi simulé : champ piège rempli, envoi trop rapide, refus de Resend, succès (vérifier `reply-to`, objet, échappement du corps) ;
  - la lecture du sujet dans l'URL.
- **BDD** (`features/contact.feature`), contre `pnpm start`, avec un envoi factice pour ne jamais appeler Resend. Une variable d'environnement explicite, réservée aux tests, remplace l'envoi réel par une réponse réussie ; son nom est le choix du builder. Sans cette variable, une clé absente est une erreur, jamais un faux succès. Scénarios :
  - envoyer un message en FR et en EN, et voir « Merci » ;
  - champ vide, puis erreur affichée et focus sur le champ ;
  - envoyer avec JavaScript désactivé ;
  - `?sujet=conference` coche la bonne puce ;
  - « Écrire un autre message » remet le formulaire vide ;
  - choisir un sujet au clavier ;
  - `axe` sur le formulaire vide, en erreur et après l'envoi, en 1 440 px et en 390 px.
- **`features/legal.feature`** : la section « Données personnelles » est présente en FR et en EN.
- **`pnpm check:static`** : l'accueil reste prérendu.
- **Vérification visuelle** contre l'artboard Accueil FR et EN, en 1 440 px et en 390 px, avec des captures dans la PR. Les états que la maquette ne dessine pas (envoi en cours, champ en erreur, erreur générale) ont aussi leurs captures, pour la validation de Julien (décision 6).
- **Avant le merge, sur la preview Vercel**, Julien envoie un vrai message de bout en bout, une fois `RESEND_API_KEY` et les variables `CONTACT_*` créées.

## Documentation

- `docs/features/contact.md` (nouveau) :
  - le trajet d'un message et les variables d'environnement ;
  - les réglages exacts de la règle du pare-feu ;
  - le passage à `contact@`, quand le domaine existera ;
  - que faire si du spam passe (Turnstile).
- `docs/features/home.md` : le bloc contact contient le formulaire.
- `CLAUDE.md` : les variables d'environnement du formulaire.
- Roadmap du document de conception (local) : cocher le formulaire au lot 5, noter le lot d'intégration UI comme terminé.

## Ce que Julien fait à la main

- Créer le compte Resend, avec l'adresse qui recevra les messages, et une clé d'API.
- Ajouter `RESEND_API_KEY`, `CONTACT_FROM` et `CONTACT_TO` dans Vercel (Production et Preview).
- Créer la règle de limitation de débit dans le pare-feu Vercel, d'après `docs/features/contact.md`.
- La vérifier sur une preview : six `POST` multipart envoyés avec `curl` à `/fr` de la preview, le sixième doit répondre `429` (commande dans `docs/features/contact.md`).

## Laissé au builder

- Le découpage en composants et l'emplacement de la Server Action (le brief suggère `app/[locale]/actions.ts`).
- Les noms des modules CSS et des clés de messages.
- Le SDK `resend` ou l'appel HTTP direct.
- Les valeurs marquées _(choix du builder)_ ci-dessus.
