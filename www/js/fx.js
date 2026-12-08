/**
 * Fx — geluidseffecten en trillingen (v1.65). Los van de speelse modus en los van elkaar aan/uit te zetten
 * (Instellingen › Geluid en trillingen: `sounds`, `haptics`).
 *
 * Geluid: korte tonen via Web Audio, ter plekke opgewekt (geen bestanden, dus ook offline). Eén gedeelde
 * AudioContext, die bij de eerste aanraking wordt ontgrendeld (iOS speelt anders niets af). De stille-knop
 * van de iPhone dempt Web Audio; dat is gewenst.
 *
 * Trillen: `navigator.vibrate` (Android). iPhone kent die functie niet; daar gebruiken we de tik van een
 * schakelaar (`<input type="checkbox" switch>`, Safari 17.4+): een label aanklikken geeft één korte tik.
 * Patronen worden op iPhone dus een reeks losse tikken; een stevige trilling is een snelle reeks (zie iosTimes). Op toestellen zonder één van beide gebeurt er niets.
 */

import { getSettings } from './settings.js?v=24';

// Alles in één afgesloten blok (de productie-build plakt alle modules in één bestand; zie build.py).
const Fx = (() => {
  let ctx = null;
  const soundsOn  = () => getSettings().sounds !== false;
  const hapticsOn = () => getSettings().haptics !== false;

  function audio() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; }
    return ctx;
  }
  /** Ontgrendel het geluid bij de eerste aanraking (vereist door iOS en Chrome). */
  function unlock() {
    const c = audio();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  /** Eén toon: freq (Hz) of [van, naar], start (s na nu), duur (s), golfvorm, volume. */
  function tone(c, freq, at, dur, type = 'sine', vol = 0.14) {
    const t0 = c.currentTime + at;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type;
    const [f0, f1] = Array.isArray(freq) ? freq : [freq, freq];
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.03);
  }
  const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G6: 1568 };
  const SOUNDS = {
    correct:  c => { tone(c, N.E5, 0, 0.12, 'sine', 0.13); tone(c, N.A5, 0.09, 0.22, 'sine', 0.13); tone(c, N.E6, 0.09, 0.18, 'triangle', 0.04); },
    wrong:    c => { tone(c, [220, 196], 0, 0.16, 'triangle', 0.13); tone(c, [174.6, 155.6], 0.14, 0.24, 'triangle', 0.12); },
    close:    c => { tone(c, N.D5, 0, 0.12, 'sine', 0.11); tone(c, N.D5, 0.13, 0.16, 'sine', 0.09); },
    tick:     c => { tone(c, [1200, 900], 0, 0.045, 'square', 0.035); },
    pop:      c => { tone(c, [420, 880], 0, 0.09, 'sine', 0.12); },
    combo3:   c => { [N.C5, N.E5, N.G5].forEach((f, i) => tone(c, f, i * 0.08, 0.16, 'triangle', 0.12)); },
    combo5:   c => { [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(c, f, i * 0.075, 0.18, 'triangle', 0.12)); tone(c, N.E6, 0.3, 0.3, 'sine', 0.06); },
    combo10:  c => { [N.C5, N.E5, N.G5, N.C6, N.E6, N.G6].forEach((f, i) => tone(c, f, i * 0.07, 0.2, 'triangle', 0.11)); tone(c, N.C6, 0.45, 0.5, 'sine', 0.09); },
    complete: c => { [[N.C5, 0], [N.E5, 0.13], [N.G5, 0.26], [N.C6, 0.42]].forEach(([f, t]) => tone(c, f, t, 0.22, 'triangle', 0.13));
                     tone(c, N.E5, 0.42, 0.7, 'sine', 0.07); tone(c, N.G5, 0.42, 0.7, 'sine', 0.07); tone(c, N.C6, 0.62, 0.55, 'sine', 0.09); },
    again:    c => { tone(c, N.G5, 0, 0.14, 'sine', 0.11); tone(c, N.E5, 0.13, 0.14, 'sine', 0.11); tone(c, N.G5, 0.26, 0.3, 'sine', 0.11); },
  };

  /** Speel een geluidseffect (naam uit SOUNDS). Doet niets als geluid uit staat of het toestel het niet kan. */
  function playSound(name, force = false) {
    if (!force && !soundsOn()) return;
    const c = audio(), fn = SOUNDS[name];
    if (!c || !fn) return;
    try { if (c.state === 'suspended') c.resume().catch(() => {}); fn(c); } catch (e) { /* stil doorgaan */ }
  }

  // ── Trillen ─────────────────────────────────────────────────────────────────
  // Plan (v1.67): trillen alleen waar het iets betekent, en elk moment met een eigen, herkenbaar ritme.
  //   goed      één stevige tik                 fout      twee zware bonzen ('nee-nee')
  //   bijna     tik + zachte natik              reeks     oplopend roffeltje, langer bij 10 en 20+
  //   les klaar drie tikken en een lange slotbons
  // Geen trilling meer bij het omdraaien of beoordelen van een flashcard: dan valt de rest niet meer op.
  // Tijden in ms: aan, uit, aan, … Android voelt pas iets vanaf ± 30 ms; de oude 18 ms was daar onvoelbaar.
  const PATTERNS = {
    correct:  [45],
    close:    [35, 90, 25],
    wrong:    [95, 80, 95],
    pop:      [25],
    combo3:   [30, 55, 30, 55, 75],
    combo5:   [30, 45, 30, 45, 30, 45, 120],
    combo10:  [30, 40, 30, 40, 30, 40, 30, 40, 170],
    complete: [50, 80, 50, 80, 50, 80, 220],
    again:    [50, 130, 50],
  };
  const strong = () => getSettings().hapticsLevel !== 'light';
  // v1.68: een rij van schakelaars die om de beurt worden omgezet. Eén schakelaar die binnen zijn eigen animatie
  // wordt teruggezet geeft op de iPhone géén tik (v1.67: 18 ms na elkaar op dezelfde schakelaar = niets te voelen).
  let _switches = null, _next = 0, _timers = [];
  function iosTick() {
    // Schakelaar-tik (Safari 17.4+). Op andere browsers is dit een onzichtbaar vinkje zonder effect.
    try {
      if (!_switches) {
        _switches = [];
        for (let i = 0; i < 8; i++) {
          const label = document.createElement('label');
          label.setAttribute('aria-hidden', 'true');
          label.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;opacity:0;pointer-events:none';
          const input = document.createElement('input');
          input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1;
          label.appendChild(input);
          document.body.appendChild(label);
          _switches.push(label);
        }
      }
      _switches[_next++ % _switches.length].click();
    } catch (e) { /* geen ondersteuning */ }
  }
  const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  /** Kan dit toestel (waarschijnlijk) trillen? Voor de toelichting in Instellingen. */
  function hapticsSupported() { return canVibrate() || isIOS(); }

  /**
   * iPhone kent maar één soort tik en geen sterkte. Een zwaardere of langere trilling maken we daarom van een
   * reeks tikken: 45 ms → 2 tikken, 95 ms → 2, 220 ms → 5. Bij 'licht' is elke fase één tik.
   * De afstand tussen de tikken (`hapticsGap`, standaard 60 ms) is instelbaar: te snel en de iPhone slikt ze in.
   * @returns {number[]} tijdstippen (ms na nu) waarop een tik moet komen
   */
  const iosGap = () => { const g = Number(getSettings().hapticsGap); return g >= 20 && g <= 200 ? g : 60; };
  function iosTimes(pat, isStrong, gap = iosGap()) {
    const times = []; let at = 0;
    pat.forEach((ms, i) => {
      if (i % 2 === 0) {
        const n = isStrong ? Math.max(2, Math.min(5, Math.round(ms / 45))) : 1;
        for (let k = 0; k < n; k++) times.push(at + k * gap);
        at += n * gap;
      } else at += Math.max(ms, Math.round(gap * 1.6));   // de pauze moet duidelijk langer zijn dan de afstand in een bons
    });
    return times;
  }

  /** Laat het toestel trillen volgens een patroon (naam uit PATTERNS). */
  function haptic(name, force = false) {
    if (!force && !hapticsOn()) return;
    const pat = PATTERNS[name];
    if (!pat) return;
    const isStrong = strong();
    if (canVibrate()) {
      // licht: de 'aan'-fasen op 60%, pauzes gelijk (het ritme blijft herkenbaar)
      try { navigator.vibrate(isStrong ? pat : pat.map((ms, i) => (i % 2 === 0 ? Math.max(20, Math.round(ms * 0.6)) : ms))); } catch (e) {}
      return;
    }
    if (!isIOS()) return;
    _timers.forEach(clearTimeout); _timers = [];   // een nieuwe trilling breekt de vorige af
    iosTimes(pat, isStrong).forEach(t => { if (t === 0) iosTick(); else _timers.push(setTimeout(iosTick, t)); });
  }

  /** Geluid en trilling samen. */
  function feedback(name) { playSound(name); haptic(name); }

  // ── Koppeling met de app ────────────────────────────────────────────────────
  let _streak = 0, _inited = false;
  function resetFxStreak() { _streak = 0; }
  function initFx() {
    if (_inited) return; _inited = true;
    ['pointerdown', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, unlock, { passive: true }));
    window.addEventListener('vocado-trick', () => feedback('pop'));
    window.addEventListener('vocado-flip', () => playSound('tick'));          // geen trilling: zie het plan bij PATTERNS
    window.addEventListener('vocado-answer', (e) => {
      // Flashcards zijn zelfbeoordeling: alleen een tikje, geen goed/fout-geluid
      if (document.querySelector('#exercise-container .flashcard-ex')) { playSound('tick'); return; }
      const ok = !!e.detail?.correct;
      _streak = ok ? _streak + 1 : 0;
      if (!ok) feedback('wrong');
      else if (_streak === 5) feedback('combo3');                  // zelfde mijlpalen als de mascotte (mascot.js › COMBO_LOOKS)
      else if (_streak === 10 || _streak === 15) feedback('combo5');
      else if (_streak >= 20 && _streak % 10 === 0) feedback('combo10');
      else feedback('correct');
    });
  }

  return { playSound, haptic, feedback, hapticsSupported, initFx, resetFxStreak, iosTimes };
})();

export const playSound = Fx.playSound;
export const haptic = Fx.haptic;
export const feedback = Fx.feedback;
export const hapticsSupported = Fx.hapticsSupported;
export const initFx = Fx.initFx;
export const resetFxStreak = Fx.resetFxStreak;
