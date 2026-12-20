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

## Prévenir l'utilisateur par e-mail quand vous l'acceptez

**Sans configuration** : après « Accepter », un bouton **Prévenir par e-mail** ouvre votre messagerie avec le message déjà rédigé ; il ne reste qu'à cliquer sur Envoyer. Le même bouton reste disponible sur la ligne de chaque utilisateur accepté.

**Envoi automatique (gratuit, 200 e-mails par mois) avec EmailJS :**

1. Créez un compte sur https://www.emailjs.com (Sign Up).
2. **Email Services › Add New Service** › choisissez **Gmail** (ou Outlook), connectez la boîte qui enverra les e-mails › **Create Service**. Notez le **Service ID**.
3. **Email Templates › Create New Template** :
   - **Subject** : `{{subject}}`
   - **Content** : `{{message}}`
   - À droite, **To Email** : `{{to_email}}` ; **From Name** : `Guide de diagnostic`
   - **Save**. Notez le **Template ID**.
4. **Account › General** : notez la **Public Key**.
5. Mettez ces trois valeurs dans `config.js`, rubrique `EMAILJS` (ou envoyez-les à Claude).

Ensuite, chaque clic sur **Accepter** (ou **Accepter tout**) envoie automatiquement l'e-mail à l'utilisateur, et le tableau de bord indique « E-mail envoyé le … ». Le bouton **Renvoyer l'e-mail** permet de le renvoyer.

## Modifier le contenu plus tard

Le contenu est stocké dans Firestore (collection `guide`, document `contenu`). Pour le changer : remettez un `seed.js` modifié sur le site, supprimez le document `guide/contenu` dans la console Firestore, cliquez à nouveau sur **Installer le contenu du guide**, puis supprimez `seed.js`.
