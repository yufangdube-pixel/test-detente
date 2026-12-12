# Détente (nom provisoire) : version sans dossiers

Application web installable (PWA) : un son doux avec fondu, un écran de nuit, des réglages.
Tout reste sur l’appareil : pas de compte, pas de serveur, pas de traceur.

## Fichiers (tous au même niveau, à la racine du dépôt)

    index.html            5 écrans (accueil, sons, nuit, réglages, numéros d’aide), un seul visible à la fois
    style.css             trois thèmes sombres (variables CSS)
    theme.js              applique le thème choisi avant l’affichage
    app.js                navigation, audio avec fondu, minuterie, écran allumé, réglages
    sounds.js             liste des sons (ajoute une ligne par son)
    sw.js                 service worker : cache de l’application
    manifest.webmanifest  nom, couleurs, icônes (installation)
    icon-192.png          icônes provisoires à remplacer
    icon-512.png
    bruit-doux.wav        les cinq sons intégrés : bruit doux, bruit blanc (blanc-clair.wav),
    blanc-clair.wav       bruit brun, vagues, pluie douce. Fabriqués par calcul (aucun droit
    bruit-brun.wav        d'auteur) et faits pour boucler sans coupure.
    vagues.wav
    pluie.wav
    README.md             ce fichier

## Lancer en local

Dans le dossier : `php -S localhost:8000` (ou `python3 -m http.server 8000`), puis ouvre http://localhost:8000.
L’installation et le service worker exigent localhost ou HTTPS. Pour tester sur un téléphone, mets les fichiers
sur un hébergement HTTPS gratuit (GitHub Pages, par exemple).

## À savoir

- Un navigateur ne lance un son qu’après un geste : c’est le bouton « Commencer » qui le fait.
- Sur iPhone, `audio.volume` est en lecture seule : le fondu passe donc par Web Audio (GainNode).
- Le fondu d'entrée est exponentiel, pas linéaire : l'oreille entend le volume de façon logarithmique, et un fondu linéaire a l'air de « partir d'un coup ». Durée réglable dans les réglages (30 s par défaut). Constantes en haut de `app.js` : `LEVEL`, `FLOOR`, `FADE_QUIT`, `FADE_END`.
- Sons ajoutés par la personne : écran « Changer le son » > « Ajouter un de mes sons ». Les fichiers sont gardés dans l'appareil (IndexedDB), 40 Mo au maximum chacun, jamais envoyés ailleurs. Effacer les données du site les efface aussi.
- Trois thèmes, tous sombres (Nuit, Forêt, Crépuscule) : un jeu de variables CSS par thème dans `style.css`. L'écran de nuit est encore plus sombre dans chaque thème.
- Bouton « Appeler » (accueil et écran de nuit), à part du reste : séparé par un trait et d’une couleur fixe, qui ne change pas avec le thème. C’est un simple lien `tel:` vers le contact de confiance saisi dans les réglages. Seuls les chiffres et le « + » sont gardés. L'appli ne compose jamais rien toute seule ; sur iPhone, le téléphone demande une confirmation avant d'appeler.
- L’audio n’est pas mis en cache hors ligne : l’appli s’ouvre sans réseau, mais le son ne joue pas.
- Les réglages « Soir » et « Matin » sont seulement enregistrés : ils ne déclenchent rien pour l’instant.

## Sécurité

- La page porte une politique de sécurité (CSP, balise `<meta>` dans `index.html`) : seuls les fichiers du site lui-même peuvent s'exécuter ou se charger, rien d'extérieur (`default-src 'none'`). Conséquence : **pas de script ni de style écrit dans le HTML** (`<script>…</script>`, `style="…"`), et toute ressource externe sera bloquée. Mets le code dans un fichier à part.
- Aucune bibliothèque tierce, aucun appel réseau, aucun cookie. Les textes saisis sont toujours affichés avec `textContent`, jamais `innerHTML`.

## Pour la suite

1. Reformuler les textes de l’accueil et de l’écran de nuit qui disent que la lumière baisse toute seule, ou faire réellement baisser la luminosité.
2. Des sons enregistrés (vraie pluie, feu de bois…) en plus des sons fabriqués : mets le fichier à côté des autres et ajoute une ligne dans sounds.js. Vérifie la licence.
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

Le service worker garde l’application en cache. Après chaque modification, change la valeur de `CACHE` dans `sw.js` (`detente-v12` devient `detente-v13`), sinon les téléphones gardent l’ancienne version.

## Licence

Tous droits réservés (fichier `LICENSE`). Le titulaire inscrit pour l'instant est « Détente », le nom provisoire : remplace-le par le nom de la personne ou de l'entreprise qui détient les droits, dans `LICENSE` et dans le pied de page de `index.html`.

## Règles du projet

- Aucun traceur, aucune publicité, aucun outil d’analyse tiers.
- Aucune donnée envoyée à un serveur. Si un serveur apparaît un jour, il ne sert qu’à livrer du contenu.
- Aucune promesse médicale dans le texte de l’appli.
