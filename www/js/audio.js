/**
 * Audio — Text-to-Speech wrapper (Web Speech API) voor iOS, Android en desktop.
 *
 * v1.62: robuust gemaakt voor Android (Chrome/Samsung Internet):
 *  - stem wordt lazy gezocht (stemmen laden asynchroon; 'es_ES' met underscore wordt ook herkend)
 *  - cancel() direct gevolgd door speak() laat Android de nieuwe zin soms vallen → korte pauze ertussen
 *  - 'interrupted'/'canceled' (door onze eigen cancel) wordt niet meer als fout herhaald; voorheen
 *    werd een afgebroken zin eindeloos opnieuw ingepland
 *  - onbekende taal op het toestel → eenmalige melding via het event 'vocado-tts-unavailable'
 *  - referentie naar de utterance vasthouden (Chrome ruimt hem anders soms op vóór het afspelen)
 */

import { getLang } from './lang.js?v=4';
import { getSettings } from './settings.js?v=22';

let voice = null;         // stem van de actieve taal (null = laat het toestel kiezen op utter.lang)
let voiceLang = null;     // taalcode waarvoor `voice` is gezocht
let _globalRate = 1.0;    // instelbare snelheid via instellingen (0.7 / 1.0 / 1.3)
let _lastUtter = null;    // GC-bescherming
let _warnedLang = null;   // taal waarvoor al een 'geen stem'-melding is gegeven
let _speakTimer = null;
let _genderMissing = false;   // gevraagd geslacht niet gevonden op dit toestel

// De ingestelde snelheid wordt met deze factor vermenigvuldigd: 'Normaal' (1.0) klinkt voor een leerder te snel.
// Tot v1.62 bereikte de instelling de oefeningen niet en was de snelheid altijd 0.85; v1.62–v1.64 spraken op 1.0.
const RATE_BASE = 0.9;

const norm = l => (l || '').replace('_', '-').toLowerCase();

// ── Stemmen beoordelen (v1.65) ────────────────────────────────────────────────
// De Web Speech API geeft alleen een naam en een taal. Kwaliteit en man/vrouw leiden we af uit de naam.
const ODD_RE = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|wobble|fred|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|zarvox|good news)\b/i;
const FEMALE = new Set(['alice', 'federica', 'paola', 'elsa', 'isabella', 'emma', 'chiara', 'carla', 'silvia', 'bianca', 'aurora', 'palmira', 'pierina', 'fiamma', 'irma',
  'mónica', 'monica', 'marisol', 'paulina', 'elvira', 'helena', 'laura', 'sabina', 'angélica', 'angelica', 'soledad', 'isabela', 'francisca', 'lucia', 'lucía', 'dalia', 'abril', 'triana', 'vera', 'ximena', 'lia', 'irene', 'estrella',
  'kate', 'serena', 'martha', 'stephanie', 'hazel', 'susan', 'libby', 'sonia', 'maisie', 'fiona', 'moira', 'karen', 'tessa', 'samantha', 'allison', 'ava', 'victoria', 'zoe', 'nicky', 'joelle', 'catherine', 'isha', 'veena', 'abbi', 'bella', 'hollie', 'olivia', 'mia', 'jenny', 'aria', 'ana', 'emily', 'amy', 'female']);
const MALE = new Set(['luca', 'cosimo', 'diego', 'giuseppe', 'benigno', 'calimero', 'cataldo', 'gianni', 'lisandro', 'rinaldo', 'alessio',
  'jorge', 'juan', 'carlos', 'pablo', 'álvaro', 'alvaro', 'enrique', 'arnau', 'dario', 'darío', 'elias', 'elías', 'nil', 'saul', 'saúl', 'teo',
  'daniel', 'oliver', 'arthur', 'george', 'ryan', 'thomas', 'malcolm', 'gordon', 'lee', 'aaron', 'alex', 'tom', 'evan', 'nathan', 'rishi', 'alfie', 'elliot', 'ethan', 'noah', 'brian', 'guy', 'male']);
// Android (Google-spraak) noemt stemmen 'it-it-x-itc-local': de code tussen 'x-' en het volgende streepje zegt wie het is
const GOOGLE_F = new Set(['itb', 'kda', 'eea', 'eec', 'ana', 'gba', 'gbc', 'gbg', 'fis']);
const GOOGLE_M = new Set(['itc', 'itd', 'eed', 'eef', 'gbb', 'gbd', 'rjs']);

