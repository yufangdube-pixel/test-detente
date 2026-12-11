// Détente : tout reste dans l'appareil (localStorage). Aucun réseau, aucun traceur.
const KEY = 'detente:v1';
const DEFAULTS = { sound: SOUNDS[0].id, evening: '22:00', morning: '07:00', timerMin: 45, contact: '', emergency: '' };
const $ = (s) => document.querySelector(s);

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...DEFAULTS }; }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
let state = load();

// --- Navigation : un seul écran visible à la fois
function show(id) { document.querySelectorAll('main > section').forEach((s) => (s.hidden = s.id !== id)); }
const currentSound = () => SOUNDS.find((s) => s.id === state.sound) || SOUNDS[0];

// --- Audio. On passe par Web Audio (GainNode) car sur iPhone audio.volume est en lecture seule : le fondu ne marcherait pas autrement.
const audio = new Audio();
audio.loop = true;
let ctx, gain, stopTimer, pauseTimer, wakeLock, running = false;

function setupAudio() {
  if (ctx) return;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  gain = ctx.createGain();
  gain.gain.value = 0;
  ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
}
function fade(target, seconds) {
  const t = ctx.currentTime;
  gain.gain.cancelScheduledValues(t);
  gain.gain.setValueAtTime(gain.gain.value, t);
  gain.gain.linearRampToValueAtTime(target, t + seconds);
}
async function lockScreen() {
  try { wakeLock = await navigator.wakeLock.request('screen'); } catch {}
}
function unlockScreen() { try { wakeLock?.release(); } catch {} wakeLock = null; }

function endSound() {
  clearTimeout(stopTimer);
  clearTimeout(pauseTimer);
  if (gain) fade(0, 6);
  // On garde la minuterie pour pouvoir l'annuler si la personne relance avant la fin du fondu.
  pauseTimer = setTimeout(() => audio.pause(), 6200);
}

// Le premier appui sur le bouton est le geste exigé par le navigateur pour lancer un son.
async function start() {
  clearTimeout(pauseTimer); // annule l'arrêt différé d'une session précédente
  setupAudio();
  await ctx.resume();
  audio.src = currentSound().file;
  try { await audio.play(); } catch (e) { console.warn('Son introuvable ou bloqué :', e); }
  fade(0.8, 8);
  running = true;
  clearTimeout(stopTimer);
  // À la fin de la durée : le son s'éteint en fondu, l'écran peut s'éteindre, on reste sur l'écran sombre.
  stopTimer = setTimeout(() => { endSound(); unlockScreen(); running = false; }, state.timerMin * 60000);
  await lockScreen();
  show('nuit');
  tick();
}
function stop() { endSound(); unlockScreen(); running = false; show('accueil'); }

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && running && !wakeLock) lockScreen();
});

// --- Horloge de l'écran de nuit
function tick() { $('#clock').textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
setInterval(tick, 20000);

// --- Affichage
function renderSounds() {
  const ul = $('#sound-list');
  ul.innerHTML = '';
  SOUNDS.forEach((s) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.className = 'row' + (s.id === state.sound ? ' chosen' : '');
    b.innerHTML = `<span><strong>${s.name}</strong><small>${s.desc}</small></span><em>${s.id === state.sound ? 'Choisi' : ''}</em>`;
    b.onclick = () => { state.sound = s.id; save(); render(); show('accueil'); };
    li.append(b);
    ul.append(li);
  });
}
function render() {
  $('#current-sound').textContent = currentSound().name;
  $('#evening-label').textContent = state.evening;
  renderSounds();
}

// --- Réglages : chaque champ est enregistré dès qu'il change
const fields = { evening: 'evening', morning: 'morning', timer: 'timerMin', contact: 'contact', emergency: 'emergency' };
for (const [id, key] of Object.entries(fields)) {
  const el = $('#' + id);
  el.value = state[key];
  el.addEventListener('change', () => {
    state[key] = id === 'timer' ? Math.min(180, Math.max(5, Number(el.value) || DEFAULTS.timerMin)) : el.value;
    save();
    render();
  });
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go],[data-action]');
  if (!t) return;
  if (t.dataset.go) show(t.dataset.go);
  if (t.dataset.action === 'start') start();
  if (t.dataset.action === 'stop') stop();
});

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
