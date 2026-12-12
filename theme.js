// Applique le thème choisi avant l'affichage, pour éviter un éclair de la mauvaise couleur.
// Dans un fichier à part parce que la politique de sécurité de la page (CSP) interdit les scripts écrits dans le HTML.
try {
  const t = JSON.parse(localStorage.getItem('detente:v1') || '{}').theme;
  if (t === 'foret' || t === 'crepuscule') document.documentElement.dataset.theme = t;
} catch (e) {}