function voiceGender(v) {
  const n = (v.name || '').toLowerCase();
  const g = /-x-([a-z]{3})-/.exec(n) || /-x-([a-z]{3})-/.exec((v.voiceURI || '').toLowerCase());
  if (g) return GOOGLE_F.has(g[1]) ? 'f' : GOOGLE_M.has(g[1]) ? 'm' : null;
  if (/\b(female|vrouw|donna|mujer)\b/.test(n)) return 'f';
  if (/\b(male|man|uomo|hombre)\b/.test(n)) return 'm';
  const first = n.replace(/^(microsoft|google|apple)\s+/, '').split(/[\s(,-]/)[0];
  return FEMALE.has(first) ? 'f' : MALE.has(first) ? 'm' : null;
}
// iPhone vertaalt de namen van de nieuwigheidsstemmen ('Slecht nieuws', 'Bèè', 'Orgel'), dus de naam alleen is niet genoeg (v1.66).
// De technische naam verraadt ze wel: 'com.apple.speech.synthesis.voice.BadNews', 'com.apple.eloquence.en-GB.Grandma'.
const ODD_URI_RE = /com\.apple\.(speech\.synthesis\.voice|eloquence)\./i;
const ODD_NL_RE = /^(slecht nieuws|goed nieuws|bèè|bellen|luchtbellen|cello's|nar|orgel|superster|fluisteren|trinoïden|boing|wiebel|opa|oma|zarvox)\b/i;
function isOdd(v) {
  return ODD_RE.test(v.name || '') || ODD_NL_RE.test(v.name || '') || ODD_URI_RE.test(v.voiceURI || '');
}
function voiceQuality(v) {
  const n = (v.name || '') + ' ' + (v.voiceURI || '');
  if (isOdd(v)) return 0;
  if (/premium/i.test(n)) return 3;
  if (/enhanced|verbeterd|natural|neural/i.test(n)) return 2;
  if (/siri/i.test(n)) return 2;
  return 1;
}
function voiceScore(v, code) {
  let sc = [-50, 0, 30, 40][voiceQuality(v)];
  if (/google/i.test(v.name || '')) sc += 15;
  if (norm(v.lang) === code.toLowerCase()) sc += 10;
  if (v.default) sc += 3;
  if (v.localService) sc += 2;
  return sc;
}
function candidates(code) {
  const short = code.split('-')[0].toLowerCase();
  return (window.speechSynthesis.getVoices() || [])
    .filter(v => norm(v.lang) === code.toLowerCase() || norm(v.lang).startsWith(short))
    .map(v => ({ v, gender: voiceGender(v), quality: voiceQuality(v), score: voiceScore(v, code) }))
    .sort((x, y) => y.score - x.score);
}

/**
 * Stemmen van de actieve taal voor de keuzelijst in Instellingen (beste eerst, nieuwigheidsstemmen weggelaten).
 * @returns {{uri:string,name:string,gender:('f'|'m'|null),quality:number}[]}
 */
export function listVoices() {
  if (!('speechSynthesis' in window)) return [];
  return candidates(getLang().tts).filter(c => c.quality > 0)
    .map(c => ({ uri: c.v.voiceURI, name: c.v.name, lang: c.v.lang, gender: c.gender, quality: c.quality }));
}
/** True als de gevraagde voorkeur (man/vrouw) op dit toestel niet beschikbaar is voor de actieve taal. */
export function isGenderMissing() { return _genderMissing; }

/**
 * Kies de stem voor de actieve taal op basis van de instellingen:
 *  1. een zelf gekozen stem (ttsVoices[taalcode]);
 *  2. anders de beste stem van het gekozen geslacht (ttsGender 'f' | 'm');
 *  3. anders ('auto') alleen een stem afdwingen als er een duidelijk betere is (verbeterd/premium). Is die er
 *     niet, dan blijft `voice` leeg en kiest het toestel zelf — op iPhone is dat de stem die de gebruiker bij
 *     Toegankelijkheid heeft ingesteld. v1.62–v1.64 dwongen altijd de eerste stem uit de lijst af; dat klonk slechter.
 */
function findVoice() {
  if (!('speechSynthesis' in window)) return false;
  const code = getLang().tts;
  const st = getSettings();
  const cands = candidates(code);
  const picked = (st.ttsVoices || {})[getLang().code];
  const gender = st.ttsGender === 'f' || st.ttsGender === 'm' ? st.ttsGender : null;
  _genderMissing = false;
  const byUri = picked ? cands.find(c => c.v.voiceURI === picked) : null;
  if (byUri) voice = byUri.v;
  else if (gender) {
    const g = cands.find(c => c.gender === gender && c.quality > 0);
    _genderMissing = !g && cands.length > 0;
    voice = g ? g.v : null;
  } else {
    voice = cands.length && cands[0].score >= 30 ? cands[0].v : null;
  }
  voiceLang = code;
  return !!voice;
}

/** Initialiseer TTS en zoek de stem van de actieve taal (ook aanroepen na taalwissel of een gewijzigde stemkeuze). */
export function initAudio() {
  loadStudio(getLang().code);   // studiostem van deze taal (als die bestaat)
  if (!('speechSynthesis' in window)) return;
  voice = null; voiceLang = null;
  findVoice();
  // Stemmen laden asynchroon (iOS, Android): opnieuw zoeken zodra ze binnenkomen
  window.speechSynthesis.onvoiceschanged = () => { findVoice(); window.dispatchEvent(new Event('vocado-voices')); };
  setTimeout(findVoice, 500);
  setTimeout(findVoice, 2000);
}

/** Stel de globale TTS-snelheid in vanuit instellingen. */
export function setTTSRate(rate) { _globalRate = rate; }

/** Geeft de huidige globale TTS-snelheid terug. */
export function getTTSRate() { return _globalRate; }

// ── Studiostem: vooraf opgenomen fragmenten (v1.65) ──────────────────────────
// Naast de stem van het toestel kan de app opgenomen fragmenten afspelen: www/audio/<taal>/<f|m>/<hash>.mp3,
// gemaakt door scripts/generate_audio.py (neurale stem, één keer vooraf). Per taal staat in
// www/audio/<taal>/index.json welke teksten een fragment hebben. Bestaat die map of dat fragment niet, of is
// er geen verbinding, dan valt speak() terug op de toestelstem. Losse woorddelen en vervoegingen hebben geen
// fragment en komen dus altijd van het toestel.
const AUDIO_BASE = './audio';
const _studio = {};          // per taalcode: { hashes:Set, voices:{f?,m?} } | false (niet beschikbaar) | Promise (bezig)
let _clipEl = null, _clipUnlocked = false;

/** Zelfde hash als in scripts/generate_audio.py (cyrb53 over UTF-16-eenheden), als base36. */
export function clipHash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0, ch; i < str.length; i++) {
    ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function loadStudio(code) {
  if (_studio[code] !== undefined) return;
  _studio[code] = fetch(`${AUDIO_BASE}/${code}/index.json`)
    .then(r => (r.ok ? r.json() : null))
    .then(d => { _studio[code] = (d && Array.isArray(d.hashes) && d.voices) ? { hashes: new Set(d.hashes), voices: d.voices } : false; })
    .catch(() => { _studio[code] = false; })
    .finally(() => window.dispatchEvent(new Event('vocado-voices')));
}
/** Info voor Instellingen: zijn er studiostemmen voor de actieve taal, en welke? */
export function studioInfo() {
  const st = _studio[getLang().code];
  return (st && st.hashes) ? { available: true, voices: st.voices, count: st.hashes.size } : { available: false, voices: {}, count: 0 };
}
function studioClipUrl(text) {
  const code = getLang().code, st = _studio[code], cfg = getSettings();
  if (!st || !st.hashes || cfg.ttsStudio === false) return null;
  const h = clipHash(String(text).trim());
  if (!st.hashes.has(h)) return null;
  const want = cfg.ttsGender === 'm' ? 'm' : 'f';
  const g = st.voices[want] ? want : (st.voices.f ? 'f' : st.voices.m ? 'm' : null);
  return g ? `${AUDIO_BASE}/${code}/${g}/${h}.mp3` : null;
}
function clipElement() {
  if (!_clipEl) { _clipEl = new Audio(); _clipEl.preload = 'auto'; }
  return _clipEl;
}
/** iOS speelt een <audio> alleen zonder aanraking af als het element eerder ín een aanraking is gestart. */
function unlockClips() {
  if (_clipUnlocked) return;
  _clipUnlocked = true;
  const el = clipElement();
  el.muted = true;
  el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
  const p = el.play();
  if (p && p.then) p.then(() => { el.pause(); el.muted = false; }).catch(() => { el.muted = false; });
  else el.muted = false;
}
if (typeof window !== 'undefined') ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, unlockClips, { once: true, passive: true }));

