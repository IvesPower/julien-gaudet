# E-mail du formulaire de contact aux couleurs du site : design

2 janvier 2027 · demande de Julien · **statut : développement lancé par Julien le 2 janvier 2027, rendu à valider dans la PR**

Les points marqués _(proposé)_ sont des choix de Claude, à corriger si besoin.

## Intention

L'e-mail que Julien reçoit quand un visiteur remplit le formulaire est en texte brut. Il doit reprendre la direction artistique du site et se lire d'un coup d'œil, sur ordinateur et sur téléphone.

## Objectifs

- **Bandeau rouille** avec le sujet, « <nom> t’a écrit » et l'avatar qui salue _(proposé : maquette 1, conseillée parmi les deux montrées)_.
- **Carte blanche** sur le fond crème : adresse du visiteur, mention « Message envoyé depuis la version anglaise du site » quand c'est le cas, filet, message avec ses retours à la ligne.
- **Pas de bouton « Répondre »** (Julien, 2 janvier 2027) : l'e-mail se lit déjà dans une messagerie et `Reply-To` suffit.
- _(proposé)_ Titre plus petit sur téléphone.
- **Textes en français** (Julien, 2 janvier 2027, après le premier envoi réel), quelle que soit la langue de la page.
- **Objet** : « <nom> te contacte pour une conférence / un projet / une question » _(proposé)_, à la place de `[Site] A talk — <nom>`.
- La version texte brut reste envoyée avec la version HTML.

## Non-objectifs

- Pas d'e-mail de confirmation au visiteur (option B, écartée pour l'instant).
- Destinataire, anti-spam et formulaire ne changent pas.

## Contraintes

- Tout ce que saisit le visiteur est échappé : aucun HTML ne passe.
- Mise en page en tableaux et styles en ligne, comme l'exigent les messageries. Inter si elle est installée, sinon Arial ou Helvetica.
- L'avatar est un PNG servi par le site. S'il est bloqué, l'e-mail reste complet.

## Approches

1. **Un gabarit HTML écrit à la main** _(choisi, proposé)_ : un seul e-mail, aucune dépendance.
2. **React Email** : plus confortable avec plusieurs e-mails, mais des dépendances en plus pour un seul.
3. **Modèle hébergé chez Resend** : modifiable sans déployer, mais hors du dépôt et des tests.
