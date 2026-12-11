# Veilleuse : squelette de projet

Application web installable (PWA) : un son doux avec fondu, un écran de nuit, des réglages.
Tout reste sur l’appareil : pas de compte, pas de serveur, pas de traceur.

## Structure

    veilleuse/
      index.html            4 écrans (accueil, sons, nuit, réglages), un seul visible à la fois
      manifest.webmanifest  nom, couleurs, icônes (installation)
      sw.js                 service worker : cache de l’application
      css/style.css         palette de la maquette
      js/sounds.js          liste des sons (ajoute une ligne par son)
      js/app.js             navigation, audio avec fondu, minuterie, écran allumé, réglages
      audio/bruit-blanc.wav un bruit blanc de démonstration (8 s en boucle)
      icons/                icônes provisoires à remplacer

## Lancer en local

Dans le dossier : `php -S localhost:8000` (ou `python3 -m http.server 8000`), puis ouvre http://localhost:8000.
L’installation et le service worker exigent localhost ou HTTPS. Pour tester sur un téléphone, déploie le dossier
sur un hébergement HTTPS gratuit (GitHub Pages, Netlify).

## À savoir

- Un navigateur ne lance un son qu’après un geste : c’est le bouton « Lancer la veilleuse » qui le fait.
- Sur iPhone, `audio.volume` est en lecture seule : le fondu passe donc par Web Audio (GainNode).
- L’audio n’est pas mis en cache hors ligne : Safari demande un traitement particulier des requêtes Range.

## Pour la suite

1. Remplacer l’écran de nuit par la version de la maquette et ajouter la lumière très faible au toucher.
2. Ajouter d’autres sons libres de droits dans audio/ et dans js/sounds.js.
3. Le soir « tout seul » : automatisation du téléphone (Raccourcis iPhone, Routines Android) qui ouvre l’appli.
4. Cache hors ligne de l’audio.
5. Icônes définitives, puis tests avec de vrais ados.

## Règles du projet

- Aucun traceur, aucune publicité, aucun outil d’analyse tiers.
- Aucune donnée envoyée à un serveur. Si un serveur apparaît un jour, il ne sert qu’à livrer du contenu.
- Aucune promesse médicale dans le texte de l’appli.