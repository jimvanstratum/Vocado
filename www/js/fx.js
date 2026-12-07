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
 * Patronen worden op iPhone dus een reeks losse tikken. Op toestellen zonder één van beide gebeurt er niets.
 */

import { getSettings } from './settings.js?v=21';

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
  const PATTERNS = {
    correct: [18], wrong: [40, 70, 40], close: [25], tick: [8], pop: [12],
    combo3: [15, 40, 15, 40, 30], combo5: [15, 35, 15, 35, 15, 35, 45], combo10: [20, 30, 20, 30, 20, 30, 20, 30, 80],
    complete: [30, 50, 30, 50, 120], again: [20, 60, 20],
  };
  let _switchLabel = null;
  function iosTick() {
    // Schakelaar-tik (Safari 17.4+). Op andere browsers is dit een onzichtbaar vinkje zonder effect.
    try {
      if (!_switchLabel) {
        _switchLabel = document.createElement('label');
        _switchLabel.setAttribute('aria-hidden', 'true');
        _switchLabel.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;opacity:0;pointer-events:none';
        const input = document.createElement('input');
        input.type = 'checkbox'; input.setAttribute('switch', ''); input.tabIndex = -1;
        _switchLabel.appendChild(input);
        document.body.appendChild(_switchLabel);
      }
      _switchLabel.click();
    } catch (e) { /* geen ondersteuning */ }
  }
  const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  /** Kan dit toestel (waarschijnlijk) trillen? Voor de toelichting in Instellingen. */
  function hapticsSupported() { return canVibrate() || isIOS(); }

  /** Laat het toestel trillen volgens een patroon (naam uit PATTERNS). */
  function haptic(name, force = false) {
    if (!force && !hapticsOn()) return;
    const pat = PATTERNS[name];
    if (!pat) return;
    if (canVibrate()) { try { navigator.vibrate(pat); } catch (e) {} return; }
    if (!isIOS()) return;
    // iPhone: elke 'aan'-fase van het patroon wordt één tik
    let at = 0;
    pat.forEach((ms, i) => { if (i % 2 === 0) { if (at === 0) iosTick(); else setTimeout(iosTick, at); } at += ms + 40; });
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
    window.addEventListener('vocado-flip', () => feedback('tick'));
    window.addEventListener('vocado-answer', (e) => {
      // Flashcards zijn zelfbeoordeling: alleen een tikje, geen goed/fout-geluid
      if (document.querySelector('#exercise-container .flashcard-ex')) { feedback('tick'); return; }
      const ok = !!e.detail?.correct;
      _streak = ok ? _streak + 1 : 0;
      if (!ok) feedback('wrong');
      else if (_streak === 5) feedback('combo3');                  // zelfde mijlpalen als de mascotte (mascot.js › COMBO_LOOKS)
      else if (_streak === 10 || _streak === 15) feedback('combo5');
      else if (_streak >= 20 && _streak % 10 === 0) feedback('combo10');
      else feedback('correct');
    });
  }

  return { playSound, haptic, feedback, hapticsSupported, initFx, resetFxStreak };
})();

export const playSound = Fx.playSound;
export const haptic = Fx.haptic;
export const feedback = Fx.feedback;
export const hapticsSupported = Fx.hapticsSupported;
export const initFx = Fx.initFx;
export const resetFxStreak = Fx.resetFxStreak;
