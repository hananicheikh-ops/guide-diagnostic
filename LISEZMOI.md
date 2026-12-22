# Guide pratique de diagnostic des maladies — mise en ligne

Site indépendant : les utilisateurs créent leur demande avec leur e-mail, vous acceptez ou refusez dans votre espace administrateur, et ils accèdent au guide. Aucun compte Claude n'est nécessaire.

Fichiers :

| Fichier | Rôle |
|---|---|
| `index.html`, `app.js`, `icons.js` | Le site |
| `config.js` | Votre configuration Firebase et votre e-mail administrateur (à remplir) |
| `seed.js` | Contenu du guide (cultures, maladies). À **supprimer du site** une fois installé |
| `firestore.rules` | Règles de sécurité de la base (à coller dans Firebase) |

## Étape 1 — Créer le projet Firebase (gratuit, environ 10 minutes)

1. Allez sur https://console.firebase.google.com et connectez-vous avec un compte Google.
2. **Créer un projet** : donnez-lui un nom (ex. `guide-diagnostic`). Google Analytics n'est pas nécessaire.
3. Menu **Build › Authentication** › **Commencer** › onglet **Sign-in method** › activez **Adresse e-mail/Mot de passe**.
4. Menu **Build › Firestore Database** › **Créer une base de données** › choisissez un emplacement (ex. `europe-west`) › mode **production**.
5. Dans Firestore, onglet **Règles** : remplacez tout par le contenu de `firestore.rules`, **remplacez `A_REMPLIR@exemple.com` par votre e-mail**, puis **Publier**.
6. **Paramètres du projet** (roue dentée) › **Vos applications** › icône **Web `</>`** › donnez un nom › **Enregistrer l'application**. Copiez les valeurs de `firebaseConfig`.

## Étape 2 — Remplir `config.js`

Collez les valeurs (`apiKey`, `authDomain`, `projectId`…) à la place des `A_REMPLIR`, et mettez votre e-mail dans `ADMIN_EMAIL` (le même que dans les règles).

Ces valeurs ne sont pas secrètes : c'est normal qu'elles soient visibles dans le site. La protection vient des règles Firestore.

## Étape 3 — Mettre le site en ligne (GitHub Pages, gratuit)

1. Sur https://github.com, créez un dépôt (ex. `guide-diagnostic`).
2. **Add file › Upload files** : déposez tous les fichiers de ce dossier, puis **Commit**.
3. **Settings › Pages** › Source : **Deploy from a branch** › branche `main`, dossier `/ (root)` › **Save**.
4. Après une à deux minutes, le site est à l'adresse `https://VOTRE-NOM.github.io/guide-diagnostic/`.
5. Dans Firebase › **Authentication › Settings › Domaines autorisés** › **Ajouter un domaine** : `VOTRE-NOM.github.io`.

## Étape 4 — Votre premier accès (administrateur)

1. Ouvrez le site › onglet **Demander l'accès** › créez votre compte avec **votre e-mail administrateur**.
2. Vous recevez un e-mail de confirmation : cliquez sur le lien, puis sur **J'ai confirmé** dans le site.
3. Dans le **Tableau de bord**, cliquez sur **Installer le contenu du guide** (une seule fois).
4. **Important :** supprimez ensuite `seed.js` de votre dépôt GitHub (ouvrez le fichier › icône corbeille › Commit). Tant qu'il est en ligne, son contenu est lisible sans autorisation. Le site vous le rappelle tant que le fichier existe.

## Tableau de bord administrateur

Quand vous vous connectez avec votre e-mail administrateur, vous arrivez directement sur le **tableau de bord** :

