# Porte-courage : version sans dossiers

Application web installable (PWA) : un son doux avec fondu, un écran de nuit, un écran « Me calmer maintenant » pour les moments de panique ou de peur, des réglages.
Tout reste sur l’appareil : pas de compte, pas de serveur, pas de traceur.

## Où j’en suis (note pour reprendre plus tard)

Site de test en ligne : https://yufangdube-pixel.github.io/test-detente/ (GitHub Pages, branche `main`). Dernière mise à jour du cache : `detente-v27` (sons : `detente-sons-v2`).

**Fait et vérifié sur ordinateur (navigateur simulé)**
- Les 7 écrans : accueil, choix du son, écran de nuit, « Me calmer maintenant », numéros d’aide, réglages, confidentialité.
- Fiabilité : les 5 sons sont gardés dans le téléphone et jouent sans réseau ; pendant le son, au choix « Veilleuse » (écran allumé, très faible) ou « Écran éteint » (le téléphone éteint l’écran, le son continue) ; la fin du son est réglée d’avance dans le moteur audio, pour qu’elle arrive même si la page s’endort.
- Raccourcis Android (appui long sur l’icône) : « Me calmer maintenant » et « Numéros d’aide et texto ».
- Écran de nuit sans horloge (une lueur de veilleuse à la place). Phrase « Si tu dors beaucoup moins depuis quelques nuits, parles-en à ton équipe soignante » (numéros d’aide et Réglages).
- Écrire plutôt qu’appeler : texto au 988, texto au 535353, clavardage sur suicide.ca, texto PARLER au 686868 ; Ligne d’écoute d’espoir pour le mieux-être (Autochtones) ; lien vers Mesoutils.ca pour un plan de sécurité.
- Confidentialité : un mot de bienvenue à la première ouverture, une page « Confidentialité » (lien sur l’accueil) et un bouton « Tout effacer sur ce téléphone ».
- « Me calmer maintenant » (depuis l’accueil et l’écran de nuit) : respiration guidée par un cercle (4 s pour inspirer, 6 s pour expirer au départ ; la personne peut changer le rythme), « Revenir ici » (ancrage, une consigne à la fois, dont une pour les voix ou les pensées qui font peur), « Comprendre » (le cercle de la panique, comment en sortir, quand appeler le 911), et les boutons d’appel. Marche sans réseau ; rien n’est noté ni enregistré.
- 5 sons fabriqués (sans droit d’auteur) + les sons ajoutés par la personne ; fondu d’entrée lent, fondu de sortie ; minuterie.
- Boucle sans coupure (le son est gardé en mémoire et recollé, voir plus bas) et curseur de volume, dans Réglages et sur l’écran de nuit.
- 3 thèmes sombres (fond en dégradés doux, logo qui se lève à l’ouverture, cartes translucides, police DM Sans) ; l’écran de nuit s’assombrit tout seul et perd ses lueurs ; mode soir/matin quand l’application est ouverte. Lisibilité mesurée sur ce qui s’affiche vraiment : tous les textes ≥ 8:1.
- Boutons d’aide : contact de confiance, numéro d’urgence, page des numéros d’aide (911, 988, 811, Jeunesse J’écoute, et les options pour écrire).
- Filtre sur le nom du contact (mots à caractère sexuel, « inconnu », « quelqu’un »…) et numéros au format `1 (418) 555-0123`, chiffres seulement.
- Bouton « Valider » qui relit ce qui est vraiment enregistré avant de dire que c’est fait. Quand un champ est mal rempli, une fenêtre le dit (« Certains champs ne sont pas remplis correctement ») et nomme le champ.
- Politique de sécurité de la page (CSP), licence « tous droits réservés » au nom de DIYu.
- Logo et icônes définitifs (14 décembre 2026) : « la poche de nuit », voir « Le logo » plus bas.
- Prototype final (14 décembre 2026) : salutation selon l’heure (« Bonjour » le jour, « Bonsoir » dès 18 h) ; le mot de bienvenue dit aussi que Porte-courage ne remplace pas un soin et qu’en cas de danger, c’est le 911 ; petits écrans (320 px) et texte agrandi : les cartes d’aide passent leur bouton sous le texte, les onglets et les thèmes ne débordent plus, « 24 h sur 24 » et les numéros ne se coupent plus en fin de ligne ; barre d’état de l’iPhone transparente sur le fond sombre.
- Accessibilité vérifiée avec axe-core (WCAG 2.2 AA et bonnes pratiques) sur les 7 écrans, la fenêtre d’erreur et les 3 thèmes : aucun problème trouvé.
- Protocole de test d’utilisateur, en Word (« Test utilisateur Porte-courage », hors de ce dépôt) : consentement (14 ans et plus ; parent ou tuteur avant 14 ans), quoi faire si une personne va mal, 8 tâches, questions, grille de notes, synthèse et fiche d’aide.

