// Détente : tout reste dans l'appareil (localStorage et IndexedDB). Aucun réseau, aucun traceur.
const KEY = 'detente:v1';
const THEMES = [{ id: 'nuit', name: 'Nuit' }, { id: 'foret', name: 'Forêt' }, { id: 'crepuscule', name: 'Crépuscule' }];
const DEFAULTS = { sound: SOUNDS[0].id, theme: 'nuit', evening: '22:00', morning: '07:00', timerMin: 45, fadeIn: 30, contact: '', contactTel: '', emergency: '' };
const LIMITS = { timerMin: [5, 180], fadeIn: [5, 120] };
const $ = (s) => document.querySelector(s);

// Le son final, le point de départ du fondu et la durée des descentes.
const LEVEL = 0.8;
const FLOOR = 0.004;  // le fondu est exponentiel (de FLOOR à LEVEL) : l'oreille perçoit alors un volume qui monte régulièrement
const FADE_QUIT = 5;  // secondes de descente quand la personne touche « Quitter »
const FADE_END = 30;  // secondes de descente à la fin de la durée choisie

function load() {
  let s;
  try { s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { s = { ...DEFAULTS }; }
  if (!THEMES.some((t) => t.id === s.theme)) s.theme = DEFAULTS.theme;
  // Un son qui n'existe plus (ancien nom) revient au son par défaut ; les sons de la personne sont vérifiés plus tard.
  if (!String(s.sound).startsWith('perso-') && !SOUNDS.some((x) => x.id === s.sound)) s.sound = DEFAULTS.sound;
  // Nom et numéros déjà gardés : on les remet au format actuel ; ce qui n'est pas valable est effacé (filtres.js).
  s.contact = Filtres.safeName(s.contact);
  const tel = Filtres.checkTel(s.contactTel, false), urg = Filtres.checkTel(s.emergency, true);
  s.contactTel = tel.ok ? tel.value : '';
  s.emergency = urg.ok ? urg.value : '';
  return s;
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }
let state = load();

// --- Apparence : trois thèmes, tous sombres
function syncBar() {
  const night = !$('#nuit').hidden;
  const color = getComputedStyle(document.documentElement).getPropertyValue(night ? '--night' : '--bg').trim();
  $('meta[name="theme-color"]').setAttribute('content', color);
}
function applyTheme() { document.documentElement.dataset.theme = state.theme; syncBar(); }
function renderThemes() {
  const box = $('#themes');
  box.replaceChildren();
  THEMES.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'theme';
    b.dataset.theme = t.id; // le bouton s'affiche avec les couleurs de son propre thème
    b.textContent = t.name;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(t.id === state.theme));
    b.onclick = () => { state.theme = t.id; save(); applyTheme(); renderThemes(); };
    box.append(b);
  });
}

// --- Navigation : un seul écran visible à la fois
let cur = 'accueil', prev = 'accueil'; // pour que « Retour » ramène à l'écran d'où la personne vient (accueil ou écran de nuit)
function show(id) {
  if (id !== cur) { prev = cur; cur = id; }
  document.querySelectorAll('main > section').forEach((s) => (s.hidden = s.id !== id));
  if (id !== 'reglages') { clearConfirmation(); syncFields(); } // ce qui n'a pas été gardé ne reste pas affiché
  syncBar();
  updateVeil();
}

// --- Sons ajoutés par la personne : gardés dans l'appareil (IndexedDB), jamais envoyés ailleurs.
const MAX_MB = 40;
let custom = []; // [{ id, name, desc, blob, added }]
let customLoaded = false;
const allSounds = () => [...SOUNDS, ...custom];
const currentSound = () => allSounds().find((s) => s.id === state.sound) || SOUNDS[0];