- **Compteurs** : demandes reçues, en attente, acceptées, refusées (cliquez sur un compteur pour filtrer).
- **Recherche** par nom, e-mail, établissement ou motif.
- **Tableau des demandes** : nom, e-mail, établissement, motif, date de la demande, statut, date de la décision, dernière visite des utilisateurs acceptés.
- **Actions** : Accepter, Refuser, Révoquer (retire l'accès immédiatement), Supprimer (efface la demande ; la personne pourra en refaire une).
- **Accepter toutes les demandes en attente** affichées, en un clic.
- **Exporter la liste (CSV)** pour l'ouvrir dans Excel.

Le site n'envoie pas de notification : ouvrez le tableau de bord pour voir les nouvelles demandes (compteur rouge dans le menu).

## Photos des observations

Sous chaque diagnostic, l'utilisateur accepté peut **joindre une photo** de la maladie observée, avec un commentaire. La photo est réduite automatiquement (environ 100 à 500 Ko) et enregistrée dans Firestore avec la culture, les symptômes cochés et le diagnostic proposé.

- Vous la recevez dans **Observations reçues** (compteur rouge = photos sans avis). Écrivez votre avis puis **Envoyer l'avis**.
- L'utilisateur voit votre avis dans **Mes observations** (compteur rouge = nouvel avis).
- Le plan gratuit de Firestore (1 Go) permet de stocker plusieurs milliers de photos. Supprimez les anciennes au besoin.
- **Après cette mise à jour, recollez `firestore.rules` dans Firebase** (Firestore › Règles › Publier) : les règles des photos y ont été ajoutées.

## Recevoir les photos dans Google Drive

Chaque photo envoyée peut aussi être copiée dans votre Google Drive, dans un dossier « Guide diagnostic – Photos » rangé par culture. Fichiers nommés `date_culture_utilisateur.jpg`, avec les symptômes, le diagnostic et le commentaire dans la description du fichier.

1. Ouvrez https://script.google.com avec le compte Google dont vous voulez utiliser le Drive › **Nouveau projet**.
2. Effacez le code présent et collez tout le contenu de `google-drive-script.gs`. Renommez le projet (ex. « Photos guide diagnostic ») › **Enregistrer** (icône disquette).
3. En haut, choisissez la fonction **autoriser** › **Exécuter** › **Examiner les autorisations** › votre compte › **Paramètres avancés › Accéder à … (non sécurisé)** › **Autoriser**. (C'est votre propre script : l'avertissement est normal.)
4. **Déployer › Nouveau déploiement** › icône roue dentée › **Application Web** :
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
   - **Déployer**, puis copiez l'**URL de l'application Web** (elle se termine par `/exec`).
5. Collez cette URL dans `config.js`, rubrique `DRIVE_URL` (ou envoyez-la à Claude).

Le script n'accepte que les envois d'utilisateurs connectés au guide (jeton Firebase vérifié). Si Drive est indisponible, la photo est quand même enregistrée dans le site.

## Ajouter d'autres administrateurs

Dans le **Tableau de bord**, ouvrez **Administrateurs** › saisissez l'e-mail › **Ajouter**. Seul l'administrateur principal (celui de `config.js`) peut ajouter ou retirer des administrateurs.

La personne crée ensuite son compte avec cette adresse via **Demander l'accès**, confirme son e-mail, et arrive directement sur le tableau de bord. **Retirer** lui enlève immédiatement ses droits.

Après cette mise à jour, **recollez `firestore.rules` dans Firebase** (Firestore › Règles › Publier).

## Modifier le contenu plus tard

Le contenu est stocké dans Firestore (collection `guide`, document `contenu`). Pour le changer : remettez un `seed.js` modifié sur le site, supprimez le document `guide/contenu` dans la console Firestore, cliquez à nouveau sur **Installer le contenu du guide**, puis supprimez `seed.js`.

## Mettre à jour le contenu du guide

Le contenu (maladies, troubles, symptômes) est stocké dans la base protégée, pas sur le site.
Pour le mettre à jour : connectez-vous en administrateur → **Tableau de bord** → **Mettre à jour le contenu du guide** → choisissez le fichier `contenu-guide.json` fourni.
Ne mettez jamais ce fichier sur GitHub : il est lisible par tous.

## Galerie de photos de symptômes

Chaque fiche affiche des photos de référence (Wikimedia Commons, auteur et licence visibles en agrandissant la photo) et les photos de terrain que vous avez validées.
Pour valider une photo : **Observations reçues** → **Ajouter cette photo à la galerie** → choisissez la fiche → **Ajouter à la galerie**. Pour la retirer, ouvrez-la dans la fiche → **Retirer de la galerie**.
Les photos validées sont rangées dans la collection `guide` : aucune règle Firestore supplémentaire n'est nécessaire.
