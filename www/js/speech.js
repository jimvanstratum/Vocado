/**
 * Speech — spraakherkenning voor de spreekoefeningen (v1.69).
 *
 * Gebruikt de spraakherkenning van de browser (`SpeechRecognition` / `webkitSpeechRecognition`). Die zit in
 * Chrome (Android, computer) en Safari (iPhone, vanaf iOS 14.5); Firefox heeft hem niet. De herkenning
 * gebeurt door het toestel of door de dienst van Apple of Google — Vocado zelf neemt niets op en bewaart niets.
 *
 * Herkenning is niet feilloos. De oefeningen zijn daarom mild: drie pogingen, en een mislukte herkenning telt
 * niet als fout antwoord. Werkt de microfoon niet (geen toestemming, geen verbinding, niet ondersteund in de
 * geïnstalleerde app), dan schakelen de spreekoefeningen voor de rest van de sessie over op een gewone oefening.
 */

import { getSettings } from './settings.js?v=25';

// Alles in één afgesloten blok (de productie-build plakt alle modules in één bestand; zie build.py).
const Speech = (() => {
  let _sessionOff = false;   // deze sessie niet meer spreken (zelf gekozen of microfoon werkt niet)
  let _active = null;

  const Rec = () => (typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)) || null;

  /** Kan deze browser spraak herkennen? */
  function speechSupported() { return !!Rec(); }
  /** Spreekoefeningen aanbieden? (ondersteund, niet uitgezet in Instellingen, niet uitgezet voor deze sessie) */
  function speechEnabled() { return speechSupported() && getSettings().speaking !== false && !_sessionOff; }
  /** Zet de spreekoefeningen uit tot de app opnieuw wordt geopend. */
  function speechOffForSession() { _sessionOff = true; stopListening(); }

  function stopListening() {
    const a = _active; _active = null;
    if (!a) return;
    clearTimeout(a.timer); clearTimeout(a.timer2); clearTimeout(a.timer3);
    try { a.rec.onresult = a.rec.onerror = a.rec.onend = null; a.rec.abort(); } catch (e) { /* al gestopt */ }
  }

  /**
   * Luister één keer.
   * @param {string} lang  taalcode, bijv. 'it-IT'
   * @param {{onInterim?:(tekst:string)=>void, onFinal:(alternatieven:string[])=>void, onError:(code:string)=>void}} cb
   *   onError-codes: 'no-speech' (niets gehoord), 'denied' (geen toestemming of niet beschikbaar), 'failed' (overig)
   */
  function listen(lang, cb) {
    stopListening();
    const R = Rec();
    if (!R) { cb.onError('denied'); return; }
    let rec;
    try { rec = new R(); } catch (e) { cb.onError('denied'); return; }
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 5;

    const me = { rec, timer: null, timer2: null, timer3: null };
    let alts = [], done = false, started = false;
    const finish = (fn) => {
      if (done) return; done = true;
      clearTimeout(me.timer); clearTimeout(me.timer2); clearTimeout(me.timer3);
      if (_active === me) _active = null;
      try { rec.onresult = rec.onerror = rec.onend = null; rec.stop(); } catch (e) { /* al gestopt */ }
      fn();
    };
    rec.onresult = (e) => {
      const texts = [];
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) final = true;
        // per stukje alle alternatieven; het eerste is het waarschijnlijkst
        for (let k = 0; k < res.length; k++) {
          texts[k] = ((texts[k] || '') + ' ' + (res[k].transcript || '')).trim();
        }
      }
      alts = texts.filter(Boolean);
      if (alts[0] && cb.onInterim) cb.onInterim(alts[0]);
      if (final) finish(() => cb.onFinal(alts));
    };
    rec.onerror = (e) => {
      const code = e.error || '';
      if (code === 'no-speech' || code === 'aborted') { finish(() => (alts.length ? cb.onFinal(alts) : cb.onError('no-speech'))); return; }
      if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'audio-capture' || code === 'language-not-supported') { finish(() => cb.onError('denied')); return; }
      finish(() => cb.onError('failed'));
    };
    // iPhone meldt niet altijd een 'definitief' resultaat: bij het einde nemen we wat er is
    rec.onend = () => finish(() => (alts.length ? cb.onFinal(alts) : cb.onError('no-speech')));
    rec.onstart = rec.onaudiostart = () => { started = true; };
    // v1.72: waakhonden. Op de iPhone komt er soms nooit een resultaat en ook geen 'einde'; zonder deze
    // tijdklokken bleef de oefening eeuwig op 'Ik luister…' staan.
    //  - na 4 s nog niet eens begonnen: de herkenning doet het niet → 'failed' (de oefening valt terug op typen)
    //  - na 9 s: vragen om te stoppen; komt er 1,5 s later nog steeds niets, dan zelf afsluiten
    me.timer3 = setTimeout(() => { if (!started && !alts.length) finish(() => cb.onError('failed')); }, 4000);
    me.timer = setTimeout(() => {
      try { rec.stop(); } catch (e) {}
      me.timer2 = setTimeout(() => finish(() => (alts.length ? cb.onFinal(alts) : cb.onError('no-speech'))), 1500);
    }, 9000);

    _active = me;
    try { rec.start(); } catch (e) { finish(() => cb.onError('failed')); }
  }

  return { speechSupported, speechEnabled, speechOffForSession, listen, stopListening };
})();

export const speechSupported = Speech.speechSupported;
export const speechEnabled = Speech.speechEnabled;
export const speechOffForSession = Speech.speechOffForSession;
export const listen = Speech.listen;
export const stopListening = Speech.stopListening;