**Pas encore fait**
1. Essayer sur un vrai téléphone : installation sur l’écran d’accueil, bouton « Appeler » (`tel:`), son écran verrouillé, interrupteur silence de l’iPhone, écran qui reste allumé. Rien de cela n’a pu être vérifié depuis l’ordinateur. À vérifier aussi : le son continue-t-il avec « Écran éteint » (surtout sur iPhone) ? Les raccourcis Android apparaissent-ils par un appui long sur l’icône ? Les liens texto (`sms:`) ouvrent-ils bien les Messages ? Sur iPhone, l’heure et la batterie restent-elles lisibles en haut de l’écran ?
2. Faire valider par des personnes compétentes : politique de confidentialité (Loi 25), éthique clinique, les textes de « Me calmer maintenant », le protocole de test et ses formulaires, et la façon de décrire l’application (rester dans le « bien-être », sans promesse médicale : « aide à traverser un moment difficile », jamais « traite les crises de panique » ni « soigne »).
3. Avant d’enregistrer la marque « Porte-courage » : une recherche complète par un agent de marques.
4. Tester avec de vrais testeurs, par petits groupes, avec le protocole en Word. Ajoute d’abord tes coordonnées dans le formulaire de consentement.

**Par quoi reprendre :** le point 1 (un test sur ton téléphone), puis le point 4 (les premiers testeurs).

Les vérifications automatiques ont été faites pendant la séance de travail ; elles ne sont pas conservées dans ce dépôt.

