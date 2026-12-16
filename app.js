// Porte-courage : tout reste dans l'appareil (localStorage et IndexedDB). Aucun réseau, aucun traceur.
// La clé et la base gardent l'ancien nom (« detente ») : ainsi, les réglages et les sons déjà enregistrés restent après le changement de nom.
const KEY = 'detente:v1';
const THEMES = [{ id: 'nuit', name: 'Nuit' }, { id: 'foret', name: 'Forêt' }, { id: 'crepuscule', name: 'Crépuscule' }];
// screen : pendant le son, « veilleuse » (l'écran reste allumé, très faible) ou « eteint » (le téléphone éteint l'écran, le son continue).
// privacySeen : la personne a fermé le mot de bienvenue sur la confidentialité (il s'affiche à la première ouverture).
const SCREENS = ['veilleuse', 'eteint'];
const DEFAULTS = { sound: SOUNDS[0].id, theme: 'nuit', evening: '22:00', morning: '07:00', timerMin: 45, fadeIn: 30, volume: 70, screen: 'veilleuse', privacySeen: false, contact: '', contactTel: '', emergency: '', breathIn: 4, breathOut: 6 };
// Rythme de la respiration (« Me calmer maintenant ») : secondes pour inspirer et pour expirer ; l'expiration reste toujours plus longue.
const BREATH_IN = [2, 8], BREATH_OUT = [3, 10];
const LIMITS = { timerMin: [5, 180], fadeIn: [5, 120], volume: [5, 100] };
const $ = (s) => document.querySelector(s);

// Le volume réglé par la personne (curseur de 5 à 100 %), le point de départ du fondu et la durée des descentes.
const FLOOR = 0.004;  // le fondu est exponentiel (de FLOOR au volume choisi) : l'oreille perçoit alors un volume qui monte régulièrement
// Le curseur suit l'oreille, qui entend le volume de façon logarithmique : à 50 %, le son paraît à peu près moitié moins fort qu'à 100 %.
const levelOf = (percent) => Math.max(FLOOR, (percent / 100) ** 2);
// Un volume venu du disque ou du curseur : entier entre 5 et 100 ; ce qui n'est pas un nombre redonne le volume par défaut.
function cleanVolume(x) {
  const n = typeof x === 'number' ? x : parseFloat(x);
  return Number.isFinite(n) ? Math.min(LIMITS.volume[1], Math.max(LIMITS.volume[0], Math.round(n))) : DEFAULTS.volume;
}
const FADE_QUIT = 5;  // secondes de descente quand la personne touche « Quitter »
const FADE_END = 30;  // secondes de descente à la fin de la durée choisie

