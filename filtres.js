// Filtres : noms de contact et numéros de téléphone. Tout se passe dans l'appareil, rien n'est envoyé.
//
// Limite à connaître : une liste de mots ne peut pas savoir si une personne est « inconnue » ni si un mot est
// déplacé. Elle arrête seulement les cas évidents (mots à caractère sexuel, « inconnu », « quelqu'un »…),
// même écrits avec des accents, des majuscules, des chiffres (s@lope, 1nconnu) ou des lettres espacées (p u t e).
// Quelques vrais prénoms rares peuvent être refusés (par exemple « Dick ») : la personne écrit alors une autre forme.
const Filtres = (() => {
  const MAX_NAME = 30;
  const MSG_NAME = 'Ce nom ne peut pas être utilisé. Écris le prénom d’une personne que tu connais bien.';
  const MSG_LETTER = 'Écris un prénom ou un surnom.';
  const MSG_CHARS = 'Le nom ne peut contenir que des lettres (accents et trait d’union permis), sans chiffres.';
  const MSG_LONG = 'Un numéro du Canada ou des États-Unis compte 10 chiffres.';
  const list = (s) => s.trim().split(/\s+/);

  // --- Mots refusés. « tokens » : le mot entier seulement (pour ne pas refuser Janus, Cassandra, Essex, Chatterton…).
  // « short » : contenu dans un mot (4-5 lettres). « long » : contenu dans un mot ou dans l'ensemble des lettres (6 lettres ou plus).
  // « phrases » : suite de mots.
  const SEXUEL = {
    tokens: new Set(list(`
      sex sexe sexes sexy sexys sexo cul culs bite bites zob zizi pute putes nique niques niquer baise baises baiser
      chatte chattes couille couilles nichon nichons nibard nibards seins fesse fesses jouir
      vagin vagina penis anus anal cum dick dicks cock cocks tits boob boobs ass arse slut sluts whore whores
      cunt cunts wank wanker porn porno pornos nude nudes nsfw horny naked milf bdsm`)),
    short: list('fuck bitch pussy whore porno'),
    long: list(`
      salope salopard encule putain putasse pornog pornst pornhub sodomi masturb pedoph sperme blowjob handjob
      connard connasse couille branle orgasm erotiq fellat cunnil bukkake hentai onlyfans gangbang creampie
      nympho prostitu sexual sexuel sexting fetich`),
    phrases: [],
  };
  const INCONNU = {
    tokens: new Set(list('anon personne personnes quidam aucun aucune someone somebody nobody noone random randoms qqun qqn quelquun')),
    short: [],
    long: list('inconnu inconu anonym unknown stranger etranger someone somebody nobody quelquun quelqun importequi'),
    phrases: ['un gars', 'un mec', 'un monsieur', 'une dame', 'une fille', 'un type', 'un homme', 'une femme', 'une personne',
      'je sais pas', 'sais pas', 'connais pas', 'pas connu', 'sans nom', 'pas de nom', 'no name', 'some guy', 'some dude'],
  };

  // Lettres qui ressemblent à d'autres (cyrillique, grec) et chiffres/signes utilisés à la place de lettres.
  const HOMO = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ѕ': 's', 'ј': 'j', 'ο': 'o', 'α': 'a', 'ν': 'v' };
  const LEET = { '@': 'a', '$': 's', '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '€': 'e' };

  // Le texte devient une liste de mots en lettres minuscules sans accent. Tout ce qui n'est pas une lettre sépare les mots,
  // sauf que des lettres seules qui se suivent (« p u t e », « p.u.t.e ») sont recollées en un mot.
  function words(text, leet) {
    let s = String(text ?? '').normalize('NFD').replace(/[\p{M}\p{Cf}]/gu, '').toLowerCase();
    s = Array.from(s, (c) => HOMO[c] || (leet && LEET[c]) || c).join('');
    s = s.replace(/(\p{L})\1{2,}/gu, '$1'); // « fuuuck » devient « fuck » (les lettres doubles normales, comme dans Anne, restent)
    const out = [];
    let run = '';
    for (const w of s.split(/[^\p{L}]+/u).filter(Boolean)) {
      if (Array.from(w).length === 1) run += w;
      else { if (run) { out.push(run); run = ''; } out.push(w); }
    }
    if (run) out.push(run);
    return out;
  }
  function find(text, L) {
    for (const leet of [true, false]) { // une fois avec les chiffres lus comme des lettres, une fois sans (« pute! »)
      const ws = words(text, leet);
      if (!ws.length) continue;
      const whole = ws.join('');
      if (ws.some((w) => L.tokens.has(w))) return true;
      if (ws.some((w) => L.short.some((st) => w.includes(st)))) return true;
      if (L.long.some((st) => whole.includes(st))) return true;
      const line = ' ' + ws.join(' ') + ' ';
      if (L.phrases.some((p) => line.includes(' ' + p + ' '))) return true;
    }
    return false;
  }
  // 'sexuel', 'inconnu' ou '' (rien à signaler)
  function blockedBy(text) {
    if (/x{3,}/i.test(String(text ?? ''))) return 'sexuel';
    if (find(text, SEXUEL)) return 'sexuel';
    if (find(text, INCONNU)) return 'inconnu';
    return '';
  }

  // Nom d'un contact : seulement des lettres (avec accents : ç, ë, é…), des espaces et le trait d'union (Jean-Pierre). Pas de chiffres,
  // pas de point ni d'apostrophe ni de parenthèses. 30 caractères au plus. Un champ vide est permis (le nom est facultatif).
  const hy = (t) => String(t ?? '').replace(/[\u2010-\u2015\u2212]/g, '-'); // les tirets « typographiques » deviennent un trait d'union
  const hasForbidden = (raw) => /[^\p{L}\p{M} \-]/u.test(hy(raw).normalize('NFC'));
  // Texte propre pendant la saisie : ce qui n'est pas permis est retiré, les espaces doubles aussi (l'espace final reste, on est en train d'écrire).
  function cleanName(raw) {
    return hy(raw).normalize('NFC').replace(/[^\p{L}\p{M} \-]/gu, '').replace(/ {2,}/g, ' ').replace(/^[ -]+/, '').slice(0, MAX_NAME);
  }
  function checkName(raw) {
    const text = String(raw ?? '');
    if (!text.trim()) return { ok: true, value: '' };
    const value = cleanName(text).replace(/[ -]+$/, '');
    if (blockedBy(text) || blockedBy(value)) return { ok: false, value: '', message: MSG_NAME };
    if (hasForbidden(text)) return { ok: false, value: '', message: MSG_CHARS };
    if (!/\p{L}/u.test(value)) return { ok: false, value: '', message: MSG_LETTER };
    return { ok: true, value };
  }
  // Un nom déjà enregistré (ancienne version) : on retire ce qui n'est plus permis, et un mot refusé l'efface tout à fait.
  const safeName = (raw) => { if (blockedBy(raw)) return ''; const r = checkName(cleanName(raw)); return r.ok ? r.value : ''; };

  // --- Numéros : Canada et États-Unis, affichés « 1 (418) 555-0123 ». Seuls les chiffres sont acceptés.
  // Les chiffres du numéro : on ignore le « 1 ( » du début affiché, les symboles, et un 0 ou 1 en tête (un indicatif régional commence par 2 à 9).
  function telDigits(raw) {
    let s = String(raw ?? '');
    const m = s.match(/^\s*\+?1\s*\(/);
    if (m) s = s.slice(m[0].length);
    return s.replace(/\D/g, '').replace(/^[01]+/, '');
  }
  // Affichage progressif, sans séparateur de fin : « 1 (4 », « 1 (418) 5 », « 1 (418) 555-0123 ».
  // Avec shortOk (numéro d'urgence), 3 chiffres ou moins restent tels quels : 911, 811, 988.
  function fmtTel(raw, shortOk) {
    const d = telDigits(raw);
    if (!d) return '';
    if (shortOk && d.length <= 3) return d;
    let out = '1 (' + d.slice(0, 3);
    if (d.length > 3) out += ') ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 10);
    return out;
  }
  // Un numéro est complet avec 10 chiffres (ou 3 pour l'urgence). Vide : permis, c'est un champ facultatif.
  function checkTel(raw, shortOk) {
    const d = telDigits(raw);
    if (!d) return { ok: true, value: '' };
    if (d.length > 10) return { ok: false, value: '', message: MSG_LONG };
    if (d.length === 10) return { ok: true, value: fmtTel(d) };
    if (shortOk && d.length === 3) return { ok: true, value: d };
    if (shortOk && d.length < 3) return { ok: false, value: '', message: 'Numéro incomplet : 3 chiffres (comme 911) ou 10 chiffres.' };
    const n = 10 - d.length;
    return { ok: false, value: '', message: `Numéro incomplet : il manque ${n} chiffre${n > 1 ? 's' : ''}.` };
  }
  // Ce qui va dans le lien tel: : « +1 » et 10 chiffres, ou 3 chiffres pour l'urgence. Rien d'autre ne peut y entrer.
  function dialTel(raw, shortOk) {
    const d = telDigits(raw);
    if (d.length === 10) return '+1' + d;
    if (shortOk && d.length === 3) return d;
    return '';
  }

  return { MAX_NAME, MSG_LONG, MSG_CHARS, blockedBy, hasForbidden, cleanName, checkName, safeName, telDigits, fmtTel, checkTel, dialTel };
})();