## Fichiers (tous au même niveau, à la racine du dépôt)

    index.html            7 écrans (accueil, sons, nuit, Me calmer, numéros d’aide, réglages, confidentialité), un seul visible à la fois
    style.css             trois thèmes sombres (variables CSS)
    theme.js              applique le thème choisi avant l’affichage
    dm-sans.woff          la police DM Sans (lettres accentuées comprises), gardée dans l’appli
    OFL-DM-Sans.txt       licence de cette police (SIL Open Font License 1.1)
    filtres.js            filtre des noms (mots refusés) et format des numéros de téléphone
    app.js                navigation, audio avec fondu, minuterie, écran allumé, réglages
    sounds.js             liste des sons (ajoute une ligne par son)
    sw.js                 service worker : garde l’application et ses sons dans le téléphone (hors ligne)
    manifest.webmanifest  nom, couleurs, icônes, raccourcis Android (installation)
    logo.svg              le logo, dessin source (1024 x 1024) ; les icônes ci-dessous en sont tirées
    icon-192.png          icônes à coins arrondis (Android, ordinateur)
    icon-512.png
    icon-maskable-192.png icônes carrées pleines : Android les découpe lui-même (rond, goutte…)
    icon-maskable-512.png
    apple-touch-icon.png  icône de l’écran d’accueil de l’iPhone (180 x 180)
    favicon-32.png        petite icône de l’onglet du navigateur
    bruit-doux.wav        les cinq sons intégrés : bruit doux, bruit blanc (blanc-clair.wav),
    blanc-clair.wav       bruit brun, vagues, pluie douce. Fabriqués par calcul (aucun droit
    bruit-brun.wav        d'auteur) et faits pour boucler sans coupure.
    vagues.wav
    pluie.wav
    gen_sons.py           le programme qui fabrique ces cinq fichiers (outil de développement, pas utilisé par l’appli)
    LICENSE               licence (tous droits réservés)
    README.md             ce fichier

## Lancer en local

Dans le dossier : `php -S localhost:8000` (ou `python3 -m http.server 8000`), puis ouvre http://localhost:8000.
L’installation et le service worker exigent localhost ou HTTPS. Pour tester sur un téléphone, mets les fichiers
sur un hébergement HTTPS gratuit (GitHub Pages, par exemple).

## À savoir

- Un navigateur ne lance un son qu’après un geste : c’est le bouton « Commencer » qui le fait.
- Sur iPhone, `audio.volume` est en lecture seule : le fondu et le volume passent donc par Web Audio (GainNode). L’appli demande aussi `navigator.audioSession.type = 'playback'` pour que l’interrupteur « silence » de l’iPhone ne coupe pas le son (Safari 16.4 et plus ; à vérifier sur un vrai iPhone).
- Le fondu d'entrée est exponentiel, pas linéaire : l'oreille entend le volume de façon logarithmique, et un fondu linéaire a l'air de « partir d'un coup ». Durée réglable dans les réglages (30 s par défaut). Constantes en haut de `app.js` : `FLOOR`, `FADE_QUIT`, `FADE_END`.
- « Me calmer maintenant » (section `#calme` de `index.html`, code sous « Écran Me calmer » dans `app.js`) :
  - **Respirer** : le guide démarre dès l’ouverture, sans bouton à trouver. Le cercle grandit pendant 4 s (« Inspire ») et rapetisse pendant 6 s (« Expire ») ; un compte de secondes s’affiche. Sans retenir son souffle. Si le téléphone demande moins d’animations, le cercle reste immobile et seuls le mot et le compte guident.
  - **Changer le rythme** (depuis le 16 décembre 2026) : un lien sous le cercle ouvre deux compteurs, − et +. Inspirer de 2 à 8 s, expirer de 2 à 10 s ; l’expiration dure toujours au moins autant que l’inspiration (4 s et 4 s, oui ; 5 s et 4 s, non : si l’inspiration dépasse l’expiration, l’expiration monte avec elle). Le conseil sous le cercle dit « Expire au moins aussi longtemps que tu inspires ». Le rythme est gardé tout de suite sur le téléphone (`breathIn`, `breathOut` dans `detente:v1`) et compte dès la seconde suivante. Le réglage est fermé chaque fois qu’on entre dans « Me calmer » : en pleine crise, il n’y a rien à choisir. « Revenir à 4 s et 6 s » remet le rythme de départ ; des valeurs abîmées aussi. Bornes dans `BREATH_IN` et `BREATH_OUT` (`app.js`), à faire valider par un clinicien.
  - **Revenir ici** : six consignes d’ancrage, une à la fois, en gros (pieds sur le sol, 3 choses vues, 3 sons, 3 choses touchées, un objet dans la main, et pour les voix ou les pensées qui font peur : une musique ou une voix aimée, parler à quelqu’un de confiance). Liste dans `STEPS`.
  - **Comprendre** : le cercle de la panique (le corps s’emballe → « il m’arrive quelque chose de grave » → la peur monte → le cœur bat plus vite) et comment en sortir, plus quand appeler le 911 (douleur dans la poitrine qui ne passe pas, cœur très rapide ou irrégulier après la crise, première fois sans être sûr que ce soit de la panique).
  - Un bouton « Écouter » lance le son choisi avec une montée courte (8 s) et ouvre l’écran de nuit. Les boutons d’appel sont aussi sur cet écran. L’écran reste allumé tant que « Me calmer » est ouvert ; rien n’est enregistré.
  - « Retour » remonte le chemin parcouru (accueil → Me calmer → numéros → Retour → Me calmer → Retour → accueil).
  - Sources des textes (décembre 2026) : Québec.ca, « Trouble panique » (crises pas dangereuses sur le plan médical ; rester sur place, s’asseoir, respirer lentement) ; fiches d’autosoins C3 et C4 du CIUSSS de la Mauricie-et-du-Centre-du-Québec (« réaction d’alarme du système nerveux », sensations désagréables mais pas dangereuses) ; Rethink Mental Illness, « How do I manage a panic attack? » (laisser passer, expirer plus longtemps, s’ancrer avec 3 choses, quand appeler les secours) ; Mind, « Managing voices » (musique, livres audio, ancrage, objet à tenir). **À faire valider par des cliniciens avant les tests.**
- Pendant le son (Réglages > La nuit) : « Veilleuse » (par défaut) garde l’écran allumé, très faible (Screen Wake Lock) ; « Écran éteint » laisse le téléphone éteindre l’écran, le son continue. Par défaut « Veilleuse », parce qu’on n’a pas encore vérifié sur iPhone que le son continue écran verrouillé.
- Fin du son : deux réglages de volume en chaîne dans `app.js` (`gain` pour la montée, le volume et « Quitter » ; `endGain` pour la fin). Au lancement, `scheduleEnd()` inscrit dans le moteur audio la descente de fin (30 s) et l’arrêt du son, à l’heure prévue. Ainsi la fin arrive même si la page est mise en veille (écran éteint), alors que les minuteries JavaScript peuvent être suspendues.
- Salutation : « Bonjour. » de 5 h à 18 h, « Bonsoir. » de 18 h à 5 h, selon l’heure du téléphone ; « Rien à faire aujourd’hui / ce soir » et la carte « Pour ce soir / Ce soir » suivent. Fonction `greet` dans `app.js`, appelée avec la mise à jour de la luminosité (toutes les 2 s) : la salutation change même si l’appli reste ouverte.
- iPhone : `apple-mobile-web-app-status-bar-style` vaut `black-translucent`. La barre d’état (heure, batterie) est transparente, en blanc sur le fond sombre ; la page lui laisse sa place avec `env(safe-area-inset-top)`. À vérifier sur un vrai iPhone.
- Écran de nuit sans horloge : surveiller l’heure la nuit augmente l’inquiétude et allonge l’endormissement ressenti (Tang, Schmidt et Harvey, 2007). Une lueur de veilleuse la remplace.
- Raccourcis Android : le manifeste déclare `shortcuts` (`./#calme` et `./#ressources`). Un appui long sur l’icône les montre (Chrome et Samsung Internet sur Android ; pas sur iPhone). L’appli lit l’adresse au démarrage et à chaque changement (`openFromHash` dans `app.js`), ouvre l’écran voulu, puis nettoie l’adresse.
- Écrire plutôt qu’appeler (page des numéros d’aide), vérifié en décembre 2026 : texto au 988 (24 h sur 24, en français, 988.ca) ; texto au 535353 et clavardage sur suicide.ca (24 h sur 24, Québec.ca) ; texto PARLER au 686868 (Jeunesse, J’écoute). Les liens `sms:` ouvrent l’appli Messages ; rien n’est envoyé sans que la personne appuie sur Envoyer.
- Ligne d’écoute d’espoir pour le mieux-être (Services aux Autochtones Canada) : 1 855 242-3310, 24 h sur 24, en français ou en anglais (cri, ojibwé et inuktitut sur demande), clavardage sur hopeforwellness.ca. Pour tous les Autochtones du Canada.
- Mesoutils.ca (CETI-SMDI et AQPS) : plan de sécurité à remplir seul, avec un proche ou un intervenant, 14 ans et plus. Ce n’est pas un service de crise : pour écrire à un intervenant tout de suite, c’est suicide.ca ou le 535353.
- Confidentialité : un mot de bienvenue s’affiche à la première ouverture (« Tout reste sur ce téléphone… ») jusqu’à « J’ai compris » ou la lecture de la page « Confidentialité » (`privacySeen`). La page dit ce qui est gardé et où, que rien n’est envoyé, que GitHub (l’hébergeur) enregistre l’adresse IP des visiteurs, et que les services d’aide ont leurs propres règles. « Tout effacer sur ce téléphone » (deux appuis) efface `localStorage` et la base IndexedDB `detente`, puis recharge.
- Volume : un curseur de 5 à 100 % (70 % au départ), dans Réglages et sur l’écran de nuit, qui agit en direct et reste enregistré. Le curseur suit l’oreille (le gain est le carré du pourcentage : `levelOf` dans `app.js`) ; si on le bouge pendant la montée du son, la montée continue vers le nouveau niveau, sans saut. Il s’ajoute aux boutons de volume du téléphone, qu’il ne remplace pas.
- Boucle sans coupure : une balise `<audio loop>` laisse un petit silence ou un « clic » à chaque tour, surtout sur téléphone. L’appli décode donc le son en mémoire (`decodeAudioData`) et le rejoue avec un `AudioBufferSourceNode` en mode `loop`, qui recolle la fin au début sans blanc. Le décodeur abîme un peu les bords du son : le raccord est donc lissé par un fondu enchaîné, de 20 ms pour les sons intégrés (déjà périodiques) et de 3 s au plus pour un son ajouté par la personne (le son est alors raccourci d’autant). Un son de plus de 120 s (ou de durée inconnue) n’est pas gardé en mémoire : il joue avec `<audio loop>`, et son raccord n’est pas lissé. Si le décodage échoue, l’appli retombe aussi sur `<audio loop>`.
- « Bruit doux » a été refait en décembre 2026 : plus rond (peu d’aigus), environ 5 dB plus bas à l’oreille que l’ancienne version, 16 s au lieu de 8 s. Les sons intégrés sont de petits fichiers en bruit calculé sur une période exacte (leur fin se raccorde à leur début). Le programme qui les fabrique est `gen_sons.py` (Python avec numpy) : `python3 -I gen_sons.py un-dossier` réécrit les cinq `.wav`, identiques à ceux du dépôt (graine fixe). Il ne sert pas à l’application : il n’est pas dans la liste du service worker.
- Sons ajoutés par la personne : écran « Changer le son » > « Ajouter un de mes sons ». Les fichiers sont gardés dans l'appareil (IndexedDB), 40 Mo au maximum chacun, jamais envoyés ailleurs. Effacer les données du site les efface aussi.
- Trois thèmes, tous sombres (Nuit, Forêt, Crépuscule) : un jeu de variables CSS par thème en haut de `style.css` (couleurs pleines, lueurs du fond, verre des cartes, dégradé du bouton, couleurs des lueurs). L'écran de nuit est encore plus sombre dans chaque thème et sans lueurs. Sur l’accueil, le logo (la poche et sa petite lumière, en SVG dans `index.html`) remplace la lune depuis le 15 décembre 2026 : il garde les couleurs du logo dans les trois thèmes, le corps de la poche prend la couleur du fond, il se lève une fois à l’ouverture et sa lueur respire très lentement ; sans animation si le téléphone le demande (réglage « réduire les animations »).
- Police : DM Sans, fichier `dm-sans.woff` (lettres de l’alphabet latin, accents compris, poids 300 à 700). Elle vient avec l’application, aucun appel à un autre site. Pour ajouter une lettre qui manque, il faut refaire le fichier (voir `pyftsubset` de fonttools). Le signe ✓ n’y est pas : le téléphone le dessine avec sa propre police.
- Boutons d’aide (accueil et écran de nuit), à part du reste et d’une couleur fixe qui ne change pas avec le thème : « Appeler » le contact de confiance, « Appeler le numéro d’urgence », et un lien vers la page des numéros d’aide. Ce sont de simples liens `tel:` : l’appli ne compose jamais rien toute seule ; sur iPhone, le téléphone demande une confirmation avant d’appeler.
- Numéros de téléphone : Canada et États-Unis seulement. Le champ n’accepte que des chiffres et s’écrit tout seul « 1 (418) 555-0123 » ; il faut 10 chiffres (pour le numéro d’urgence, 3 chiffres comme 911 sont aussi permis). Le lien `tel:` est fabriqué à partir de ces chiffres seulement (`+1` et 10 chiffres), il ne peut rien contenir d’autre. Pour accepter d’autres pays, il faut changer `telDigits`, `fmtTel`, `checkTel` et `dialTel` dans `filtres.js`.
- Filtre des noms (`filtres.js`) : le nom du contact est refusé s’il contient un mot à caractère sexuel ou un mot qui désigne une personne inconnue (« inconnu », « quelqu’un », « personne »…), même avec des accents, des majuscules, des chiffres à la place des lettres (s@lope) ou des lettres espacées (p.u.t.e). Le nom ne peut contenir que des lettres (avec accents : ç, ë, é…), des espaces et le trait d’union (Jean-Pierre) : pas de chiffres, pas de point, d’apostrophe ni de parenthèses. Un chiffre ou un symbole tapé disparaît aussitôt et la fenêtre « Le champ « Nom du contact » est incorrect » s’ouvre ; 30 caractères au plus. Quand un champ est refusé, un message rouge apparaît sous lui et une fenêtre (`<dialog id="popup">`) s’ouvre ; « Corriger » ou Échap la ferme et ramène dans le champ. Le même filtre cache un nom de fichier sonore à caractère sexuel (le son s’appelle alors « Mon son »). **Limite :** une liste de mots ne peut pas savoir qui est une personne « inconnue » ni attraper toutes les façons d’écrire un mot ; de rares vrais prénoms peuvent être refusés (par exemple « Dick »). Pour ajouter ou retirer un mot, modifie les listes `SEXUEL` et `INCONNU` en haut de `filtres.js`.
- Numéros d’aide (page à part) : 911, 988 (appel ou texto), 811 option 2 (Info-Social) et Jeunesse, J’écoute. Vérifiés en décembre 2026 sur Canada.ca et Québec.ca ; à revérifier de temps en temps. Ce sont des numéros du Québec.
- Soir et Matin : quand l’application est ouverte, un voile noir l’assombrit à l’heure du soir (jusqu’à 30 % de moins) et elle retrouve sa clarté à l’heure du matin. Elle ne peut pas changer la luminosité du téléphone et ne s’ouvre pas toute seule. L’écran de nuit s’assombrit de lui-même après 30 secondes ; un toucher le réveille un moment.
- Hors ligne : le service worker garde l’application (cache `detente-vNN`) et les 5 sons (cache `detente-sons-v2`, environ 3,5 Mo, téléchargés une fois). Si un son manque (réseau coupé à l’installation), il est gardé la première fois qu’il joue avec le réseau. Les sons ajoutés par la personne sont dans l’appareil (IndexedDB) et jouent toujours sans réseau. **Si tu changes un fichier son, change aussi `SOUNDS_CACHE` dans `sw.js`** (`detente-sons-v2` devient `detente-sons-v3`), sinon les téléphones gardent l’ancien son.

## Sécurité

- La page porte une politique de sécurité (CSP, balise `<meta>` dans `index.html`) : seuls les fichiers du site lui-même peuvent s'exécuter ou se charger (scripts, styles, images, sons, polices), rien d'extérieur (`default-src 'none'`). Conséquence : **pas de script ni de style écrit dans le HTML** (`<script>…</script>`, `style="…"`), et toute ressource externe sera bloquée. Mets le code dans un fichier à part.
- Aucune bibliothèque tierce, aucun appel réseau, aucun cookie. Les textes saisis sont toujours affichés avec `textContent`, jamais `innerHTML`.
- Un nom ou un numéro déjà enregistré qui ne respecte pas les règles (ancienne version, données modifiées à la main) est corrigé ou effacé au chargement.

## Pour la suite

1. Des sons enregistrés (vraie pluie, feu de bois…) en plus des sons fabriqués : mets le fichier à côté des autres et ajoute une ligne dans sounds.js. Vérifie la licence.
2. Le soir « tout seul » : automatisation du téléphone (Raccourcis iPhone, Routines Android) qui ouvre l’appli.
3. Tests avec de vrais testeurs, par petits groupes.

## Le nom

L’application s’appelle **Porte-courage** depuis le 14 décembre 2026 ; « Détente » était un nom provisoire. Vérifié ce jour-là : aucune marque « Porte-courage » dans la base canadienne des marques de commerce, aucune appli de ce nom sur Google Play. À revérifier avant d’enregistrer une marque.

Le nom affiché est dans `index.html` (balise `<title>`, libellé de l’accueil, page Confidentialité) et dans `manifest.webmanifest` (`name` et `short_name`). Les noms internes gardent l’ancien nom, exprès :

- `KEY` dans `app.js` (`detente:v1`) et la base IndexedDB `detente` : les changer effacerait les réglages et les sons ajoutés sur les téléphones de test.
- Les caches de `sw.js` (`detente-vNN` et `detente-sons-v2`) : les changer ferait retélécharger les sons.
- Le dépôt `test-detente` : son nom fait partie de l’adresse du site. Le changer casserait l’appli déjà installée sur les téléphones.

## Le logo

Choisi le 14 décembre 2026 : « la poche de nuit ». Le contour aqua d’une poche cousue et une petite lumière chaude qui en dépasse, sur un fond d’encre. La poche rappelle l’objet compagnon qu’on garde sur soi ; le fond sombre va avec l’appli et n’éblouit pas la nuit.

- Couleurs : encre `#06171B` (fond, jusqu’à `#134550` au centre), aqua `#62CFCB` (contour et coutures), lumière `#FFE7B4` à `#FFFCF2`.
- Le dessin source est `logo.svg`. Les six PNG en sont tirés au navigateur (Chromium), puis réduits à 256 couleurs pour rester légers (moins de 100 Ko chacun).
- La poche et la lumière tiennent dans le cercle central de 80 % : Android peut découper l’icône en rond, en goutte ou en carré arrondi sans rien couper.
- L’iPhone arrondit lui-même `apple-touch-icon.png` : elle est donc carrée et sans transparence.
- Si tu changes le logo, refais les six PNG avec les mêmes noms et change `CACHE` dans `sw.js`. Un téléphone qui a déjà installé l’appli peut garder l’ancienne icône jusqu’à ce qu’on la réinstalle.

## Publier une mise à jour

Le service worker garde l’application en cache. Après chaque modification, change la valeur de `CACHE` dans `sw.js` (`detente-v27` devient `detente-v28`), sinon les téléphones gardent l’ancienne version. Si tu ajoutes un fichier à l’application, ajoute-le aussi à la liste `FILES` de `sw.js`.

## Licence

Tous droits réservés (fichier `LICENSE`). Le titulaire inscrit est « DIYu » (nom de créateur), dans `LICENSE` et dans le pied de page de `index.html`. L’application s’appelle « Porte-courage ». **Exception :** la police DM Sans (`dm-sans.woff`) n’est pas à DIYu ; elle est sous licence SIL Open Font License 1.1 (texte dans `OFL-DM-Sans.txt`, à garder avec le fichier de police).

## Règles du projet

- Aucun traceur, aucune publicité, aucun outil d’analyse tiers.
- Aucune donnée envoyée à un serveur. Si un serveur apparaît un jour, il ne sert qu’à livrer du contenu.
- Aucune promesse médicale dans le texte de l’appli.