function load() {
  let s;
  try { s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { s = { ...DEFAULTS }; }
  if (!THEMES.some((t) => t.id === s.theme)) s.theme = DEFAULTS.theme;
  // Un son qui n'existe plus (ancien nom) revient au son par défaut ; les sons de la personne sont vérifiés plus tard.
  if (!String(s.sound).startsWith('perso-') && !SOUNDS.some((x) => x.id === s.sound)) s.sound = DEFAULTS.sound;
  s.volume = cleanVolume(s.volume);
  if (!SCREENS.includes(s.screen)) s.screen = DEFAULTS.screen;
  s.privacySeen = s.privacySeen === true;
  // Un rythme hors des bornes, ou une expiration pas plus longue que l'inspiration : on revient à 4 s et 6 s.
  const bi = s.breathIn, bo = s.breathOut;
  if (!(Number.isInteger(bi) && Number.isInteger(bo) && bi >= BREATH_IN[0] && bi <= BREATH_IN[1] && bo >= BREATH_OUT[0] && bo <= BREATH_OUT[1] && bo > bi)) {
    s.breathIn = DEFAULTS.breathIn; s.breathOut = DEFAULTS.breathOut;
  }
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
// « Retour » remonte le chemin parcouru (accueil → Me calmer → numéros → Retour → Me calmer → Retour → accueil).
// L'accueil et l'écran de nuit sont deux points de départ : y arriver efface le chemin.
let cur = 'accueil';
const trail = [];
function show(id) {
  const from = cur;
  cur = id;
  if (id === 'accueil' || id === 'nuit') trail.length = 0;
  document.querySelectorAll('main > section').forEach((s) => (s.hidden = s.id !== id));
  if (id !== from) window.scrollTo(0, 0); // un nouvel écran s'ouvre en haut : le 911 reste visible sur la page des numéros, même sur un petit téléphone
  if (id !== 'reglages') { clearConfirmation(); syncFields(); } // ce qui n'a pas été gardé ne reste pas affiché
  if (id === 'calme' && from !== 'calme') enterCalm();
  if (from === 'calme' && id !== 'calme') leaveCalm();
  if (id === 'confidentialite' && !state.privacySeen) { state.privacySeen = true; save(); render(); } // la page lue vaut le mot de bienvenue
  syncBar();
  updateVeil();
}
function go(id) { if (id !== cur) trail.push(cur); show(id); }
function back() { show(trail.pop() || (running ? 'nuit' : 'accueil')); }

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
// Vérifie que le téléphone sait lire le fichier et mesure sa durée. Si le navigateur ne répond pas à temps (c'est parfois le cas sur iPhone),
// on accepte le fichier sans connaître sa durée (seconds = NaN).
function probe(blob) {
  return new Promise((ok) => {
    const a = new Audio();
    const u = URL.createObjectURL(blob);
    const end = (v) => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; URL.revokeObjectURL(u); ok(v); };
    const t = setTimeout(() => end({ ok: true, seconds: NaN }), 4000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => end({ ok: true, seconds: a.duration });
    a.onerror = () => end({ ok: false, seconds: NaN });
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
    const info = await probe(f);
    if (!info.ok) { refused.push(`${f.name} : ce format n'est pas lu par ton téléphone`); continue; }
    let name = f.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Mon son';
    if (Filtres.blockedBy(name) === 'sexuel') { name = 'Mon son'; renamed = true; }
    const s = {
      id: 'perso-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      desc: 'Ajouté par toi',
      blob: f,
      seconds: Number.isFinite(info.seconds) ? info.seconds : null, // gardée pour choisir, au lancement, la lecture sans coupure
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

// --- Audio. On passe par Web Audio (GainNode) car sur iPhone audio.volume est en lecture seule : ni le fondu ni le volume ne marcheraient autrement.
// La boucle : un son court est décodé en mémoire puis rejoué par un AudioBufferSourceNode en mode « loop », qui recolle la fin au début
// sans le moindre blanc. Une balise <audio loop> laisse, elle, un petit silence ou un « clic » à chaque tour, surtout sur téléphone.
// Les sons longs (plus de MAX_LOOP_SEC) restent lus par <audio loop> : le tour est rare, et les garder en mémoire pèserait trop lourd.
const audio = new Audio();
audio.loop = true;
let ctx, gain, endGain, src, loopMemo, stopTimer, pauseTimer, wakeLock, blobUrl, running = false, starting = false, fadeEnd = 0;
const MAX_LOOP_SEC = 120; // un son de 120 s occupe environ 45 Mo une fois décodé
const XFADE_OWN = 3;      // secondes de fondu enchaîné qui recollent la fin d'un son ajouté à son début (au plus le quart du son)
const XFADE_BUILTIN = 0.02; // les sons intégrés sont déjà périodiques : seulement de quoi effacer un éventuel défaut au raccord

function setupAudio() {
  if (ctx) return;
  // iPhone : par défaut l'interrupteur « silence » coupe le son de Web Audio ; « playback » le laisse jouer comme un lecteur de musique.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  // Deux réglages de volume en chaîne : « gain » pour la montée, le volume choisi et « Quitter » ;
  // « endGain » pour la descente de fin, réglée d'avance au lancement (voir scheduleEnd).
  gain = ctx.createGain();
  gain.gain.value = 0;
  endGain = ctx.createGain();
  gain.connect(endGain).connect(ctx.destination);
  ctx.createMediaElementSource(audio).connect(gain);
}
// La fin du son est inscrite dans le moteur audio du téléphone dès le lancement : la descente et l'arrêt arrivent à l'heure
// même si la page est mise en veille quand l'écran s'éteint (les minuteries JavaScript, elles, peuvent alors être suspendues).
function scheduleEnd() {
  const t = ctx.currentTime, endAt = t + state.timerMin * 60, g = endGain.gain;
  g.cancelScheduledValues(t);
  g.setValueAtTime(1, t);
  g.setValueAtTime(1, endAt);
  g.exponentialRampToValueAtTime(FLOOR, endAt + FADE_END);
  g.setValueAtTime(0, endAt + FADE_END);
  try { src?.stop(endAt + FADE_END + 0.5); } catch {}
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
  fadeEnd = t + seconds;
}
// La personne change le volume pendant que le son joue : on glisse vers le nouveau niveau, sans saut.
// Si le fondu d'entrée n'est pas fini, on garde son heure d'arrivée (le volume continue de monter, vers le nouveau but).
function retarget() {
  if (!gain || !running) return;
  const rest = fadeEnd - ctx.currentTime;
  fade(levelOf(state.volume), rest > 1 ? rest : 0.25);
}

// Raccord de la boucle. Sur `x` échantillons, la fin du son s'efface pendant que le début monte (fondu « à puissance égale », sans bosse de volume
// pour du bruit). Le son obtenu est plus court de `x` échantillons, et son dernier échantillon est suivi, sans saut, par le premier.
function loopable(buf, seconds) {
  const n = buf.length, x = Math.min(Math.round(seconds * buf.sampleRate), Math.floor(n / 4)), m = n - x;
  if (x < 8) return buf;
  const out = ctx.createBuffer(buf.numberOfChannels, m, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const a = buf.getChannelData(c), b = out.getChannelData(c);
    b.set(a.subarray(0, m));
    for (let i = 0; i < x; i++) {
      const t = (i / x) * (Math.PI / 2);
      b[i] = a[i] * Math.sin(t) + a[m + i] * Math.cos(t);
    }
  }
  return out;
}
const decode = (data) => new Promise((ok, ko) => { const p = ctx.decodeAudioData(data, ok, ko); if (p && p.catch) p.catch(ko); });
// Retourne le son prêt à boucler, ou null s'il est trop long (alors lu par <audio loop>). Le dernier son préparé reste en mémoire.
async function loopBuffer(s) {
  if (loopMemo?.id === s.id) return loopMemo.buf;
  let data;
  if (s.blob) {
    const sec = s.seconds ?? (await probe(s.blob)).seconds; // les sons ajoutés avant cette version n'ont pas encore leur durée
    if (!(sec <= MAX_LOOP_SEC)) { loopMemo = { id: s.id, buf: null }; return null; } // trop long, ou durée inconnue
    data = await s.blob.arrayBuffer();
  } else {
    const r = await fetch(s.file);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    data = await r.arrayBuffer();
  }
  const raw = await decode(data);
  const buf = raw.duration > MAX_LOOP_SEC ? null : loopable(raw, s.blob ? XFADE_OWN : XFADE_BUILTIN);
  loopMemo = { id: s.id, buf };
  return buf;
}
function halt() { // arrête tout ce qui joue, tout de suite
  try { src?.stop(); src?.disconnect(); } catch {}
  src = null;
  audio.pause();
}
async function play(s) {
  halt();
  try {
    const buf = await loopBuffer(s);
    if (buf) { src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(gain); src.start(); return true; }
  } catch (e) { console.warn('Lecture sans coupure impossible, lecture simple :', e); }
  audio.src = sourceOf(s);
  try { await audio.play(); return true; }
  catch (e) { console.warn('Son introuvable ou bloqué :', e); return false; }
}
// Garder l'écran allumé : pendant le son (écran de nuit) et pendant « Me calmer » (pour que le guide de respiration ne s'éteigne pas).
// Un seul verrou à la fois. Le téléphone le relâche tout seul quand l'appli passe en arrière-plan : on l'oublie alors, pour le redemander au retour.
async function lockScreen() {
  if (wakeLock) return;
  try {
    const l = await navigator.wakeLock.request('screen');
    l.addEventListener('release', () => { if (wakeLock === l) wakeLock = null; });
    if (wakeLock || (!running && cur !== 'calme')) { l.release(); return; } // une autre demande a gagné, ou on n'en a plus besoin
    wakeLock = l;
  } catch {}
}
function unlockScreen() { try { wakeLock?.release(); } catch {} wakeLock = null; }

function endSound(seconds) {
  clearTimeout(stopTimer);
  clearTimeout(pauseTimer);
  if (gain) fade(0, seconds);
  // On garde la minuterie pour pouvoir l'annuler si la personne relance avant la fin du fondu.
  pauseTimer = setTimeout(halt, seconds * 1000 + 300);
}
function sourceOf(s) {
  if (blobUrl) { URL.revokeObjectURL(blobUrl); blobUrl = null; }
  if (s.blob) { blobUrl = URL.createObjectURL(s.blob); return blobUrl; }
  return s.file;
}

// Le premier appui sur le bouton est le geste exigé par le navigateur pour lancer un son.
// fadeSec : la montée du son. Depuis « Me calmer », elle est courte (8 s) : la personne a besoin du son tout de suite.
async function start(fadeSec = state.fadeIn) {
  if (starting) return; // un deuxième appui pendant le chargement ne relance rien
  starting = true;
  clearTimeout(pauseTimer); // annule l'arrêt différé d'une session précédente
  setupAudio();
  await ctx.resume();
  const msg = $(cur === 'calme' ? '#listen-msg' : '#home-msg'); // le message s'affiche sur l'écran où la personne se trouve
  msg.textContent = 'Le son se charge…'; // sur un réseau lent, le chargement peut prendre quelques secondes
  let ok;
  try { ok = await play(currentSound()); } finally { starting = false; }
  msg.textContent = ok ? '' : 'Ce son ne peut pas être lu pour le moment. Essaie un autre son.';
  if (!ok) return;
  fade(levelOf(state.volume), fadeSec);
  scheduleEnd();
  running = true;
  clearTimeout(stopTimer);
  // À la fin de la durée, la descente est déjà en route dans le moteur audio (scheduleEnd) : ici, on remet l'appli au repos.
  // L'écran peut s'éteindre, sauf si la personne est dans « Me calmer ».
  stopTimer = setTimeout(() => {
    running = false;
    if (cur !== 'calme') unlockScreen();
    pauseTimer = setTimeout(halt, FADE_END * 1000 + 500);
  }, state.timerMin * 60000);
  // Veilleuse : l'écran reste allumé (très faible). Écran éteint : le téléphone l'éteint quand il veut, le son continue.
  if (state.screen === 'veilleuse') await lockScreen(); else unlockScreen();
  nightSince = performance.now() / 1000;
  $('#night-mode-note').textContent = state.screen === 'veilleuse'
    ? 'L’écran s’assombrit doucement. Touche-le pour le réveiller.'
    : 'Ton téléphone va éteindre l’écran tout seul. Le son continue.';
  $('#night-note').textContent = `Le son s’arrêtera doucement dans ${state.timerMin} minutes.`;
  show('nuit');
}
function stop() { endSound(FADE_QUIT); unlockScreen(); running = false; show('accueil'); }

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (!wakeLock && ((running && state.screen === 'veilleuse') || cur === 'calme')) lockScreen();
  if (running && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); // un appel téléphonique ou une autre appli peut avoir mis le son en pause
});

// --- Écran « Me calmer » : respirer, revenir ici, comprendre la panique. Rien n'est noté ni enregistré.
// Contenu tiré de Québec.ca (trouble panique), des fiches d'autosoins des CIUSSS, de Rethink et de Mind (voir README) ; à faire valider par des cliniciens.
// Respiration : 4 s pour inspirer et 6 s pour expirer au départ, sans retenir son souffle. La personne peut changer le rythme
// (« Changer le rythme ») ; l'expiration reste toujours plus longue que l'inspiration. Un changement compte dès la seconde suivante.
const breathPhases = () => [{ word: 'Inspire', sec: state.breathIn }, { word: 'Expire', sec: state.breathOut }];
let breathTimer = null, breathPhase = 0, breathSec = 0, calmLock = false;
function breathTick() {
  const ph = breathPhases()[breathPhase];
  if (breathSec === 0) { // début d'une phase : le mot change et le cercle grandit (inspire) ou rapetisse (expire) pendant toute la phase
    $('#phase').textContent = ph.word;
    const orb = $('#orb');
    orb.style.transitionDuration = ph.sec + 's';
    orb.classList.toggle('in', breathPhase === 0);
  }
  breathSec++;
  $('#count').textContent = breathSec;
  if (breathSec >= ph.sec) { breathSec = 0; breathPhase = (breathPhase + 1) % 2; }
  breathTimer = setTimeout(breathTick, 1000);
}
function startBreath() {
  stopBreath();
  breathPhase = 0; breathSec = 0;
  const orb = $('#orb');
  orb.style.transitionDuration = '0s';
  orb.classList.remove('in');
  void orb.offsetWidth; // le cercle repart de sa petite taille
  breathTick();
}
function stopBreath() { clearTimeout(breathTimer); breathTimer = null; }

// « Changer le rythme » : fermé au départ ; − et + changent les secondes, gardées tout de suite sur le téléphone.
function showRythme() {
  $('#in-val').textContent = state.breathIn + '\u00a0s';
  $('#out-val').textContent = state.breathOut + '\u00a0s';
  document.querySelectorAll('.step-btn').forEach((b) => {
    const isIn = b.dataset.breath === 'in', v = (isIn ? state.breathIn : state.breathOut) + Number(b.dataset.d);
    const [lo, hi] = isIn ? BREATH_IN : BREATH_OUT;
    b.disabled = v < lo || v > hi || (!isIn && v <= state.breathIn);
  });
}
function setRythme(which, d) {
  if (which === 'in') {
    state.breathIn = Math.min(BREATH_IN[1], Math.max(BREATH_IN[0], state.breathIn + d));
    if (state.breathOut <= state.breathIn) state.breathOut = state.breathIn + 1; // l'expiration reste plus longue
  } else {
    state.breathOut = Math.min(BREATH_OUT[1], Math.max(BREATH_OUT[0], state.breathIn + 1, state.breathOut + d));
  }
  save();
  showRythme();
}
function closeRythme() { $('#rythme').hidden = true; $('#rythme-toggle').setAttribute('aria-expanded', 'false'); }
$('#rythme-toggle').addEventListener('click', () => {
  const open = $('#rythme').hidden;
  $('#rythme').hidden = !open;
  $('#rythme-toggle').setAttribute('aria-expanded', String(open));
  if (open) showRythme();
});
document.querySelectorAll('.step-btn').forEach((b) => b.addEventListener('click', () => setRythme(b.dataset.breath, Number(b.dataset.d))));
$('#rythme-reset').addEventListener('click', () => { state.breathIn = DEFAULTS.breathIn; state.breathOut = DEFAULTS.breathOut; save(); showRythme(); });

// « Revenir ici » : une consigne à la fois, en gros, sans rien à écrire.
const STEPS = [
  'Pose tes pieds bien à plat sur le sol. Sens le sol sous tes pieds.',
  'Regarde autour de toi. Trouve 3 choses que tu vois.',
  'Écoute. Trouve 3 sons que tu entends.',
  'Touche 3 choses près de toi : ton vêtement, un meuble, ta main.',
  'Si tu peux, prends un petit objet dans ta main : une pierre, un tissu doux. Sens son poids.',
  'Si des voix ou des pensées te font peur : écoute une musique ou une voix que tu aimes, et parle à quelqu’un de confiance.',
];
let stepIdx = 0;
function showStep(i) {
  stepIdx = i;
  $('#step-text').textContent = STEPS[i];
  $('#step-pos').textContent = `${i + 1} sur ${STEPS.length}`;
  $('#step-next').textContent = i < STEPS.length - 1 ? 'Suivant' : 'Recommencer';
}
$('#step-next').addEventListener('click', () => showStep(stepIdx < STEPS.length - 1 ? stepIdx + 1 : 0));

const TABS = ['respirer', 'ici', 'cercle'];
function showTab(name) {
  TABS.forEach((n) => {
    const t = $('#tab-' + n), on = n === name;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $('#p-' + n).hidden = !on;
  });
  if (name === 'respirer') startBreath(); else stopBreath();
  if (name === 'ici') showStep(0);
}
TABS.forEach((n, i) => {
  const t = $('#tab-' + n);
  t.addEventListener('click', () => showTab(n));
  t.addEventListener('keydown', (e) => { // flèches gauche/droite entre les onglets (clavier, lecteur d'écran)
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = TABS[(i + d + TABS.length) % TABS.length];
    showTab(next);
    $('#tab-' + next).focus();
  });
});
// En entrant : la respiration démarre tout de suite (aucun bouton à trouver) et l'écran reste allumé. En sortant : tout s'arrête.
function enterCalm() {
  closeRythme(); // en entrant, rien à choisir : le réglage du rythme reste fermé
  showTab('respirer');
  if (!wakeLock) { calmLock = true; lockScreen(); }
}
function leaveCalm() {
  stopBreath();
  $('#listen-msg').textContent = '';
  if (calmLock && !running) unlockScreen();
  calmLock = false;
}

// L'écran de nuit n'affiche pas l'heure : surveiller l'horloge augmente l'inquiétude et allonge l'endormissement ressenti
// (Tang, Schmidt et Harvey, 2007). Une lueur de veilleuse prend sa place.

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

// Salutation selon l'heure : « Bonjour » le jour, « Bonsoir » le soir et la nuit (de 18 h à 5 h du matin).
// Le texte n'est réécrit que s'il change.
function greet(now = new Date()) {
  const h = now.getHours(), soir = h >= 18 || h < 5;
  const set = (sel, txt) => { const el = $(sel); if (el.textContent !== txt) el.textContent = txt; };
  set('#accueil h1', soir ? 'Bonsoir.' : 'Bonjour.');
  set('#home-when', soir ? 'ce soir' : 'aujourd’hui');
  set('#sound-when', soir ? 'Ce soir' : 'Pour ce soir');
}

let nightSince = 0;
function updateVeil(now = new Date()) {
  greet(now);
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
// Volume : deux curseurs (Réglages et écran de nuit) qui montrent toujours la même valeur.
const VOLUME_IDS = ['volume', 'volume-night'];
function showVolume() {
  VOLUME_IDS.forEach((id) => {
    const el = $('#' + id);
    if (el.value !== String(state.volume)) el.value = state.volume; // pas de réécriture pendant que le doigt déplace le curseur
    el.setAttribute('aria-valuetext', state.volume + ' %');
    el.style.setProperty('--pct', ((state.volume - LIMITS.volume[0]) / (LIMITS.volume[1] - LIMITS.volume[0]) * 100).toFixed(1) + '%');
    $('#' + id + '-out').textContent = state.volume + ' %';
  });
}
function render() {
  $('#current-sound').textContent = soundName(currentSound());
  $('#listen').textContent = `Écouter « ${soundName(currentSound())} »`;
  $('#evening-label').textContent = state.evening;
  $('#welcome').hidden = state.privacySeen;
  document.querySelectorAll('.choice[data-screen]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.screen === state.screen)));
  showVolume();
  renderSounds();
  renderHelp();
  updateVeil();
}

// --- Réglages : chaque champ est enregistré dès qu'il change
const fields = { evening: 'evening', morning: 'morning', timer: 'timerMin', fade: 'fadeIn', volume: 'volume', contact: 'contact', 'contact-tel': 'contactTel', emergency: 'emergency' };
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
// Le bouton « Corriger » ramène le focus tout de suite (sinon Chrome perd la première touche) ; l'événement « close » qui suit,
// un instant plus tard, ne doit pas le ramener une deuxième fois : la personne a peut-être déjà touché un autre champ.
let refocused = false;
function closeWarn() {
  const dlg = $('#popup');
  refocused = true;
  if (typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
  refocus();
}
$('#popup-ok').addEventListener('click', closeWarn);
$('#popup').addEventListener('close', () => { if (refocused) refocused = false; else refocus(); }); // touche Échap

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
  state[key] = key === 'volume' ? cleanVolume(el.value) : lim ? Math.min(lim[1], Math.max(lim[0], Number(el.value) || DEFAULTS[key])) : el.value;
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
// Volume : le son suit le curseur pendant qu'on le déplace ; la valeur est gardée quand on le relâche.
// Le curseur de Réglages passe aussi par `fields` (relâché → commitField, save, render) ; celui de l'écran de nuit a son propre `change`.
VOLUME_IDS.forEach((id) => {
  const el = $('#' + id);
  el.addEventListener('input', () => {
    state.volume = cleanVolume(el.value);
    showVolume();
    retarget();
  });
});
$('#volume-night').addEventListener('change', () => { save(); render(); });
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
  if (t.dataset.go) { e.preventDefault(); if (t.dataset.go === 'back') back(); else go(t.dataset.go); }
  if (t.dataset.action === 'start') start();
  if (t.dataset.action === 'listen') start(8);
  if (t.dataset.action === 'stop') stop();
});

// Réglages > La nuit : veilleuse ou écran éteint, enregistré tout de suite (comme le thème).
document.querySelectorAll('.choice[data-screen]').forEach((b) => b.addEventListener('click', () => { state.screen = b.dataset.screen; save(); render(); }));

// Confidentialité : le mot de bienvenue s'affiche à la première ouverture, jusqu'à « J'ai compris » ou la lecture de la page.
$('#welcome-ok').addEventListener('click', () => { state.privacySeen = true; save(); render(); });
// « Tout effacer » : un deuxième appui confirme. Efface les réglages (localStorage) et les sons ajoutés (IndexedDB), puis recharge.
$('#erase').addEventListener('click', async () => {
  const b = $('#erase');
  if (b.dataset.ask !== '1') {
    b.dataset.ask = '1';
    b.textContent = 'Toucher encore pour tout effacer';
    setTimeout(() => { b.dataset.ask = ''; b.textContent = 'Tout effacer sur ce téléphone'; }, 5000);
    return;
  }
  try { localStorage.removeItem(KEY); } catch {}
  await new Promise((ok) => { try { const r = indexedDB.deleteDatabase('detente'); r.onsuccess = r.onerror = r.onblocked = () => ok(); } catch { ok(); } });
  $('#erase-msg').textContent = 'Tout est effacé.';
  setTimeout(() => location.replace(location.pathname), 600);
});

// Raccourcis de l'icône (appui long sur Android) : « …#calme » ouvre « Me calmer », « …#ressources » les numéros d'aide.
function openFromHash() {
  const target = location.hash.slice(1);
  if (target !== 'calme' && target !== 'ressources') return;
  history.replaceState(null, '', location.pathname + location.search); // l'adresse redevient celle de l'accueil
  go(target);
}
window.addEventListener('hashchange', openFromHash);

document.querySelectorAll('.year').forEach((e) => { e.textContent = new Date().getFullYear(); }); // année du droit d'auteur : toujours l'année en cours
applyTheme();
renderThemes();
render();
openFromHash();
loadCustom().then(() => {
  // Un son de la personne qui n'existe plus (données effacées) : retour au son par défaut. Seulement si la lecture a réussi.
  if (customLoaded && String(state.sound).startsWith('perso-') && !custom.some((s) => s.id === state.sound)) { state.sound = DEFAULTS.sound; save(); }
  render();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