function openDb() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('detente', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('sons', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
async function dbDo(mode, fn) {
  const d = await openDb();
  return new Promise((ok, ko) => {
    const tx = d.transaction('sons', mode);
    const req = fn(tx.objectStore('sons'));
    tx.oncomplete = () => { d.close(); ok(req.result); };
    tx.onerror = tx.onabort = () => { d.close(); ko(tx.error); };
  });
}
async function loadCustom() {
  try {
    custom = (await dbDo('readonly', (st) => st.getAll())).sort((a, b) => a.added - b.added);
    customLoaded = true;
  } catch { custom = []; }
}
// Vérifie que le téléphone sait lire le fichier. Si le navigateur ne répond pas à temps (c'est parfois le cas sur iPhone), on l'accepte.
function readable(blob) {
  return new Promise((ok) => {
    const a = new Audio();
    const u = URL.createObjectURL(blob);
    const end = (v) => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; URL.revokeObjectURL(u); ok(v); };
    const t = setTimeout(() => end(true), 4000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => end(true);
    a.onerror = () => end(false);
    a.src = u;
  });
}
const say = (msg) => { $('#add-msg').textContent = msg; };
// Un nom de fichier à caractère sexuel n'est jamais affiché : le son s'appelle alors « Mon son ».
const soundName = (s) => (Filtres.blockedBy(s.name) === 'sexuel' ? 'Mon son' : s.name);

async function addFiles(files) {
  if (!('indexedDB' in window)) { say('Ce navigateur ne peut pas garder des sons ici (navigation privée ?).'); return; }
  const added = [], refused = [];
  let renamed = false;
  for (const f of files) {
    if (f.size > MAX_MB * 1048576) { refused.push(`${f.name} : trop lourd (${MAX_MB} Mo au maximum)`); continue; }
    if (!(await readable(f))) { refused.push(`${f.name} : ce format n'est pas lu par ton téléphone`); continue; }
    let name = f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Mon son';
    if (Filtres.blockedBy(name) === 'sexuel') { name = 'Mon son'; renamed = true; }
    const s = {
      id: 'perso-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      desc: 'Ajouté par toi',
      blob: f,
      added: Date.now(),
    };
    try { await dbDo('readwrite', (st) => st.put(s)); custom.push(s); added.push(s); }
    catch { refused.push(`${f.name} : impossible de le garder (espace plein ou stockage bloqué)`); }
  }
  const parts = [];
  if (added.length === 1) parts.push(`« ${added[0].name} » est ajouté.`);
  else if (added.length > 1) parts.push(`${added.length} sons ajoutés.`);
  if (renamed) parts.push('Le nom du fichier n’a pas été gardé : le son s’appelle « Mon son ».');
  if (refused.length) parts.push('Non ajouté : ' + refused.join(' ; ') + '.');
  say(parts.join(' '));
  renderSounds();
}
async function removeCustom(id) {
  try { await dbDo('readwrite', (st) => st.delete(id)); } catch { say('Impossible de retirer ce son pour le moment.'); return; }
  custom = custom.filter((s) => s.id !== id);
  if (state.sound === id) { state.sound = DEFAULTS.sound; save(); }
  say('Son retiré.');
  render();
}

// --- Audio. On passe par Web Audio (GainNode) car sur iPhone audio.volume est en lecture seule : le fondu ne marcherait pas autrement.
const audio = new Audio();
audio.loop = true;
let ctx, gain, stopTimer, pauseTimer, wakeLock, blobUrl, running = false;

function setupAudio() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  gain = ctx.createGain();
  gain.gain.value = 0;
  ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
}
// Fondu exponentiel : à volume égal de départ et d'arrivée, il sonne bien plus doux qu'un fondu linéaire,
// qui semble « arriver d'un coup » parce que l'oreille entend le volume de façon logarithmique.
function fade(target, seconds) {
  const t = ctx.currentTime;
  const from = Math.max(gain.gain.value, FLOOR);
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(from, t);
  gain.gain.exponentialRampToValueAtTime(Math.max(target, FLOOR), t + seconds);
  if (target <= 0) gain.gain.setValueAtTime(0, t + seconds);
}
async function lockScreen() {
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch {}
}
function unlockScreen() { try { wakeLock?.release(); } catch {} wakeLock = null; }

function endSound(seconds) {
  clearTimeout(stopTimer);
  clearTimeout(pauseTimer);
  if (gain) fade(0, seconds);
  // On garde la minuterie pour pouvoir l'annuler si la personne relance avant la fin du fondu.
  pauseTimer = setTimeout(() => audio.pause(), seconds * 1000 + 300);
}
function sourceOf(s) {
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  if (s.blob) { blobUrl = URL.createObjectURL(s.blob); return blobUrl; }
  return s.file;
}

// Le premier appui sur le bouton est le geste exigé par le navigateur pour lancer un son.
async function start() {
  clearTimeout(pauseTimer); // annule l'arrêt différé d'une session précédente
  $('#home-msg').textContent = '';
  setupAudio();
  await ctx.resume();
  audio.src = sourceOf(currentSound());
  try { await audio.play(); }
  catch (e) {
    console.warn('Son introuvable ou bloqué :', e);
    $('#home-msg').textContent = 'Ce son ne peut pas être lu pour le moment. Essaie un autre son.';
    return;
  }
  fade(LEVEL, state.fadeIn);
  running = true;
  clearTimeout(stopTimer);
  // À la fin de la durée : le son s'éteint en fondu, l'écran peut s'éteindre, on reste sur l'écran sombre.
  stopTimer = setTimeout(() => { endSound(FADE_END); unlockScreen(); running = false; }, state.timerMin * 60000);
  await lockScreen();
  nightSince = performance.now() / 1000;
  $('#night-note').textContent = `Le son s’arrêtera doucement dans ${state.timerMin} minutes.`;
  show('nuit');
  tick();
}
function stop() { endSound(FADE_QUIT); unlockScreen(); running = false; show('accueil'); }

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && running && !wakeLock) lockScreen();
});