function playClip(url, rate, fallback) {
  const el = clipElement();
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  clearTimeout(_speakTimer);
  let done = false;
  const fail = () => { if (done) return; done = true; el.onerror = null; fallback(); };
  el.onerror = fail;
  try {
    el.pause();
    el.muted = false;
    el.src = url;
    el.playbackRate = Math.max(0.6, Math.min(1.4, rate));
    if ('preservesPitch' in el) el.preservesPitch = true;
    const p = el.play();
    if (p && p.catch) p.catch(fail);
  } catch (e) { fail(); }
}

/**
 * Spreek een tekst uit in de actieve taal: met de studiostem als er een fragment van is, anders met de toestelstem.
 * @param {string} text        - Te spreken tekst
 * @param {number} [overrideRate] - Overschrijft globale snelheid indien opgegeven
 */
export function speak(text, overrideRate) {
  if (!text) return;
  const url = studioClipUrl(text);
  if (url) { playClip(url, overrideRate ?? _globalRate, () => deviceSpeak(text, overrideRate)); return; }
  if (_clipEl) { try { _clipEl.pause(); } catch (e) {} }
  deviceSpeak(text, overrideRate);
}

/** Spreek uit met de stem van het toestel (Web Speech API). */
function deviceSpeak(text, overrideRate) {
  if (!('speechSynthesis' in window) || !text) return;
  const synth = window.speechSynthesis;
  const rate = overrideRate ?? _globalRate;
  const code = getLang().tts;
  if (voiceLang !== code) findVoice();

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = code;
  utter.rate = Math.max(0.5, Math.min(1.6, rate * RATE_BASE));
  utter.pitch = 1;
  utter.volume = 1;
  if (voice) utter.voice = voice;
  _lastUtter = utter;

  let retried = false;
  utter.onerror = (ev) => {
    const err = ev && ev.error;
    // Door onszelf afgebroken (nieuwe kaart) of geblokkeerd: niets doen
    if (err === 'interrupted' || err === 'canceled' || err === 'not-allowed') return;
    if (err === 'language-unavailable' || err === 'language-not-supported' || err === 'voice-unavailable') {
      if (_warnedLang !== code) {
        _warnedLang = code;
        window.dispatchEvent(new CustomEvent('vocado-tts-unavailable', { detail: { lang: code, name: getLang().name } }));
      }
      // Probeer één keer zonder expliciete stem (toestel kiest zelf)
      if (!retried && utter.voice) { retried = true; utter.voice = null; setTimeout(() => synth.speak(utter), 150); }
      return;
    }
    // Overige fouten (synthesis-failed, audio-busy, network): één keer opnieuw
    if (!retried) { retried = true; setTimeout(() => synth.speak(utter), 150); }
  };

  clearTimeout(_speakTimer);
  const go = () => { if (synth.paused) { try { synth.resume(); } catch (e) {} } synth.speak(utter); };
  if (synth.speaking || synth.pending) {
    // Android laat een speak() direct na cancel() soms vallen: korte pauze
    synth.cancel();
    _speakTimer = setTimeout(go, 80);
  } else {
    go();
  }
}

/** Spreek langzaam uit (voor luisteroefeningen). */
export function speakSlow(text) { speak(text, 0.6); }

/** Geeft true als TTS beschikbaar is. */
export function isTTSAvailable() { return 'speechSynthesis' in window || studioInfo().available; }

/** Stop alle spraak. */
export function stopSpeech() {
  clearTimeout(_speakTimer);
  if (_clipEl) { try { _clipEl.pause(); } catch (e) {} }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}
