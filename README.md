# Détente (nom provisoire) : version sans dossiers

Application web installable (PWA) : un son doux avec fondu, un écran de nuit, des réglages.
Tout reste sur l’appareil : pas de compte, pas de serveur, pas de traceur.

## Fichiers (tous au même niveau, à la racine du dépôt)

    index.html            4 écrans (accueil, sons, nuit, réglages), un seul visible à la fois
    style.css             palette de la maquette
    app.js                navigation, audio avec fondu, minuterie, écran allumé, réglages
    sounds.js             liste des sons (ajoute une ligne par son)
    sw.js                 service worker : cache de l’application
    manifest.webmanifest  nom, couleurs, icônes (installation)
    icon-192.png          icônes provisoires à remplacer
    icon-512.png
    bruit-blanc.wav       un bruit blanc de démonstration (8 s en boucle)
    README.md             ce fichier

## Lancer en local

Dans le dossier : `php -S localhost:8000` (ou `python3 -m http.server 8000`), puis ouvre http://localhost:8000.
L’installation et le service worker exigent localhost ou HTTPS. Pour tester sur un téléphone, mets les fichiers
sur un hébergement HTTPS gratuit (GitHub Pages, par exemple).

## À savoir

- Un navigateur ne lance un son qu’après un geste : c’est le bouton « Commencer » qui le fait.
- Sur iPhone, `audio.volume` est en lecture seule : le fondu passe donc par Web Audio (GainNode).
- L’audio n’est pas mis en cache hors ligne : l’appli s’ouvre sans réseau, mais le son ne joue pas.
- Les réglages « Soir » et « Matin » sont seulement enregistrés : ils ne déclenchent rien pour l’instant.

## Pour la suite

1. Reformuler les textes de l’accueil et de l’écran de nuit qui disent que la lumière baisse toute seule, ou faire réellement baisser la luminosité.
2. Ajouter d’autres sons libres de droits : mets le fichier à côté des autres et ajoute une ligne dans sounds.js.
3. Le soir « tout seul » : automatisation du téléphone (Raccourcis iPhone, Routines Android) qui ouvre l’appli.
4. Cache hors ligne de l’audio.
5. Icônes définitives, puis tests avec de vrais testeurs.

## Changer le nom plus tard

Le nom « Détente » est provisoire. Pour le remplacer, modifie ces endroits :

1. `index.html` : la balise `<title>` et le petit libellé en haut de l’écran d’accueil.
2. `manifest.webmanifest` : `name` et `short_name`.
3. `sw.js` : la constante `CACHE` (ex. `monnom-v1`).
4. `app.js` : la constante `KEY` (ex. `monnom:v1`) et le commentaire du haut. Changer `KEY` fait perdre les réglages déjà enregistrés sur les appareils de test.
5. Ce README, et le nom du dépôt (il apparaît dans l’adresse du site).

## Publier une mise à jour

Le service worker garde l’application en cache. Après chaque modification, change la valeur de `CACHE` dans `sw.js` (`detente-v3` devient `detente-v4`), sinon les téléphones gardent l’ancienne version.

## Règles du projet

- Aucun traceur, aucune publicité, aucun outil d’analyse tiers.
- Aucune donnée envoyée à un serveur. Si un serveur apparaît un jour, il ne sert qu’à livrer du contenu.
- Aucune promesse médicale dans le texte de l’appli.