// --- Horloge de l'écran de nuit
function tick() { $('#clock').textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
setInterval(tick, 20000);

// --- Assombrir l'écran : ce que l'application peut vraiment faire.
// Une page web ne peut pas régler la luminosité du téléphone. Elle peut poser un voile noir sur sa propre page :
//  1. Mode soir : à l'heure du soir, l'application s'assombrit ; à l'heure du matin, elle retrouve sa clarté (elle doit être ouverte).
//  2. Écran de nuit : l'écran s'assombrit doucement ; toucher l'écran le réveille un moment.
const EVENING_MIN = 0.7;  // luminosité de l'application la nuit (1 = normale). Pas moins : le texte discret doit rester lisible.
const EVENING_RAMP = 30;  // minutes pour passer de la lumière normale à celle du soir, et inversement
const NIGHT_HOLD = 30;    // secondes avant que l'écran de nuit commence à s'assombrir
const NIGHT_RAMP = 150;   // secondes pour atteindre son niveau le plus bas
const NIGHT_MIN = 0.12;
const NIGHT_WAKE = 0.5;   // luminosité juste après un toucher
const mix = (a, b, x) => a + (b - a) * Math.min(1, Math.max(0, x));
const minutesOf = (hhmm) => { const [h, m] = String(hhmm).split(':').map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null; };

// Luminosité de l'application selon l'heure (nowMin = minutes depuis minuit), entre l'heure du soir (eve) et celle du matin (mor).
function eveningFactor(nowMin, eve, mor) {
  if (eve == null || mor == null) return 1;
  const len = (mor - eve + 1440) % 1440;            // durée de la nuit, en minutes
  if (len === 0) return 1;
  const dist = (nowMin - eve + 1440) % 1440;        // minutes écoulées depuis l'heure du soir
  if (dist < len) return mix(1, EVENING_MIN, dist / EVENING_RAMP);
  return mix(mix(1, EVENING_MIN, len / EVENING_RAMP), 1, (dist - len) / EVENING_RAMP);
}
// Luminosité de l'écran de nuit, secondes après son ouverture (ou après le dernier toucher).
function nightFactor(sec) { return sec < NIGHT_HOLD ? 1 : mix(1, NIGHT_MIN, (sec - NIGHT_HOLD) / NIGHT_RAMP); }

let nightSince = 0;
function updateVeil(now = new Date()) {
  let b = eveningFactor(now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60, minutesOf(state.evening), minutesOf(state.morning));
  if (!$('#nuit').hidden) b *= nightFactor(performance.now() / 1000 - nightSince);
  document.documentElement.style.setProperty('--veil', (1 - b).toFixed(3));
}
setInterval(updateVeil, 2000);
$('#nuit').addEventListener('pointerdown', () => {
  nightSince = performance.now() / 1000 - NIGHT_HOLD - ((1 - NIGHT_WAKE) / (1 - NIGHT_MIN)) * NIGHT_RAMP;
  updateVeil();
});

// --- Affichage
function renderSounds() {
  const ul = $('#sound-list');
  ul.replaceChildren();
  allSounds().forEach((s) => {
    const li = document.createElement('li');
    li.className = 'sound';
    const b = document.createElement('button');
    b.className = 'row' + (s.id === state.sound ? ' chosen' : '');
    const info = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = soundName(s); // textContent : le nom d'un fichier ajouté n'est jamais lu comme du code
    const desc = document.createElement('small');
    desc.textContent = s.desc;
    info.append(name, desc);
    const tag = document.createElement('em');
    tag.textContent = s.id === state.sound ? 'Choisi' : '';
    b.append(info, tag);
    b.onclick = () => { state.sound = s.id; save(); render(); show('accueil'); };
    li.append(b);
    if (s.blob) {
      const r = document.createElement('button');
      r.type = 'button';
      r.className = 'link';
      r.textContent = 'Retirer';
      r.onclick = () => {
        if (r.dataset.ask !== '1') { // un deuxième appui confirme, pour éviter un retrait par erreur
          r.dataset.ask = '1';
          r.textContent = 'Toucher encore pour retirer';
          setTimeout(() => { r.dataset.ask = ''; r.textContent = 'Retirer'; }, 4000);
          return;
        }
        removeCustom(s.id);
      };
      li.append(r);
    }
    ul.append(li);
  });
}
// --- Bouton « Appeler » : un lien tel: vers le contact de confiance. C'est la personne qui appuie ; l'appli ne compose rien toute seule.
// Le lien est construit seulement à partir de chiffres (« +1 » et 10 chiffres, ou 3 chiffres pour l'urgence) : il ne peut jamais contenir autre chose qu'un numéro.
function renderHelp() {
  const tel = Filtres.dialTel(state.contactTel, false);
  const name = Filtres.safeName(state.contact);
  document.querySelectorAll('.help-contact').forEach((a) => {
    if (tel) {
      a.href = 'tel:' + tel;
      delete a.dataset.go;
      a.textContent = name ? `Appeler ${name}` : 'Appeler mon contact de confiance';
    } else { // pas encore de numéro : le bouton mène aux réglages
      a.href = '#reglages';
      a.dataset.go = 'reglages';
      a.textContent = 'Ajouter un contact de confiance';
    }
  });
  const urg = Filtres.dialTel(state.emergency, true);
  document.querySelectorAll('.help-urgence').forEach((a) => {
    if (urg) {
      a.href = 'tel:' + urg;
      delete a.dataset.go;
      a.textContent = 'Appeler le numéro d’urgence';
    } else { // pas encore de numéro : le lien mène aux réglages
      a.href = '#reglages';
      a.dataset.go = 'reglages';
      a.textContent = 'Ajouter un numéro d’urgence';
    }
  });
}
function render() {
  $('#current-sound').textContent = soundName(currentSound());
  $('#evening-label').textContent = state.evening;
  renderSounds();
  renderHelp();
  updateVeil();
}

// --- Réglages : chaque champ est enregistré dès qu'il change
const fields = { evening: 'evening', morning: 'morning', timer: 'timerMin', fade: 'fadeIn', contact: 'contact', 'contact-tel': 'contactTel', emergency: 'emergency' };
// Les champs « contact », « contact-tel » et « emergency » ont un message d'erreur à eux (<span id="…-msg">).
const checked = { contact: (v) => Filtres.checkName(v), contactTel: (v) => Filtres.checkTel(v, false), emergency: (v) => Filtres.checkTel(v, true) };
function fieldMsg(id, text) { const m = $('#' + id + '-msg'); if (m) m.textContent = text || ''; }
// Fenêtre d'avertissement : s'ouvre quand un champ est mal rempli et dit lequel, et pourquoi.
// Le bouton « Corriger » (ou la touche Échap) la ferme et ramène dans le premier champ à corriger.
const LABELS = { contact: 'Nom du contact', 'contact-tel': 'Numéro du contact', emergency: 'Numéro d’urgence' };
let firstBad = null;
function warn(ids) {
  const dlg = $('#popup'), ul = $('#popup-list');
  ul.replaceChildren();
  const one = ids.length === 1; // un seul champ : le titre le nomme ; plusieurs : la liste les nomme
  $('#popup-title').textContent = one ? `Le champ « ${LABELS[ids[0]] || ids[0]} » est incorrect.` : 'Certains champs ne sont pas remplis correctement.';
  ids.forEach((id) => {
    const li = document.createElement('li'), why = document.createElement('span');
    why.textContent = $('#' + id + '-msg').textContent;
    if (!one) { const name = document.createElement('strong'); name.textContent = LABELS[id] || id; li.append(name); }
    li.append(why);
    ul.append(li);
  });
  firstBad = ids[0];
  if (dlg.open) return; // déjà ouverte : la liste est simplement mise à jour
  if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
}
// Le focus revient dans le premier champ à corriger. Un « blur » puis un « focus » : sans cela, Chrome laisse parfois le champ muet
// après la fermeture de la fenêtre (le champ semble actif mais la frappe suivante est perdue).
function refocus() { const el = $('#' + firstBad); el?.blur(); el?.focus(); }
function closeWarn() {
  const dlg = $('#popup');
  if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  refocus();
}
$('#popup-ok').addEventListener('click', closeWarn);
$('#popup').addEventListener('close', refocus); // touche Échap

// Enregistre un champ. Retourne '' si tout va bien, sinon le message d'erreur : la valeur refusée n'entre jamais dans les réglages
// (l'ancienne valeur reste), mais le texte écrit reste affiché pour que la personne puisse le corriger.
function commitField(id, key) {
  const el = $('#' + id);
  if (checked[key]) {
    const r = checked[key](el.value);
    fieldMsg(id, r.ok ? '' : r.message);
    if (!r.ok) return r.message;
    state[key] = r.value;
    el.value = r.value;
    return '';
  }
  const lim = LIMITS[key];
  state[key] = lim ? Math.min(lim[1], Math.max(lim[0], Number(el.value) || DEFAULTS[key])) : el.value;
  if (lim) el.value = state[key];
  return '';
}
// Remet chaque champ à ce qui est vraiment enregistré et efface les messages d'erreur.
function syncFields() {
  for (const [id, key] of Object.entries(fields)) { const el = $('#' + id); el.value = state[key]; el.dataset.prev = el.value; fieldMsg(id, ''); }
}
function clearConfirmation() { $('#validate-msg').textContent = ''; $('#validate-msg').className = 'status'; $('#validate-sum').textContent = ''; }
syncFields();
for (const [id, key] of Object.entries(fields)) {
  $('#' + id).addEventListener('change', () => { const p = commitField(id, key); save(); render(); clearConfirmation(); if (p) warn([id]); });
}
// Nom : seulement des lettres (avec accents), des espaces et le trait d'union. Un chiffre ou un symbole tapé disparaît aussitôt, et la fenêtre d’avertissement s’ouvre.
$('#contact').addEventListener('input', (e) => {
  const el = e.target, raw = el.value, cleaned = Filtres.cleanName(raw);
  const forbidden = Filtres.hasForbidden(raw);
  fieldMsg('contact', forbidden ? Filtres.MSG_CHARS : '');
  if (cleaned === raw) return;
  const pos = el.selectionStart ?? raw.length;
  const caret = Filtres.cleanName(raw.slice(0, pos)).length; // le curseur reste là où la personne écrivait
  el.value = cleaned;
  el.setSelectionRange?.(caret, caret);
  clearConfirmation();
  if (forbidden) warn(['contact']); // un chiffre ou un symbole : la fenêtre explique que le champ est incorrect
});
// Numéros : le champ se met en forme pendant la saisie, « 1 (418) 555-0123 », et n'accepte que des chiffres.
for (const id of ['contact-tel', 'emergency']) {
  const el = $('#' + id), short = id === 'emergency';
  el.dataset.prev = el.value;
  el.addEventListener('input', () => {
    const d = Filtres.telDigits(el.value);
    if (d.length > 10) { // un 11e chiffre, ou un numéro collé trop long : on garde ce qui était là
      el.value = el.dataset.prev;
      fieldMsg(id, Filtres.MSG_LONG);
      return;
    }
    el.value = Filtres.fmtTel(d, short);
    el.dataset.prev = el.value;
    fieldMsg(id, '');
    clearConfirmation();
  });
}
// Bouton « Valider » : reprend toutes les valeurs, les enregistre, puis RELIT ce qui est vraiment gardé avant d'affirmer que c'est fait.
$('#validate').addEventListener('click', () => {
  document.activeElement?.blur?.();
  const problems = [];
  for (const [id, key] of Object.entries(fields)) { const p = commitField(id, key); if (p) problems.push(id); }
  save();
  let kept = false;
  try { kept = JSON.stringify(JSON.parse(localStorage.getItem(KEY))) === JSON.stringify(state); } catch {}
  render();
  const msg = $('#validate-msg');
  // ✓ seulement si tout est bien gardé ET qu'aucun champ n'a été refusé
  msg.className = 'status ' + (kept && !problems.length ? 'ok' : 'bad');
  msg.textContent = !kept ? 'Les réglages n’ont pas pu être enregistrés (espace du téléphone plein ou bloqué).'
    : problems.length ? 'Presque : un champ est à corriger (écrit en rouge). Le reste est enregistré.'
    : '✓ Réglages enregistrés.';
  const theme = THEMES.find((t) => t.id === state.theme)?.name;
  $('#validate-sum').textContent = kept
    ? `Thème ${theme} · soir ${state.evening} · matin ${state.morning} · son ${state.timerMin} min · montée ${state.fadeIn} s` + (state.contact ? ` · contact ${state.contact}` : '')
    : '';
  if (problems.length) warn(problems);
});

$('#add-sound').addEventListener('click', () => $('#sound-file').click());
$('#sound-file').addEventListener('change', async (e) => {
  const files = [...e.target.files];
  e.target.value = ''; // permet de choisir de nouveau le même fichier
  if (files.length) await addFiles(files);
});

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go],[data-action]');
  if (!t) return;
  if (t.dataset.go) { e.preventDefault(); show(t.dataset.go === 'back' ? prev : t.dataset.go); }
  if (t.dataset.action === 'start') start();
  if (t.dataset.action === 'stop') stop();
});

document.querySelectorAll('.year').forEach((e) => { e.textContent = new Date().getFullYear(); }); // année du droit d'auteur : toujours l'année en cours
applyTheme();
renderThemes();
render();
loadCustom().then(() => {
  // Un son de la personne qui n'existe plus (données effacées) : retour au son par défaut. Seulement si la lecture a réussi.
  if (customLoaded && String(state.sound).startsWith('perso-') && !custom.some((s) => s.id === state.sound)) { state.sound = DEFAULTS.sound; save(); }
  render();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
