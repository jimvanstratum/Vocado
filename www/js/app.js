/**
 * App — Hoofd-router en lifecycle.
 * Sprint 10: segment-locking, thema, XP-migratie, vorige-knop fix.
 */

import { initAudio, setTTSRate, stopSpeech, speak, listVoices, isGenderMissing, studioInfo } from './audio.js?v=28';
import { initFx, feedback, playSound, haptic, hapticsSupported, resetFxStreak } from './fx.js?v=7';
import { speechWhyNot, listen, stopListening } from './speech.js?v=6';
import { isWordSeen, isWordLearned, getDueWordIds, getLearnedPercent, isWordDue, snoozeWordUntilTomorrow, migrateWordIds } from './srs.js?v=22';
import { ID_MAP } from './idmap.js?v=1';
import { getProgress, addXP, completeLesson, isLessonCompleted, isLessonSkipped, skipLesson, getSkippedCount, getStreak, updateStreak, getAccuracy, getAchievements, checkAchievements, resetProgress, addTodayXP, getTodayXP, passMilestone, isMilestonePassed, skipMilestone, isMilestoneSkipped, unpassMilestone, migrateOldSkipped, cleanupSkippedCompleted, migrateXPToV10, migrateToV14, savePartialLesson, getPartialLesson, clearPartialLesson, migratePartialLessonsV144 } from './progress.js?v=21';
import { buildExerciseQueue, renderLessonIntro, renderFlashcard, renderMultipleChoice, renderListenChoose, renderListenType, renderTypeExercise, renderWordOrder, renderSentenceChoice, renderFillBlankMC, renderFillBlankType, renderMatching, renderFindError, renderSentenceDictation, renderCategorySort, renderConjugation, renderReading, renderSpeak, renderGrammarCard, cancelAdvanceTimer } from './exercises.js?v=40';
import { getSettings, saveSettings, isPlacementDone, markPlacementDone, migrateSettingsV10, getName, setName } from './settings.js?v=26';
import { initPlayful, isPlayful, setPlayful, renderBuddy, sceneHTML, playScene, setRunner, resetCombo, mascotSVG } from './mascot.js?v=8';
import { LANGS, getLang, setActiveLangCode, hasChosenLang } from './lang.js?v=4';

// ─── PWA INSTALL ──────────────────────────────────────────────────────────────
const IS_STANDALONE = window.matchMedia('(display-mode: standalone)').matches
                   || !!window.navigator.standalone;
const IS_IOS        = /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.MSStream;

function showInstallBanner() {
  if (IS_STANDALONE) return;
  if (localStorage.getItem('vocado_install_dismissed')) return;
  const banner = document.getElementById('install-banner');
  if (!banner || banner.style.display !== 'none') return;  // al zichtbaar

  const subEl   = document.getElementById('ib-sub');
  const btnEl   = document.getElementById('ib-action');
  const closeEl = document.getElementById('ib-close');

  if (IS_IOS) {
    if (subEl) subEl.textContent = 'Tik op het deelicoon ↑ in Safari → "Zet op beginscherm"';
    if (btnEl) {
      btnEl.textContent = 'Uitleg';
      btnEl.onclick = () => {
        showToast('Safari → deelicoon ↑ → "Zet op beginscherm"');
      };
    }
    banner.style.display = 'flex';
  } else if (window._deferredInstallPrompt) {
    if (subEl) subEl.textContent = 'Open sneller, werkt volledig offline';
    if (btnEl) {
      btnEl.textContent = 'Installeren';
      btnEl.onclick = async () => {
        const prompt = window._deferredInstallPrompt;
        window._deferredInstallPrompt = null;
        prompt.prompt();
        const { outcome } = await prompt.userChoice;
        if (outcome === 'accepted') {
          localStorage.setItem('vocado_install_dismissed', '1');
          banner.style.display = 'none';
          showToast('✅ Vocado geïnstalleerd!');
        } else {
          // Prompt is consumed — reset voor volgende keer
        }
      };
    }
    banner.style.display = 'flex';
  }
  // Geen Android prompt beschikbaar: banner niet tonen

  if (closeEl) {
    closeEl.onclick = () => {
      localStorage.setItem('vocado_install_dismissed', '1');
      banner.style.display = 'none';
    };
  }
}

// ─── CONSTANTEN ───────────────────────────────────────────────────────────────
const MILESTONE_POINTS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240, 250, 260, 270, 280, 290, 300];
const MILESTONE_NAMES  = {
  10: 'Toetsles A1 — Blok 1 (les 1–10)',
  20: 'Toetsles A1 — Blok 2 (les 11–20)',
  30: 'Toetsles A1 — Blok 3 (les 21–30)',
  40: 'Toetsles A1 — Blok 4 (les 31–40)',
  50: 'Toetsles A1 — Blok 5 (les 41–50)',
  60: 'Toetsles A1 — Blok 6 (les 51–60)',
  70: 'Toetsles A2 — Blok 1 (les 61–70)',
  80: 'Toetsles A2 — Blok 2 (les 71–80)',
  90:  'Toetsles A2 — Blok 3 (les 81–90)',
  100: 'Toetsles A2 — Blok 4 (les 91–100)',
  110: 'Toetsles A2 — Blok 5 (les 101–110)',
  120: 'Toetsles A2 — Blok 6 (les 111–120)',
  130: 'Toetsles B1 — Blok 1 (les 121–130)',
  140: 'Toetsles B1 — Blok 2 (les 131–140)',
  150: 'Toetsles B1 — Blok 3 (les 141–150)',
  160: 'Toetsles B1 — Blok 4 (les 151–160)',
  170: 'Toetsles B1 — Blok 5 (les 161–170)',
  180: 'Toetsles B1 — Blok 6 (les 171–180)',
  190: 'Toetsles B1 — Blok 7 (les 181–190)',
  200: 'Toetsles B1 — Blok 8 (les 191–200)',
  210: 'Toetsles B1 — Blok 9 (les 201–210)',
  220: 'Toetsles B1 — Blok 10 (les 211–220)',
  230: 'Toetsles B1 — Blok 11 (les 221–230)',
  240: 'Toetsles B1 — Blok 12 (les 231–240)',
  250: 'Toetsles B1 — Blok 13 (les 241–250)',
  260: 'Toetsles B1 — Blok 14 (les 251–260)',
  270: 'Toetsles B1 — Blok 15 (les 261–270)',
  280: 'Toetsles B1 — Blok 16 (les 271–280)',
  290: 'Toetsles B1 — Blok 17 (les 281–290)',
  300: 'Toetsles B1 — Blok 18 (les 291–300)',
};

// Kleuren en bereiken per niveau (voor sectie-headers)
const LEVEL_COLORS = { A1: '#009246', A2: '#f5a623', B1: '#0A80C4' };
/** Lesbereik van een niveau, afgeleid uit het curriculum van de actieve taal (v1.48). */
function levelRange(level) {
  const ids = CURRICULUM.filter(l => l.level === level).map(l => l.id);
  return ids.length ? `lessen ${Math.min(...ids)}–${Math.max(...ids)}` : '';
}
/** Toetsles-punten die in het actieve curriculum bestaan (Spaans heeft er minder). */
function activeMilestonePoints() {
  const max = CURRICULUM.length ? Math.max(...CURRICULUM.map(l => l.id)) : 0;
  return MILESTONE_POINTS.filter(cp => cp <= max);
}

// ─── SEGMENT-HELPERS (Sprint 10) ─────────────────────────────────────────────
/** Segmentnummer van een les-id: 1=les1-10, 2=11-20, ..., 6=51-60 */
function getSegmentNum(lessonId) { return Math.ceil(lessonId / 10); }

/** Is segment segNum ontgrendeld? Segment 1 altijd; hogere segmenten na vorige milestone. */
function isSegmentUnlocked(segNum) {
  if (segNum <= 1) return true;
  const requiredMilestone = (segNum - 1) * 10;
  return isMilestonePassed(requiredMilestone);
}

/** Zijn alle lessen in segment segNum voltooid of overgeslagen? */
function isSegmentComplete(segNum) {
  const start = (segNum - 1) * 10 + 1;
  const end   = segNum * 10;
  const segLessons = CURRICULUM.filter(l => l.id >= start && l.id <= end);
  if (segLessons.length === 0) return false;
  return segLessons.every(l => isLessonCompleted(l.id) || isLessonSkipped(l.id));
}

/** Sprint 13: zijn alle lessen én alle milestones van een niveau afgerond? */
function isLevelComplete(level) {
  const levelLessons = CURRICULUM.filter(l => l.level === level);
  if (levelLessons.length === 0) return false;
  if (!levelLessons.every(l => isLessonCompleted(l.id) || isLessonSkipped(l.id))) return false;
  const segNums = [...new Set(levelLessons.map(l => getSegmentNum(l.id)))];
  return segNums.every(sn => isMilestonePassed(sn * 10));
}

// ─── DATA ────────────────────────────────────────────────────────────────────
let VOCAB = [];
let CURRICULUM = [];
let READINGS = [];   // v1.45: leesteksten per toetsles
let CHANGELOG = [];  // v1.47: wijzigingen per versie, nieuwste eerst

async function loadData() {
  const code = getLang().code;
  const [vocabRes, currRes, readRes, clRes] = await Promise.all([
    fetch(`./data/${code}/vocabulary.json`),
    fetch(`./data/${code}/curriculum.json`),
    fetch(`./data/${code}/readings.json`),
    fetch('./data/changelog.json')
  ]);
  VOCAB = await vocabRes.json();
  CURRICULUM = await currRes.json();
  READINGS = readRes.ok ? await readRes.json() : [];
  CHANGELOG = clRes.ok ? await clRes.json() : [];
}

function getWordById(id)    { return VOCAB.find(w => w.id === id); }
function getLessonById(id)  { return CURRICULUM.find(l => l.id === id); }
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ─── SESSIESTATUS ─────────────────────────────────────────────────────────────
let currentLesson   = null;
let isReviewMode    = false;
let isMilestoneMode = false;
let currentMilestone = null;
let exerciseQueue   = [];
let exerciseIndex   = 0;
let sessionXP       = 0;
let sessionCorrect  = 0;
let sessionTotal    = 0;
let sessionErrors   = [];  // { it, nl } — foutgemaakte woorden deze sessie
let exerciseHistory = [];  // Sprint 9: stack van { xp, correct } voor terug-knop
// Sprint 13: bijhouden welke afgeronde niveaus zijn uitgevouwen (reset bij app-reload)
const expandedLevels = new Set();

// Plaatsingstoets staat
let placementQuestions = [];
let placementIndex     = 0;
let placementScore     = 0;

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function $id(id)            { return document.getElementById(id); }
function getExContainer()   { return $id('exercise-container'); }
function getProgressBar()   { return $id('lesson-progress-bar'); }
function getProgressText()  { return $id('lesson-progress-text'); }
function getSessionXP()     { return $id('session-xp'); }
function getLessonTitle()   { return $id('lesson-title'); }
function getLevelBadge()    { return $id('lesson-level-badge'); }

// ─── ROUTER ──────────────────────────────────────────────────────────────────
/**
 * Sprint 12/16: bewaar waar de gebruiker in de les was (voortgang + oefenrij), zodat hij later verder kan.
 * v1.71: ook bij het sluiten of herladen van de pagina (bijwerken!). Voorheen ging dat verloren en kwam je
 * na een update terug in een les waarvan alle woorden al 'gezien' waren: een lege les die meteen klaar was.
 */
function savePartialNow() {
  if (!(currentLesson && !isMilestoneMode && !isReviewMode && exerciseIndex > 0
      && exerciseQueue.length > 0 && exerciseIndex < exerciseQueue.length)) return;
  if (!document.querySelector('#screen-lesson.active')) return;
  // Groepsoefeningen (koppelen, sorteren) zijn niet te bewaren en vallen weg: tel alleen wat overblijft
  const keep = item => item.type === 'intro' || item.type === 'grammar' || !!item.word;
  const index = exerciseQueue.slice(0, exerciseIndex).filter(keep).length;
  const pct = Math.round(exerciseIndex / exerciseQueue.length * 100);
  const serializedQ = exerciseQueue.filter(keep).map(item =>
    (item.type === 'intro' || item.type === 'grammar')
      ? { type: item.type, lessonId: currentLesson.id }
      : { type: item.type, wordId: item.word.id });
  savePartialLesson(currentLesson.id, pct, index, serializedQ);
}
window.addEventListener('pagehide', savePartialNow);

export function navigate(screen, data = {}) {
  stopSpeech();
  stopListening();

  savePartialNow();

  // v1.51: uitgestelde app-update toepassen zodra de gebruiker een les/toets verlaat
  if (window._vocadoUpdatePending && !['lesson', 'review', 'placement'].includes(screen)) {
    window.applyPendingUpdate?.();
    return;
  }

  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));

  const screenId = (screen === 'review') ? 'screen-lesson' : `screen-${screen}`;
  const el = document.getElementById(screenId);
  if (el) el.classList.add('active');

  // Bottom nav: settings, placement en lang zijn "overlay-schermen" zonder nav highlight
  const navScreen = (['review','lesson'].includes(screen))           ? 'home'
                  : (['settings','placement','lang','welcome'].includes(screen)) ? ''
                  : screen;  // 'home', 'stats', 'achievements', 'dictionary'
  const showNav = !['lesson', 'review', 'settings', 'placement', 'lang', 'welcome'].includes(screen);
  document.body.classList.toggle('show-nav', showNav);
  document.querySelectorAll('.nav-btn[data-screen]').forEach(b =>
    b.classList.toggle('active', navScreen !== '' && b.dataset.screen === navScreen)
  );

  if (screen === 'home') {
    renderHome();
    // Toon install-banner als gebruiker ≥ 1 les heeft voltooid (niet in standalone)
    if (!IS_STANDALONE) {
      const prog = getProgress();
      if ((prog.completedLessons?.length ?? 0) >= 1) {
        setTimeout(showInstallBanner, 600); // kleine vertraging na les-animatie
      }
    }
  }
  if (screen === 'lesson')       startLesson(data.lessonId);
  if (screen === 'review')       startReview();
  if (screen === 'stats')        renderStats();
  if (screen === 'achievements') renderAchievements();
  if (screen === 'settings')     renderSettings();
  if (screen === 'welcome')      renderWelcome();
  if (screen === 'lang')         renderLangScreen();
  if (screen === 'placement')    renderPlacement();
  if (screen === 'dictionary')   renderDictionary();
}

// ─── HOME ─────────────────────────────────────────────────────────────────────
function renderHome() {
  // v1.54: meetwaarden van de menubalk bewaren voor de schermdiagnose (op instellingen is de balk verborgen)
  setTimeout(() => {
    const r = $id('shared-nav')?.getBoundingClientRect(), l = document.querySelector('.nav-btn span')?.getBoundingClientRect();
    if (r && r.height) window._navDiag = { navTop: Math.round(r.top), navBottom: Math.round(r.bottom), labelBottom: Math.round(l?.bottom || 0) };
  }, 400);
  // Sprint 9.1: Eenmalige opruiming van datastatus-bugs
  cleanupSkippedCompleted();   // verwijder lessen die zowel completed als skipped zijn

  const prog     = getProgress();
  const streak   = getStreak();
  const accuracy = getAccuracy();

  // Sprint 9.1: Cursus-voortgangsbalk (vervangt XP/level balk op home)
  const totalLessons    = CURRICULUM.length;
  const completedCount  = (prog.completedLessons || []).length;
  const coursePct       = totalLessons > 0 ? Math.round(completedCount / totalLessons * 100) : 0;
  const cpLabel = $id('cp-label');
  const cpPct   = $id('cp-pct');
  const cpFill  = $id('cp-fill');
  if (cpLabel) cpLabel.textContent = `${completedCount} van ${totalLessons} lessen afgerond`;
  if (cpPct)   cpPct.textContent   = `${coursePct}%`;
  if (cpFill)  cpFill.style.width  = coursePct + '%';

  // v1.65: met een naam erbij als die is ingesteld ('🇮🇹 Hoi Jim · 3 dagen op rij 🔥')
  const who = getName() ? `Hoi ${getName()}` : getLang().name;
  $id('home-streak').textContent = streak === 0 ? `${getLang().flag} ${who} · Begin vandaag!` : `${getLang().flag} ${who} · ${streak} dag${streak !== 1 ? 'en' : ''} op rij 🔥`;
  // Sprint 12: quick-stats verwijderd van homescreen (verplaatst naar Voortgang)

  // ── Dagdoel-voortgang ──────────────────────────────────────────────────────
  const settings  = getSettings();
  const dagdoel   = settings.dagdoel || 30;
  const todayXP   = getTodayXP();
  const goalPct   = Math.min(100, Math.round(todayXP / dagdoel * 100));
  const goalDone  = todayXP >= dagdoel;
  const dgSection = $id('daily-goal-section');
  if (dgSection) {
    dgSection.innerHTML = `
      <div class="dg-row">
        <span class="dg-label">Dagdoel</span>
        <span class="dg-val">${todayXP} / ${dagdoel} XP${goalDone ? ' ✅' : ''}</span>
      </div>
      <div class="dg-track"><div class="dg-fill${goalDone ? ' done' : ''}" style="width:${goalPct}%"></div></div>
    `;
  }

  // ── Review-badge ───────────────────────────────────────────────────────────
  const dueIds    = getDueWordIds(VOCAB.map(w => w.id));
  const badge     = $id('review-badge');
  const reviewBtn = $id('review-btn');
  if (dueIds.length > 0) {
    badge.textContent = dueIds.length;
    badge.style.display = 'flex';
    reviewBtn.classList.add('has-due');
  } else {
    badge.style.display = 'none';
    reviewBtn.classList.remove('has-due');
  }

  // ── Soft-lock: aanbevolen volgende les (milestone-aware) ───────────────────
  // Sprint 11: auto-pass milestones in drie gevallen:
  // 1. Alle lessen overgeslagen (plaatsingstoets → A1 overslaan) → unblock hogere niveaus
  // 2. Voltooide lessen voorbij dit milestone (voortgang van vóór segment-locking, Sprint 10)
  // 3. 80%+ écht voltooid in blok en daarna nog lessen gedaan
  activeMilestonePoints().forEach(cp => {
    if (isMilestonePassed(cp)) return;
    const segStart   = cp - 9;
    const segLessons = CURRICULUM.filter(l => l.id >= segStart && l.id <= cp);
    if (segLessons.length === 0) return;
    const allSkipped         = segLessons.every(l => isLessonSkipped(l.id));
    const hasCompletedBeyond = CURRICULUM.some(l => l.id > cp && isLessonCompleted(l.id));
    const completedInBlock   = segLessons.filter(l => isLessonCompleted(l.id)).length;
    const lastCompleted      = CURRICULUM.reduce((max, l) => isLessonCompleted(l.id) ? Math.max(max, l.id) : max, 0);
    if (allSkipped || hasCompletedBeyond || (completedInBlock / segLessons.length >= 0.8 && lastCompleted > cp)) {
      if (allSkipped) skipMilestone(cp);
      else passMilestone(cp);
    }
  });

  // Sprint 10: eerste beschikbare milestone (segment volledig + ontgrendeld + niet gehaald)
  const firstAvailableMilestone = activeMilestonePoints().find(cp => {
    if (isMilestonePassed(cp)) return false;
    const segNum = getSegmentNum(cp);
    return isSegmentUnlocked(segNum) && isSegmentComplete(segNum);
  });

  // Aanbevolen les: eerste milestone of eerste openstaande les in ontgrendeld segment
  const firstUndoneLesson = CURRICULUM.find(l => {
    if (isLessonCompleted(l.id) || isLessonSkipped(l.id)) return false;
    return isSegmentUnlocked(getSegmentNum(l.id));
  });
  const nextRecommendedId = firstAvailableMilestone !== undefined
    ? null
    : (firstUndoneLesson ? firstUndoneLesson.id : null);

  // ── Lessenlijst — gegroepeerd per niveau ───────────────────────────────────
  const grid = $id('lesson-list');
  grid.innerHTML = '';

  const levels = [...new Set(CURRICULUM.map(l => l.level))];
  let globalFirstActiveLesson = null; // eerste actieve les over alle niveaus heen
  levels.forEach(level => {
    const levelLessons = CURRICULUM.filter(l => l.level === level);

    // Sprint 9: tweede en volgende secties krijgen visuele scheidingslijn bovenaan
    const isFirstLevel = levels.indexOf(level) === 0;

    // Sprint 13: volledig afgeronde niveaus → compacte banner; anders normale header
    let target; // grid (normaal) of content-div (compact banner)
    let header; // alleen voor actieve niveaus (voor ↓-knop)
    let hasDoneGroups = false;
    let firstActiveEl = null;

    if (isLevelComplete(level)) {
      const isExpanded = expandedLevels.has(level);
      const segNums13 = [...new Set(levelLessons.map(l => getSegmentNum(l.id)))].sort((a, b) => a - b);
      const banner = document.createElement('div');
      banner.className = 'level-complete-banner' + (isFirstLevel ? '' : ' level-sep');
      banner.innerHTML = `
        <span class="lcb-icon">✅</span>
        <span class="lcb-name">${level} ${getLang().name}</span>
        <span class="lcb-stats">${levelLessons.length} lessen · ${segNums13.length} toetsen</span>
        <span class="lcb-arrow">${isExpanded ? '▾' : '▸'}</span>
      `;
      const content = document.createElement('div');
      content.className = 'level-complete-content' + (isExpanded ? ' open' : '');
      banner.addEventListener('click', () => {
        const open = content.classList.toggle('open');
        banner.querySelector('.lcb-arrow').textContent = open ? '▾' : '▸';
        if (open) expandedLevels.add(level); else expandedLevels.delete(level);
      });
      grid.appendChild(banner);
      grid.appendChild(content);
      target = content;
    } else {
      // ─ Sectie-header met niveau-kleur ────────────────────────────────────
      header = document.createElement('div');
      header.className = 'section-label section-label-list level-section-header' + (isFirstLevel ? '' : ' level-sep');
      header.style.borderLeftColor = LEVEL_COLORS[level] || 'var(--accent)';
      header.innerHTML = `<span class="level-header-name" style="color:${LEVEL_COLORS[level] || 'var(--accent)'}">${level}</span> ${getLang().name} <span class="level-header-range">${levelRange(level)}</span>`;
      grid.appendChild(header);
      target = grid;
    }

    // ─ Sprint 11/12: per segment renderen — segmenttitel + done-group + lessen + milestone inline ─
    const segNums = [...new Set(levelLessons.map(l => getSegmentNum(l.id)))].sort((a, b) => a - b);
    segNums.forEach(segNum => {
      const segStart    = (segNum - 1) * 10 + 1;
      const segEnd      = segNum * 10;
      const segLessons  = levelLessons.filter(l => l.id >= segStart && l.id <= segEnd);
      const cp          = segEnd;   // milestone-ID voor dit segment (10, 20, 30…)
      const segUnlocked  = isSegmentUnlocked(segNum);
      const milestonePassed = isMilestonePassed(cp);

      const doneLessons   = segLessons.filter(l => isLessonCompleted(l.id) || isLessonSkipped(l.id));
      const activeLessons = segLessons.filter(l => !isLessonCompleted(l.id) && !isLessonSkipped(l.id));
      const segComplete   = activeLessons.length === 0;

      // Sprint 12 Item 1: waren alle lessen in dit segment overgeslagen?
      const allSegSkipped = doneLessons.length > 0 && doneLessons.every(l => isLessonSkipped(l.id));

      // Sprint 12 Item 2: segmenttitel ("Deel 1", "Deel 2") boven elk segment
      const localSegIndex = segNums.indexOf(segNum);
      const segHeader = document.createElement('div');
      segHeader.className = 'segment-header';
      segHeader.textContent = `Deel ${localSegIndex + 1}`;
      target.appendChild(segHeader);

      // ── Done-group voor voltooide/overgeslagen lessen in dit segment ───────
      if (doneLessons.length > 0) {
        hasDoneGroups = true;
        const doneCount = doneLessons.filter(l => isLessonCompleted(l.id)).length;
        const skipCount = doneLessons.filter(l => isLessonSkipped(l.id)).length;
        let toggleParts = [];
        if (doneCount > 0) toggleParts.push(`✓ ${doneCount} voltooid`);
        if (skipCount > 0) toggleParts.push(`↷ ${skipCount} overgeslagen`);
        // Sprint 12 Item 1: toon "overgeslagen" i.p.v. "gehaald" als alle lessen overgeslagen zijn
        if (milestonePassed) toggleParts.push((isMilestoneSkipped(cp) || allSegSkipped) ? '↷ toetsles overgeslagen' : '🎖️ toetsles gehaald');

        const toggle = document.createElement('div');
        toggle.className = 'done-group-toggle';
        toggle.innerHTML = `<span class="done-group-text">${toggleParts.join(' · ')}</span><span class="done-group-arrow">▸</span>`;

        const doneContainer = document.createElement('div');
        doneContainer.className = 'done-group-container';

        doneLessons.forEach(lesson => {
          const completed = isLessonCompleted(lesson.id);
          const skipped   = isLessonSkipped(lesson.id);
          const card = document.createElement('div');
          card.className = ['lesson-card', completed ? 'done' : '', skipped ? 'skipped' : ''].filter(Boolean).join(' ');
          card.innerHTML = `
            <div class="lesson-num">${completed ? '✓' : '↷'}</div>
            <div class="lesson-card-mid">
              <div class="lesson-emoji-title">
                <span class="lesson-emoji">${lesson.emoji}</span>
                <span class="lesson-title">${lesson.title}</span>
                ${skipped ? '<span class="lesson-skip-badge">Overgeslagen</span>' : ''}
              </div>
              <div class="lesson-meta">${lesson.level} · ${lesson.words.length} woorden</div>
            </div>
            <div class="lesson-card-right"><div class="lesson-pct">${completed ? '✓' : ''}</div></div>
          `;
          card.addEventListener('click', () => navigate('lesson', { lessonId: lesson.id }));
          doneContainer.appendChild(card);
        });

        // Gehaalde milestone BINNEN done-group (herhaling mogelijk)
        if (milestonePassed) {
          const mCard = document.createElement('div');
          mCard.className = 'milestone-card passed';
          mCard.style.cursor = 'pointer';
          // Sprint 14: badge en subtekst afhankelijk van skipMilestone of allSegSkipped
          const msOvergeslagen = isMilestoneSkipped(cp) || allSegSkipped;
          const badgeClass = msOvergeslagen ? 'overgeslagen' : 'passed';
          const badgeText  = msOvergeslagen ? 'Overgeslagen ↷' : 'Gehaald ✓';
          const subText    = msOvergeslagen
            ? 'Overgeslagen via plaatsingstoets · tikken om alsnog te doen'
            : 'Toetsles · tikken om opnieuw te doen';
          mCard.innerHTML = `
            <div class="milestone-icon">${msOvergeslagen ? '↷' : '🎖️'}</div>
            <div class="milestone-mid">
              <div class="milestone-title">${MILESTONE_NAMES[cp] || `Toetsles ${cp}`}</div>
              <div class="milestone-sub">${subText}</div>
            </div>
            <div class="milestone-right"><span class="milestone-badge ${badgeClass}">${badgeText}</span></div>
          `;
          mCard.addEventListener('click', () => startMilestoneQuiz(cp));
          doneContainer.appendChild(mCard);
        }

        toggle.addEventListener('click', () => {
          const isOpen = doneContainer.classList.toggle('open');
          toggle.querySelector('.done-group-arrow').textContent = isOpen ? '▾' : '▸';
        });
        target.appendChild(toggle);
        target.appendChild(doneContainer);
      }

      // ── Openstaande lessen in dit segment ────────────────────────────────────
      activeLessons.forEach(lesson => {
        const isLocked  = !segUnlocked;
        const isNext    = !isLocked && lesson.id === nextRecommendedId;
        // Sprint 12 Item 5: gebruik opgeslagen gedeeltelijke voortgang indien beschikbaar
        const partialData = getPartialLesson(lesson.id);
        const hasPartial  = partialData !== null;
        // Nieuw formaat: object met .pct; oud formaat: getal (backward-compat)
        const partialPct  = hasPartial ? (typeof partialData === 'object' ? partialData.pct : partialData) : null;
        const pct         = partialPct ?? getLearnedPercent(lesson.words);
        const card = document.createElement('div');
        card.className = ['lesson-card', isNext ? 'recommended' : '', isLocked ? 'locked' : ''].filter(Boolean).join(' ');
        card.innerHTML = `
          <div class="lesson-num">${isLocked ? '🔒' : lesson.id}</div>
          <div class="lesson-card-mid">
            <div class="lesson-emoji-title">
              <span class="lesson-emoji">${lesson.emoji}</span>
              <span class="lesson-title">${lesson.title}</span>
              ${isNext && !hasPartial ? '<span class="lesson-next-badge">Aanbevolen</span>' : ''}
              ${hasPartial && !isLocked ? '<span class="lesson-inprogress-badge">In voortgang</span>' : ''}
            </div>
            <div class="lesson-meta">${lesson.level} · ${lesson.words.length} woorden</div>
            <div class="lesson-bar-wrap"><div class="lesson-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="lesson-card-right"><div class="lesson-pct">${isLocked ? '–' : pct + '%'}</div></div>
        `;
        if (isLocked) {
          const reqMilestone = (segNum - 1) * 10;
          card.addEventListener('click', () => showToast(`Haal eerst de toetsles na les ${reqMilestone} 🎯`));
        } else {
          card.addEventListener('click', () => navigate('lesson', { lessonId: lesson.id }));
        }
        // Sprint 13: bijhoud eerste actieve (niet-locked) les voor ↓-knop en doorgaan-kaart
        if (!firstActiveEl && !isLocked) {
          firstActiveEl = card;
          if (!globalFirstActiveLesson) globalFirstActiveLesson = lesson;
        }
        target.appendChild(card);
      });

      // Sprint 12 Item 3: milestone altijd tonen (ook voor locked/onvoltooide segmenten)
      if (!milestonePassed) {
        const isNext        = firstAvailableMilestone === cp;
        const allSkipped    = doneLessons.length > 0 && doneLessons.every(l => isLessonSkipped(l.id));
        const noneCompleted = doneLessons.length > 0 && doneLessons.every(l => !isLessonCompleted(l.id));

        let subText, iconEl, cardOpacity, isClickable;
        if (!segUnlocked) {
          // Toekomstig locked segment
          subText      = 'Beschikbaar na de vorige toets';
          iconEl       = '🔒';
          cardOpacity  = '0.45';
          isClickable  = false;
        } else if (!segComplete) {
          // Segment ontgrendeld maar nog niet volledig gedaan
          const remaining = activeLessons.length;
          subText      = `Nog ${remaining} les${remaining !== 1 ? 'sen' : ''} te gaan in dit deel`;
          iconEl       = '📋';
          cardOpacity  = '0.65';
          isClickable  = false;
        } else {
          // Segment volledig — klaar voor toets
          subText      = (allSkipped && noneCompleted)
            ? '⚠️ Lessen overgeslagen — toets vereist!'
            : '20 vragen · Minimaal 70% om te slagen';
          iconEl       = '📋';
          cardOpacity  = null;
          isClickable  = true;
        }

        const mCard = document.createElement('div');
        mCard.className = `milestone-card${isNext ? ' recommended' : ''}`;
        if (cardOpacity) { mCard.style.opacity = cardOpacity; mCard.style.cursor = 'default'; }
        mCard.innerHTML = `
          <div class="milestone-icon">${iconEl}</div>
          <div class="milestone-mid">
            <div class="milestone-title">${MILESTONE_NAMES[cp] || `Toetsles ${cp}`}</div>
            <div class="milestone-sub">${subText}</div>
          </div>
          <div class="milestone-right">
            ${isNext && isClickable ? '<span class="milestone-badge aanbevolen">Nu doen</span>' : ''}
            ${(allSkipped && noneCompleted && isClickable) ? '<span class="milestone-badge skipped-req">Vereist ⚠️</span>' : ''}
          </div>
        `;
        if (isClickable) {
          mCard.addEventListener('click', () => startMilestoneQuiz(cp));
          // Sprint 13: clickbare milestone telt ook als eerste actieve element
          if (!firstActiveEl) firstActiveEl = mCard;
        }
        target.appendChild(mCard);
      }
    });

  });
  // Sticky "Doorgaan"-kaart — toont de eerste actieve les of milestone over alle niveaus
  const continueContainer = $id('continue-card-container');
  if (continueContainer) {
    if (firstAvailableMilestone !== undefined) {
      // Volgende stap is een toetsles
      const mName = MILESTONE_NAMES[firstAvailableMilestone] || `Toetsles ${firstAvailableMilestone}`;
      continueContainer.style.display = '';
      continueContainer.innerHTML = `
        <div class="continue-card" id="continue-card">
          <span class="continue-card-emoji">📋</span>
          <div class="continue-card-info">
            <div class="continue-card-title">${mName}</div>
            <div class="continue-card-sub">20 vragen · Minimaal 70%</div>
          </div>
          <button class="continue-card-btn">Nu doen →</button>
        </div>`;
      $id('continue-card').addEventListener('click', () => startMilestoneQuiz(firstAvailableMilestone));
    } else if (globalFirstActiveLesson) {
      continueContainer.style.display = '';
      continueContainer.innerHTML = `
        <div class="continue-card" id="continue-card">
          <span class="continue-card-emoji">${globalFirstActiveLesson.emoji}</span>
          <div class="continue-card-info">
            <div class="continue-card-title">${globalFirstActiveLesson.title}</div>
            <div class="continue-card-sub">Les ${globalFirstActiveLesson.id} · ${globalFirstActiveLesson.level}</div>
          </div>
          <button class="continue-card-btn">Doorgaan →</button>
        </div>`;
      $id('continue-card').addEventListener('click', () => navigate('lesson', { lessonId: globalFirstActiveLesson.id }));
    } else {
      continueContainer.style.display = 'none';
    }
  }

  // v1.64: maatje op het homescherm (speelse modus)
  const firstBuddy = isPlayful() && !settings.playfulIntroSeen;
  renderBuddy({
    streak, dueCount: dueIds.length, goalDone, langName: getLang().name, firstTime: firstBuddy,
    nextTitle: document.querySelector('#continue-card .continue-card-title')?.textContent || '',
  });
  if (firstBuddy) saveSettings({ playfulIntroSeen: true });
  maybeAskName();
}

// ─── LES ──────────────────────────────────────────────────────────────────────
function startLesson(lessonId) {
  isReviewMode  = false;
  currentLesson = getLessonById(lessonId);
  if (!currentLesson) { navigate('home'); return; }

  getLessonTitle().textContent = `${currentLesson.emoji} ${currentLesson.title}`;
  getLevelBadge().textContent  = currentLesson.level;
  getSessionXP().textContent   = '+0 XP';

  // Voltooide les: toon eerst recap-scherm
  if (isLessonCompleted(currentLesson.id)) {
    const prog = getProgress();
    const earnedXP = (prog.lessonXP || {})[currentLesson.id] || 0;
    const lessonWords = currentLesson.words.map(getWordById).filter(Boolean);
    const learnedCount = lessonWords.filter(w => isWordLearned(w.id)).length;

    getProgressBar().style.width = '100%';
    getProgressText().textContent = '';
    getExContainer().innerHTML = `
      <div class="lesson-complete">
        <div class="lc-emoji">✅</div>
        <div class="lc-title">${currentLesson.emoji} ${currentLesson.title}</div>
        <div class="lc-stats">
          <div class="lc-stat"><div class="lc-stat-val">${earnedXP}</div><div class="lc-stat-label">XP verdiend</div></div>
          <div class="lc-stat"><div class="lc-stat-val">${learnedCount}/${lessonWords.length}</div><div class="lc-stat-label">Geleerd</div></div>
          <div class="lc-stat"><div class="lc-stat-val">${currentLesson.level}</div><div class="lc-stat-label">Niveau</div></div>
        </div>
        <div class="lc-grammar-recap">
          <div class="lc-grammar-title">📖 ${currentLesson.grammar.title}</div>
          <div class="lc-grammar-body">${currentLesson.grammar.body}</div>
        </div>
        <button class="lc-btn primary" id="lc-redo">🔄 Opnieuw doen</button>
        <button class="lc-btn secondary" id="lc-home">↩ Terug naar home</button>
      </div>
    `;
    $id('lc-redo').addEventListener('click', () => beginLesson(lessonId, true));
    $id('lc-home').addEventListener('click', () => navigate('home'));
    return;
  }

  // Sprint 14/16: gedeeltelijk gemaakte les — bied keuze aan
  const partial = getPartialLesson(lessonId);
  if (partial !== null) {
    // Backward-compat: oud formaat was een getal, clear en begin opnieuw
    if (typeof partial !== 'object' || !partial.queue) {
      clearPartialLesson(lessonId);
      beginLesson(lessonId);
      return;
    }
    showLessonResumeChoice(lessonId, partial);
    return;
  }

  beginLesson(lessonId);
}

function showLessonResumeChoice(lessonId, partial) {
  // Geen navigate() hier — we zijn al op het les-scherm (aangeroepen vanuit startLesson).
  // navigate() zou startLesson() opnieuw aanroepen → oneindige recursie → blanco scherm.
  const pct = partial.pct;
  getProgressBar().style.width = `${pct}%`;
  getExContainer().innerHTML = `
    <div class="lesson-resume">
      <div class="lr-emoji">📖</div>
      <div class="lr-title">Les in voortgang</div>
      <div class="lr-pct">${pct}% voltooid in vorige sessie</div>
      <button class="lc-btn primary" id="lr-continue">▶ Ga verder</button>
      <button class="lc-btn secondary" id="lr-restart">↩ Begin opnieuw</button>
    </div>
  `;
  $id('lr-continue').addEventListener('click', () => {
    clearPartialLesson(lessonId);
    resumeLesson(lessonId, partial);
  });
  $id('lr-restart').addEventListener('click', () => {
    clearPartialLesson(lessonId);
    beginLesson(lessonId, true);
  });
}

function resumeLesson(lessonId, partial) {
  resetCombo(); resetFxStreak();   // 'op rij'-tellers van mascotte en geluid
  currentLesson   = getLessonById(lessonId);
  isMilestoneMode = false;
  isReviewMode    = false;
  sessionXP = 0; sessionCorrect = 0; sessionTotal = 0; sessionErrors = []; exerciseHistory = [];

  const lessonWords = currentLesson.words.map(getWordById).filter(Boolean);

  // Herstel de exacte queue vanuit geserialiseerde items
  exerciseQueue = partial.queue.map(item => {
    if (item.type === 'intro')    return { type: 'intro', lesson: currentLesson, words: lessonWords };
    if (item.type === 'grammar')  return { type: 'grammar', grammarNote: currentLesson.grammar };
    const word = getWordById(item.wordId);
    if (!word) return null;
    // v1.75: de nazeg-oefeningen van v1.74 bestaan niet meer; een bewaarde les kan ze nog bevatten
    const type = item.type === 'say-word' ? 'type' : item.type === 'say-sentence' ? ((word.ex || '').split(/\s+/).length >= 3 ? 'word-order' : 'type') : item.type;
    return { type, word };
  }).filter(Boolean);

  // v1.71: een bewaarde rij waar bijna niets meer in zit is onbruikbaar: begin de les dan gewoon opnieuw
  if (exerciseQueue.filter(e => e.word).length < 3) { beginLesson(lessonId, !isLessonCompleted(lessonId)); return; }

  // Herstel index (klamp tot geldige grens)
  exerciseIndex = Math.min(partial.index, exerciseQueue.length - 1);

  getLessonTitle().textContent = `${currentLesson.emoji} ${currentLesson.title}`;
  getLevelBadge().textContent  = currentLesson.level;
  getSessionXP().textContent   = '+0 XP';
  getProgressBar().style.width = `${partial.pct}%`;
  const backBtn = $id('ex-back-btn');
  if (backBtn) { backBtn.style.display = 'none'; backBtn.onclick = goBack; }
  updateStreak();
  renderExercise();
}

function beginLesson(lessonId, forceAll = false) {
  resetCombo(); resetFxStreak();   // 'op rij'-tellers van mascotte en geluid
  currentLesson   = getLessonById(lessonId);
  isMilestoneMode = false;
  isReviewMode    = false;
  sessionXP = 0; sessionCorrect = 0; sessionTotal = 0; sessionErrors = []; exerciseHistory = [];

  const lessonWords = currentLesson.words.map(getWordById).filter(Boolean);
  // v1.71: een les die nog niet is afgerond krijgt altijd alle woorden. Anders levert een eerder afgebroken
  // poging (woorden al 'gezien', maar nog niet aan herhaling toe) een lege les op die meteen 'klaar' is.
  if (!isLessonCompleted(lessonId)) forceAll = true;
  // forceAll=true (opnieuw doen): negeer SRS, alle woorden als nieuw behandelen
  const newWords    = forceAll ? lessonWords : lessonWords.filter(w => !isWordSeen(w.id));
  const reviewWords = forceAll ? []          : lessonWords.filter(w => isWordSeen(w.id) && isWordDue(w.id));

  exerciseQueue = buildExerciseQueue(newWords, reviewWords, VOCAB);
  const grammarSlot = Math.min(3, exerciseQueue.length);
  exerciseQueue.splice(grammarSlot, 0, { type: 'grammar', grammarNote: currentLesson.grammar });
  exerciseQueue.unshift({ type: 'intro', lesson: currentLesson, words: lessonWords });
  exerciseIndex = 0;

  getLessonTitle().textContent = `${currentLesson.emoji} ${currentLesson.title}`;
  getLevelBadge().textContent  = currentLesson.level;
  getSessionXP().textContent   = '+0 XP';
  getProgressBar().style.width = '0%';
  // Sprint 9: terug-knop verbergen bij start
  const backBtn = $id('ex-back-btn');
  if (backBtn) { backBtn.style.display = 'none'; backBtn.onclick = goBack; }
  updateStreak();
  renderExercise();
}

// ─── REVIEW ───────────────────────────────────────────────────────────────────
function startReview() {
  resetCombo(); resetFxStreak();   // 'op rij'-tellers van mascotte en geluid
  isReviewMode  = true;
  currentLesson = null;
  sessionXP = 0; sessionCorrect = 0; sessionTotal = 0; sessionErrors = []; exerciseHistory = [];

  const allDueIds = getDueWordIds(VOCAB.map(w => w.id));
  const dueWords  = allDueIds.map(getWordById).filter(Boolean).slice(0, 20);

  // Overflow-woorden (>20) snoezen naar morgen zodat de badge na afloop leeg is
  const reviewedIds = new Set(dueWords.map(w => w.id));
  allDueIds.forEach(id => { if (!reviewedIds.has(id)) snoozeWordUntilTomorrow(id); });

  getLessonTitle().textContent  = '🔄 Dagelijkse herhaling';
  getLevelBadge().textContent   = `${dueWords.length} woorden`;
  getSessionXP().textContent    = '+0 XP';
  getProgressBar().style.width  = '0%';
  getProgressText().textContent = '0/0';

  if (dueWords.length === 0) {
    getExContainer().innerHTML = `
      <div class="empty-state">
        <div style="font-size:56px">🎉</div>
        <div class="empty-title">Niets te herhalen!</div>
        <div class="empty-sub">Alle woorden zijn up-to-date.<br>Kom morgen terug voor nieuwe herhaling.</div>
        <button class="lc-btn primary" style="margin-top:20px" onclick="window.app.navigate('home')">Terug naar home</button>
      </div>
    `;
    return;
  }

  sessionXP = 0; sessionCorrect = 0; sessionTotal = 0; exerciseHistory = [];
  exerciseQueue = buildExerciseQueue([], dueWords, VOCAB);
  exerciseIndex = 0;
  renderExercise();
}

// ─── FOUTEN HERHALEN ──────────────────────────────────────────────────────────
function startErrorRetry() {
  resetCombo(); resetFxStreak();   // 'op rij'-tellers van mascotte en geluid
  const errorWords = sessionErrors
    .map(e => VOCAB.find(w => w.it === e.it))
    .filter(Boolean);
  if (errorWords.length === 0) return;

  isReviewMode  = true;
  currentLesson = null;
  sessionXP = 0; sessionCorrect = 0; sessionTotal = 0; sessionErrors = []; exerciseHistory = [];

  getLessonTitle().textContent  = '🔁 Foute woorden oefenen';
  getLevelBadge().textContent   = `${errorWords.length} woorden`;
  getSessionXP().textContent    = '+0 XP';
  getProgressBar().style.width  = '0%';
  getProgressText().textContent = '0/0';

  exerciseQueue = buildExerciseQueue([], errorWords, VOCAB);
  exerciseIndex = 0;

  const backBtn = $id('ex-back-btn');
  if (backBtn) { backBtn.style.display = 'none'; backBtn.onclick = goBack; }

  renderExercise();
}

// ─── OEFENING RENDEREN ────────────────────────────────────────────────────────
function updateProgress() {
  const total = exerciseQueue.length;
  const pct   = total > 0 ? Math.round(exerciseIndex / total * 100) : 0;
  getProgressBar().style.width  = pct + '%';
  getProgressText().textContent = `${exerciseIndex}/${total}`;
  setRunner(pct);   // v1.64: mascotte loopt mee op de balk (speelse modus)
  // Toon terug-knop zodra er een vorige oefening is
  const backBtn = $id('ex-back-btn');
  if (backBtn) backBtn.style.display = exerciseIndex > 0 ? 'flex' : 'none';
}

function renderLockedExercise(entry) {
  updateProgress();
  const container = getExContainer();
  container.innerHTML = '';
  container.classList.remove('slide-in');
  void container.offsetWidth;
  container.classList.add('slide-in');

  const exercise = exerciseQueue[exerciseIndex];
  const wordLine = exercise?.word
    ? `<div class="locked-word">${exercise.word.it}</div>`
    : '';
  const badge = entry.wasWrong
    ? '<span class="locked-badge locked-wrong">✗ Fout</span>'
    : '<span class="locked-badge locked-correct">✓ Correct</span>';

  container.innerHTML = `
    <div class="locked-exercise-card">
      ${badge}
      ${wordLine}
      <div class="locked-hint">Je hebt deze vraag al beantwoord</div>
      <button class="lc-btn" id="locked-next-btn">Volgende →</button>
    </div>`;
  $id('locked-next-btn').addEventListener('click', () => {
    exerciseIndex++;
    renderExercise();
  });
}

function renderExercise() {
  if (exerciseIndex >= exerciseQueue.length) {
    if (isMilestoneMode) {
      const acc = sessionTotal > 0 ? Math.round(sessionCorrect / sessionTotal * 100) : 100;
      showMilestoneComplete(currentMilestone, acc, sessionXP);
    } else if (isReviewMode) {
      showReviewComplete();
    } else {
      showLessonComplete();
    }
    return;
  }

  // Eerder beantwoorde oefening (teruggenavigeerd): toon vergrendelde weergave
  if (exerciseIndex < exerciseHistory.length) {
    renderLockedExercise(exerciseHistory[exerciseIndex]);
    return;
  }

  updateProgress();
  const exercise  = exerciseQueue[exerciseIndex];
  const container = getExContainer();
  container.innerHTML = '';
  container.classList.remove('slide-in');
  void container.offsetWidth;
  container.classList.add('slide-in');
  getSessionXP().textContent = `+${sessionXP} XP`;

  if      (exercise.type === 'intro')           renderLessonIntro(exercise, container, onDone);
  else if (exercise.type === 'flashcard')       renderFlashcard(exercise, container, onDone);
  else if (exercise.type === 'multiple-choice') renderMultipleChoice(exercise, container, VOCAB, onDone);
  else if (exercise.type === 'listen-choose')   renderListenChoose(exercise, container, VOCAB, onDone);
  else if (exercise.type === 'listen-type')     renderListenType(exercise, container, onDone);
  else if (exercise.type === 'type')            renderTypeExercise(exercise, container, onDone);
  else if (exercise.type === 'word-order')      renderWordOrder(exercise, container, onDone);
  else if (exercise.type === 'sentence-choice')  renderSentenceChoice(exercise, container, VOCAB, onDone);
  else if (exercise.type === 'fill-in-blank-mc') renderFillBlankMC(exercise, container, VOCAB, onDone);
  else if (exercise.type === 'fill-in-blank-type') renderFillBlankType(exercise, container, onDone);
  else if (exercise.type === 'matching')            renderMatching(exercise, container, onDone);
  else if (exercise.type === 'find-error')          renderFindError(exercise, container, VOCAB, onDone);
  else if (exercise.type === 'sentence-dictation')  renderSentenceDictation(exercise, container, onDone);
  else if (exercise.type === 'category-sort')       renderCategorySort(exercise, container, onDone);
  else if (exercise.type === 'conjugation')         renderConjugation(exercise, container, onDone);
  else if (exercise.type === 'reading')             renderReading(exercise, container, onDone);
  else if (exercise.type.startsWith('speak-'))      renderSpeak(exercise, container, onDone);
  else if (exercise.type === 'grammar')             renderGrammarCard(exercise.grammarNote, container, onDone);
}

function onDone(result) {
  const xpEarned   = result.xp || 0;
  const isMetaCard = result.result === 'grammar' || result.result === 'intro';
  sessionXP += xpEarned;

  if (!isMetaCard) {
    sessionTotal++;
    const wasCorrect = result.result === 'correct';
    if (wasCorrect) {
      sessionCorrect++;
    } else if (result.result === 'wrong' && result.word) {
      // Foutgemaakte woorden bijhouden (max 10, uniek)
      const already = sessionErrors.some(e => e.it === result.word.it);
      if (!already && sessionErrors.length < 10) {
        sessionErrors.push({ it: result.word.it, nl: result.word.nl });
      }
    }
    exerciseHistory.push({
      xp: xpEarned, correct: wasCorrect,
      wasWrong: result.result === 'wrong',
      wordIt: result.word?.it ?? null, isMeta: false
    });
  } else {
    // Meta-kaarten (intro/grammar) ook opslaan zodat history.length synchroon blijft met exerciseIndex
    exerciseHistory.push({ xp: 0, correct: true, wasWrong: false, wordIt: null, isMeta: true });
  }

  exerciseIndex++;
  getSessionXP().textContent = `+${sessionXP} XP`;
  if (xpEarned > 0) { const pill = getSessionXP(); pill.classList.remove('xp-bump'); void pill.offsetWidth; pill.classList.add('xp-bump'); }
  setTimeout(renderExercise, isMetaCard ? 0 : 250);
}

/**
 * Microfoontest (proef, na v1.75): kan dit toestel de app laten opnemen? Staat los van de spraakherkenning
 * (speech.js) en roept die nooit aan. Vier seconden opnemen, geluidssterkte meten, terug laten horen.
 * Elke stap heeft een tijdklok en de microfoon wordt altijd weer losgelaten, ook bij een fout.
 * Doel: weten of de app op het beginscherm van de iPhone van Jim de microfoon krijgt, vóór we iets bouwen.
 */
function runMicTest() {
  const out = $id('mic-out'), btn = $id('mic-btn'), player = $id('mic-player');
  if (!out || !btn || btn.dataset.busy) return;
  btn.dataset.busy = '1';
  const lines = [];
  const say = t => { lines.push(t); out.textContent = lines.join('\n'); out.style.display = ''; };
  let stream = null, ctx = null, levelIv = null, closed = false;
  const timers = [];
  const cleanup = () => {
    if (closed) return; closed = true;
    timers.forEach(clearTimeout); clearInterval(levelIv);
    try { stream?.getTracks().forEach(t => t.stop()); } catch (e) { /* al gestopt */ }
    try { ctx?.close(); } catch (e) { /* al dicht */ }
    delete btn.dataset.busy; btn.textContent = 'Test de microfoon';
  };
  if (player) { player.pause(); player.style.display = 'none'; }
  const standalone = navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
  const hasGUM = !!navigator.mediaDevices?.getUserMedia, hasRec = typeof MediaRecorder !== 'undefined';
  say(`app op beginscherm: ${standalone ? 'ja' : 'nee'}`);
  say(`microfoon opvragen kan: ${hasGUM ? 'ja' : 'NEE'} · opnemen kan: ${hasRec ? 'ja' : 'NEE'}`);
  if (!hasGUM) { say('✗ Dit toestel geeft de app geen toegang tot de microfoon.'); cleanup(); return; }
  // de geluidsmeter moet tijdens de tik worden aangemaakt, anders weigert iOS hem
  const AC = window.AudioContext || window.webkitAudioContext;
  try { ctx = AC ? new AC() : null; } catch (e) { ctx = null; }
  btn.textContent = 'Bezig…';
  say('1. Toestemming vragen…');
  let settled = false;
  timers.push(setTimeout(() => {
    if (settled) return; settled = true;
    say('✗ Na 20 seconden geen antwoord op de vraag om toestemming.'); cleanup();
  }, 20000));
  navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
    if (settled) { s.getTracks().forEach(t => t.stop()); return; }   // te laat: meteen weer loslaten
    settled = true; stream = s;
    const tr = s.getAudioTracks()[0];
    say(`✓ Microfoon open: ${tr?.label || 'zonder naam'}${tr?.muted ? ' (gedempt)' : ''}`);
    let peak = 0;
    if (ctx) {
      try {
        ctx.resume?.();
        const analyser = ctx.createAnalyser(); analyser.fftSize = 1024;
        ctx.createMediaStreamSource(s).connect(analyser);
        const buf = new Uint8Array(analyser.fftSize);
        levelIv = setInterval(() => {
          analyser.getByteTimeDomainData(buf);
          for (let i = 0; i < buf.length; i++) peak = Math.max(peak, Math.abs(buf[i] - 128));
        }, 100);
      } catch (e) { say(`(geluidsmeter lukt niet: ${e.name})`); }
    }
    let rec = null; const chunks = [];
    if (hasRec) {
      try {
        rec = new MediaRecorder(s);
        rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onerror = e => say(`✗ Fout tijdens opnemen: ${e.error?.name || 'onbekend'}`);
        rec.start();
      } catch (e) { say(`✗ Opnemen start niet: ${e.name}`); rec = null; }
    }
    say('2. Zeg nu iets, vier seconden lang…');
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      const level = Math.round(peak / 128 * 100);
      const size = chunks.reduce((n, c) => n + c.size, 0);
      say(`geluidssterkte: ${ctx ? level + '%' : 'niet gemeten'} · opname: ${size ? Math.round(size / 1024) + ' kB ' + (rec?.mimeType || '') : 'leeg'}`);
      if (size && player) {
        try {
          player.src = URL.createObjectURL(new Blob(chunks, { type: rec?.mimeType || chunks[0].type || 'audio/mp4' }));
          player.style.display = '';
          say('3. Tik hieronder op afspelen. Hoor je jezelf terug?');
        } catch (e) { say(`✗ Afspelen lukt niet: ${e.name}`); }
      }
      say(!size ? '✗ Uitslag: er is niets opgenomen.'
        : ctx && level < 3 ? '✗ Uitslag: er is opgenomen, maar het was stil. De microfoon geeft geen geluid door.'
        : '✓ Uitslag: er is geluid opgenomen. Sluit de app nu helemaal af, open hem opnieuw en doe de test nog één keer.');
      cleanup();
    };
    timers.push(setTimeout(() => {
      if (rec && rec.state !== 'inactive') {
        rec.onstop = finish;
        try { rec.stop(); } catch (e) { /* al gestopt */ }
        setTimeout(finish, 2000);   // komt er geen 'gestopt', dan zelf afronden
      } else finish();
    }, 4000));
  }).catch(e => {
    if (settled) return; settled = true;
    say(`✗ Geen microfoon: ${e.name}${e.message ? ' (' + String(e.message).slice(0, 80) + ')' : ''}`);
    cleanup();
  });
}

// Ga één oefening terug — antwoord blijft bewaard (vergrendelde weergave)
function goBack() {
  stopListening();        // een lopende spreekoefening mag niet doorlopen op een kaart die uit beeld is
  cancelAdvanceTimer();   // stop pending auto-advance zodat de timer niet achteraf afvuurt
  if (exerciseIndex === 0) return;
  exerciseIndex--;
  // Sla meta-kaarten (intro/grammar) over — die hebben geen antwoord om te vergrendelen
  while (exerciseIndex > 0 && exerciseHistory[exerciseIndex]?.isMeta) exerciseIndex--;
  renderExercise();
}

// ─── LES AFGEROND ─────────────────────────────────────────────────────────────
function showLessonComplete() {
  const accuracy = sessionTotal > 0 ? Math.round(sessionCorrect / sessionTotal * 100) : 100;
  const { emoji, medal } = resultMedal(accuracy);

  completeLesson(currentLesson.id, sessionXP);
  clearPartialLesson(currentLesson.id);  // Sprint 12: wis gedeeltelijke voortgang na afronden
  addTodayXP(sessionXP);
  const newAch = checkAchievements();
  const hasNext = CURRICULUM.some(l => l.id === currentLesson.id + 1);
  getProgressBar().style.width = '100%';

  const errorsHtml = sessionErrors.length > 0 ? `
    <div class="lc-errors">
      <div class="lc-errors-title">📝 Nog iets aan werken</div>
      <div class="lc-errors-list">
        ${sessionErrors.slice(0, 5).map(e => `
          <div class="lc-error-item">
            <span class="lc-error-it">${e.it}</span>
            <span class="lc-error-nl">${e.nl}</span>
          </div>
        `).join('')}
      </div>
    </div>
    <button class="lc-btn secondary" id="lc-retry-errors">🔁 Oefen foute woorden (${sessionErrors.length})</button>
  ` : '';

  setRunner(100);
  getExContainer().innerHTML = `
    <div class="lesson-complete">
      ${sceneHTML(accuracy) || `<div class="lc-emoji">${emoji}</div>`}
      <div class="lc-title">${medal}</div>
      <div class="lc-stats">
        <div class="lc-stat"><div class="lc-stat-val">+${sessionXP}</div><div class="lc-stat-label">XP verdiend</div></div>
        <div class="lc-stat"><div class="lc-stat-val">${accuracy}%</div><div class="lc-stat-label">Nauwkeurig</div></div>
        <div class="lc-stat"><div class="lc-stat-val">${sessionCorrect}/${sessionTotal}</div><div class="lc-stat-label">Correct</div></div>
      </div>
      ${newAch.length ? `<div class="lc-achievements">${newAch.map(a => `<div class="lc-achievement">${a.emoji} <strong>${a.label}</strong> behaald!</div>`).join('')}</div>` : ''}
      ${errorsHtml}
      <div class="lc-grammar-recap">
        <div class="lc-grammar-title">📖 ${currentLesson.grammar.title}</div>
        <div class="lc-grammar-body">${currentLesson.grammar.body}</div>
      </div>
      <button class="lc-btn primary" id="lc-home">↩ Terug naar home</button>
      ${hasNext ? `<button class="lc-btn secondary" id="lc-next">Volgende les →</button>` : ''}
    </div>
  `;

  $id('lc-home').addEventListener('click', () => navigate('home'));
  $id('lc-next')?.addEventListener('click', () => navigate('lesson', { lessonId: currentLesson.id + 1 }));
  $id('lc-retry-errors')?.addEventListener('click', startErrorRetry);
  playScene();
  feedback('complete');
}

function showReviewComplete() {
  const accuracy = sessionTotal > 0 ? Math.round(sessionCorrect / sessionTotal * 100) : 100;
  const { emoji, medal } = resultMedal(accuracy);
  addTodayXP(sessionXP);
  getProgressBar().style.width = '100%';

  const errorsHtml = sessionErrors.length > 0 ? `
    <div class="lc-errors">
      <div class="lc-errors-title">📝 Nog iets aan werken</div>
      <div class="lc-errors-list">
        ${sessionErrors.slice(0, 5).map(e => `
          <div class="lc-error-item">
            <span class="lc-error-it">${e.it}</span>
            <span class="lc-error-nl">${e.nl}</span>
          </div>
        `).join('')}
      </div>
    </div>
    <button class="lc-btn secondary" id="lc-retry-errors">🔁 Oefen foute woorden (${sessionErrors.length})</button>
  ` : '';

  setRunner(100);
  getExContainer().innerHTML = `
    <div class="lesson-complete">
      ${sceneHTML(accuracy) || `<div class="lc-emoji">${emoji}</div>`}
      <div class="lc-title">${medal}</div>
      <div class="lc-stats">
        <div class="lc-stat"><div class="lc-stat-val">+${sessionXP}</div><div class="lc-stat-label">XP verdiend</div></div>
        <div class="lc-stat"><div class="lc-stat-val">${accuracy}%</div><div class="lc-stat-label">Nauwkeurig</div></div>
        <div class="lc-stat"><div class="lc-stat-val">${sessionTotal}</div><div class="lc-stat-label">Herhaald</div></div>
      </div>
      ${errorsHtml}
      <div class="lc-grammar-recap">
        <div class="lc-grammar-title">🔄 Herhaling voltooid!</div>
        <div class="lc-grammar-body">Goed gedaan — de woorden die je moeilijk vond komen sneller terug. Woorden die je goed kent zie je minder vaak. Zo werkt het SM-2 algoritme.</div>
      </div>
      <button class="lc-btn primary" id="lc-home">↩ Terug naar home</button>
    </div>
  `;
  $id('lc-home').addEventListener('click', () => navigate('home'));
  $id('lc-retry-errors')?.addEventListener('click', startErrorRetry);
  playScene();
  feedback('complete');
}

// ─── TOETSLES (MILESTONE QUIZ) ────────────────────────────────────────────────
function startMilestoneQuiz(checkpoint) {
  resetCombo(); resetFxStreak();   // 'op rij'-tellers van mascotte en geluid
  isMilestoneMode  = true;
  currentMilestone = checkpoint;
  isReviewMode     = false;
  currentLesson    = null;
  sessionXP = 0; sessionCorrect = 0; sessionTotal = 0; sessionErrors = []; exerciseHistory = [];

  // Woorden uit de specifieke batch (bijv. lessen 1-10 voor M10, 11-20 voor M20)
  const lessonStart = checkpoint - 9;
  const quizWords   = shuffle(VOCAB.filter(w => w.lesson >= lessonStart && w.lesson <= checkpoint)).slice(0, 20);

  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById('screen-lesson').classList.add('active');
  document.body.classList.remove('show-nav');
  document.querySelectorAll('.nav-btn[data-screen]').forEach(b => b.classList.remove('active'));

  getLessonTitle().textContent = `📋 ${MILESTONE_NAMES[checkpoint] || 'Toetsles'}`;
  getLevelBadge().textContent  = '20 vragen';
  getSessionXP().textContent   = '+0 XP';
  getProgressBar().style.width = '0%';
  getProgressText().textContent = '0/0';

  exerciseQueue = buildExerciseQueue([], quizWords, VOCAB);
  // v1.45: leestekst van dit blok als eerste oefening van de toetsles
  const reading = READINGS.find(r => r.milestone === checkpoint);
  if (reading) {
    exerciseQueue.unshift({ type: 'reading', reading, isNew: false });
    getLevelBadge().textContent = 'leestekst + 20 vragen';
  }
  exerciseIndex = 0;
  updateStreak();
  renderExercise();
}

function showMilestoneComplete(checkpoint, accuracy, xpEarned) {
  const passed = accuracy >= 70;
  isMilestoneMode = false;

  if (passed) {
    passMilestone(checkpoint);
    addXP(xpEarned);
    addTodayXP(xpEarned);
  } else {
    const consolationXP = Math.min(xpEarned, 10);
    addXP(consolationXP);
    addTodayXP(consolationXP);
  }

  getProgressBar().style.width = '100%';

  getExContainer().innerHTML = `
    <div class="lesson-complete">
      ${sceneHTML(passed ? 100 : 40) || `<div class="lc-emoji">${passed ? '🎖️' : '💪'}</div>`}
      <div class="lc-title">${MILESTONE_NAMES[checkpoint] || `Toetsles ${checkpoint}`}</div>
      <div class="lc-stats">
        <div class="lc-stat"><div class="lc-stat-val">${accuracy}%</div><div class="lc-stat-label">Nauwkeurig</div></div>
        <div class="lc-stat"><div class="lc-stat-val">${sessionCorrect}/${sessionTotal}</div><div class="lc-stat-label">Correct</div></div>
        <div class="lc-stat"><div class="lc-stat-val">+${passed ? xpEarned : Math.min(xpEarned, 10)}</div><div class="lc-stat-label">XP verdiend</div></div>
      </div>
      <div class="lc-grammar-recap">
        <div class="lc-grammar-title">${passed ? '✅ Gehaald!' : '❌ Niet gehaald'}</div>
        <div class="lc-grammar-body">${passed
          ? 'Goed gedaan! De volgende lessen zijn nu ontgrendeld. Ga zo door!'
          : `Je scoorde ${accuracy}% maar je hebt minimaal 70% nodig. Oefen de woorden nog even en probeer het opnieuw.`
        }</div>
      </div>
      ${!passed ? `<button class="lc-btn primary" id="lc-retry">🔄 Opnieuw proberen</button>` : ''}
      <button class="lc-btn ${passed ? 'primary' : 'secondary'}" id="lc-home">↩ Terug naar home</button>
    </div>
  `;

  $id('lc-retry')?.addEventListener('click', () => startMilestoneQuiz(checkpoint));
  $id('lc-home').addEventListener('click', () => navigate('home'));
  playScene();
  feedback(passed ? 'complete' : 'again');
}

function resultMedal(accuracy) {
  const n = getName() ? `, ${getName()}` : '';   // v1.65: 'Uitstekend, Jim!'
  if (accuracy >= 90) return { emoji: '🏆', medal: `Uitstekend${n}!` };
  if (accuracy >= 70) return { emoji: '🌟', medal: `Goed gedaan${n}!` };
  if (accuracy >= 50) return { emoji: '👍', medal: `Redelijk goed${n}!` };
  return { emoji: '💪', medal: `Blijf oefenen${n}!` };
}

// ─── INSTELLINGEN ─────────────────────────────────────────────────────────────
// ─── WAT IS ER NIEUW (v1.47) ─────────────────────────────────────────────────
const SEEN_VERSION_KEY = 'vocado_seen_version';
function currentVersion() { return CHANGELOG[0]?.version || null; }
function seenVersion()    { try { return localStorage.getItem(SEEN_VERSION_KEY); } catch { return null; } }
function markVersionSeen() { try { if (currentVersion()) localStorage.setItem(SEEN_VERSION_KEY, currentVersion()); } catch {} }

function openChangelog() {
  const body = $id('changelog-body');
  body.innerHTML = CHANGELOG.length ? CHANGELOG.map(e => `
    <div class="cl-entry">
      <div class="cl-head">
        <span class="cl-version">v${e.version}</span>
        <span class="cl-title">${e.title}</span>
        ${e.date ? `<span class="cl-date">${formatDateNl(e.date)}</span>` : ''}
      </div>
      <ul class="cl-items">${(e.items || []).map(i => `<li>${i}</li>`).join('')}</ul>
    </div>`).join('') : '<p class="settings-row-sub">Geen wijzigingen gevonden.</p>';
  $id('changelog-modal').style.display = 'flex';
  markVersionSeen();
}
function closeChangelog() { $id('changelog-modal').style.display = 'none'; }
function formatDateNl(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  return `${d} ${months[m - 1]} ${y}`;
}

function renderSettings() {
  const settings = getSettings();
  renderLangSettings();

  // Dagdoel-knoppen activeren (Sprint 10: waarden in minuten)
  document.querySelectorAll('.dagdoel-btn').forEach(btn => {
    const val = parseInt(btn.dataset.xp, 10);
    btn.classList.toggle('active', val === settings.dagdoel);
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => {
      saveSettings({ dagdoel: val });
      renderSettings();
    });
  });

  // TTS-snelheid knoppen activeren
  document.querySelectorAll('.tts-rate-btn').forEach(btn => {
    const val = parseFloat(btn.dataset.rate);
    btn.classList.toggle('active', Math.abs(val - settings.ttsRate) < 0.05);
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => {
      saveSettings({ ttsRate: val });
      setTTSRate(val);
      renderSettings();
    });
  });

  // v1.65: naam
  const nameIn = $id('settings-name-input');
  if (nameIn && document.activeElement !== nameIn) {
    nameIn.value = getName();
    nameIn.onchange = () => { const saved = setName(nameIn.value); nameIn.value = saved; showToast(saved ? `Hoi ${saved}!` : 'Naam gewist'); };
  }

  // v1.65: stem (man/vrouw, keuzelijst, proefluisteren)
  renderVoiceSettings();

  // v1.65: geluidseffecten en trillingen, los van elkaar
  const onOff = (cls, key, demo) => document.querySelectorAll(cls).forEach(btn => {
    const val = btn.dataset.on === '1';
    btn.classList.toggle('active', val === (settings[key] !== false));
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => { saveSettings({ [key]: val }); if (val) demo(); renderSettings(); });
  });
  onOff('.sounds-btn', 'sounds', () => playSound('correct', true));
  // v1.73: spreekoefeningen zijn een proef en staan standaard uit. 'Aan' doet eerst een microfoontest:
  // alleen als de herkenning op dit toestel echt iets verstaat, komen de oefeningen in de lessen.
  const spWhy = speechWhyNot(), spOn = !spWhy && settings.speakingOn === true;
  const spGroup = $id('speaking-group'), spTest = $id('speaking-test'), sps = $id('speaking-sub');
  if (spGroup) spGroup.style.display = spWhy ? 'none' : 'flex';
  if (spTest) spTest.textContent = '';
  if (sps) sps.textContent = spWhy === 'ios-app'
    ? 'Werkt niet in de app op het beginscherm van een iPhone of iPad: daar kan de app je stem niet horen. Je krijgt geen spreekoefeningen.'
    : spWhy
      ? 'Deze browser kan geen spraak herkennen. Je krijgt geen spreekoefeningen.'
      : 'Zeg woorden en zinnen hardop; de app luistert of het klopt. Werkt niet op elk toestel, daarom test de app eerst je microfoon. Je stem wordt herkend door je toestel of door de spraakdienst van Apple of Google; Vocado bewaart niets.';
  document.querySelectorAll('.speaking-btn').forEach(btn => {
    const on = btn.dataset.on === '1';
    btn.classList.toggle('active', on === spOn);
    btn.onclick = () => {
      if (!on) { stopListening(); saveSettings({ speakingOn: false }); renderSettings(); return; }
      if (getSettings().speakingOn === true) return;
      stopSpeech();
      if (spTest) spTest.textContent = `🎤 Zeg nu iets in het ${getLang().name}, bijvoorbeeld “${(VOCAB[0] || {}).it || 'ciao'}”…`;
      listen(getLang().tts, {
        startTimeout: 20000,   // eerste keer: de browser vraagt eerst toestemming voor de microfoon
        onInterim: t => { if (spTest) spTest.textContent = `🎤 “${t}”`; },
        onFinal: alts => {
          saveSettings({ speakingOn: true });
          renderSettings();
          const el = $id('speaking-test');
          if (el) el.textContent = `✓ Ik verstond “${alts[0] || ''}”. Spreekoefeningen staan aan.`;
        },
        onError: code => {
          const el = $id('speaking-test');
          if (el) el.textContent = code === 'denied'
            ? '✗ De microfoon is niet beschikbaar of geweigerd. Spreekoefeningen blijven uit.'
            : '✗ Ik hoorde niets. Op dit toestel lukt het (nu) niet; spreekoefeningen blijven uit.';
        },
      });
    };
  });
  // v1.64: speelse modus; v1.70: drie standen (gewoon, maximaal, uit)
  const pLevel = !isPlayful() ? 'off' : (settings.playfulLevel === 'max' ? 'max' : 'normal');
  document.querySelectorAll('.playful-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.playful === pLevel);
    btn.onclick = () => { setPlayful(btn.dataset.playful); renderSettings(); };
  });

  // Sprint 10: Thema-knoppen activeren
  document.querySelectorAll('.theme-btn').forEach(btn => {
    const val = btn.dataset.theme;
    btn.classList.toggle('active', val === (settings.theme || 'auto'));
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', () => {
      saveSettings({ theme: val });
      applyTheme(val);
      renderSettings();
    });
  });
}

/** v1.65: stemkeuze in Instellingen. Wordt opnieuw gevuld zodra het toestel zijn stemmen heeft geladen. */
function renderVoiceSettings() {
  const settings = getSettings();
  const L = getLang();
  const gender = settings.ttsGender || 'auto';
  document.querySelectorAll('.tts-gender-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.gender === gender);
    btn.onclick = () => {
      // een andere voorkeur wist de zelf gekozen stem van deze taal, anders verandert er niets hoorbaars
      const voices = { ...(getSettings().ttsVoices || {}) }; delete voices[L.code];
      saveSettings({ ttsGender: btn.dataset.gender, ttsVoices: voices });
      initAudio(); renderVoiceSettings();
    };
  });
  const studio = studioInfo();
  const useStudio = studio.available && settings.ttsStudio !== false;
  const sel = $id('voice-select'), pick = $id('voice-pick');
  const voices = listVoices();
  if (sel) {
    const chosen = (settings.ttsVoices || {})[L.code] || '';
    const tag = v => [v.gender === 'f' ? 'vrouw' : v.gender === 'm' ? 'man' : '', v.quality >= 3 ? 'hoogste kwaliteit' : v.quality === 2 ? 'betere kwaliteit' : ''].filter(Boolean).join(' · ');
    const html = `<option value="">Automatisch (${L.name})</option>` +
      voices.map(v => `<option value="${v.uri.replace(/"/g, '&quot;')}"${v.uri === chosen ? ' selected' : ''}>${v.name.replace(/[<>&]/g, '')}${tag(v) ? ' · ' + tag(v) : ''}</option>`).join('');
    // Alleen opnieuw opbouwen als er iets veranderd is: stemmen komen in golven binnen, en een lijst die
    // verandert terwijl hij openstaat verspringt op de iPhone (v1.66)
    if (sel._html !== html) { sel._html = html; sel.innerHTML = html; }
    sel.value = chosen && voices.some(v => v.uri === chosen) ? chosen : '';
    sel.onchange = () => {
      const all = { ...(getSettings().ttsVoices || {}) };
      if (sel.value) all[L.code] = sel.value; else delete all[L.code];
      saveSettings({ ttsVoices: all });
      initAudio();
      renderVoiceSettings();
    };
  }
  if (pick) pick.style.display = useStudio ? 'none' : 'flex';
  const test = $id('voice-test');
  if (test) test.onclick = () => speak((VOCAB.find(w => w.ex) || {}).ex || L.name);
  // studiostem aan/uit (alleen zichtbaar als er opnames voor deze taal zijn)
  const sg = $id('studio-group');
  if (sg) sg.style.display = studio.available ? 'flex' : 'none';
  document.querySelectorAll('.tts-studio-btn').forEach(btn => {
    btn.classList.toggle('active', (btn.dataset.studio === '1') === useStudio);
    btn.onclick = () => { saveSettings({ ttsStudio: btn.dataset.studio === '1' }); renderVoiceSettings(); speak((VOCAB.find(w => w.ex) || {}).ex || L.name); };
  });
  const sub = $id('voice-sub');
  if (sub) sub.textContent = useStudio
    ? `De ${L.adj} woorden en zinnen worden uitgesproken door een opgenomen studiostem.`
    : `Kies een vrouwen- of mannenstem voor ${L.name}, of kies zelf een stem uit de lijst.`;
  const note = $id('voice-note');
  if (note) {
    const parts = [];
    if (useStudio) {
      const want = gender === 'm' ? 'm' : 'f';
      if (!studio.voices[want]) parts.push(`Van de ${want === 'm' ? 'mannenstem' : 'vrouwenstem'} zijn nog geen opnames; je hoort de andere stem.`);
      parts.push('Losse woorddelen en vervoegingen komen van de stem van het toestel.');
    } else {
      if (isGenderMissing()) parts.push(`Op dit toestel staat geen ${gender === 'm' ? 'mannenstem' : 'vrouwenstem'} voor ${L.name}. Je hoort nu de standaardstem.`);
      if (!voices.length) parts.push(`Dit toestel meldt geen ${L.adj} stemmen. Installeer er een via de instellingen van je toestel.`);
      parts.push(`Klinkt de stem blikkerig? Zet een betere stem op je toestel. iPhone: Instellingen › Toegankelijkheid › Gesproken materiaal › Stemmen › ${L.name}, en kies een stem met 'Verbeterd' of 'Premium'. Android: Instellingen › Tekst-naar-spraak. Daarna staat hij in deze lijst.`);
    }
    note.textContent = parts.join(' ');
  }
}

// ── v1.65: naam ───────────────────────────────────────────────────────────────
function openNameModal() {
  const m = $id('name-modal');
  if (!m) return;
  $id('name-modal-mas').innerHTML = isPlayful() ? mascotSVG({ mood: 'happy', acc: ['flower'], anim: 'wave', size: 92 }) : '';
  $id('name-modal-input').value = getName();
  m.style.display = 'flex';
  setTimeout(() => $id('name-modal-input').focus(), 150);
}
function closeNameModal(save) {
  const m = $id('name-modal');
  if (!m || m.style.display === 'none') return;
  m.style.display = 'none';
  const typed = $id('name-modal-input').value;
  if (save && typed.trim()) { const n = setName(typed); showToast(`Leuk je te ontmoeten, ${n}!`); feedback('pop'); }
  else saveSettings({ nameAsked: true });
  if (document.querySelector('#screen-home.active')) renderHome();
}
/** Vraag bestaande gebruikers één keer naar hun naam (nieuwe gebruikers vullen hem in bij de taalkeuze). */
function maybeAskName() {
  const st = getSettings();
  if (st.name || st.nameAsked || !hasChosenLang()) return;
  setTimeout(() => { if (document.querySelector('#screen-home.active') && !getSettings().nameAsked) openNameModal(); }, 900);
}
function initNameUI() {
  $id('name-modal-save')?.addEventListener('click', () => closeNameModal(true));
  $id('name-modal-skip')?.addEventListener('click', () => closeNameModal(false));
  $id('name-modal-close')?.addEventListener('click', () => closeNameModal(false));
  $id('name-modal')?.addEventListener('click', e => { if (e.target.id === 'name-modal') closeNameModal(false); });
  $id('name-modal-input')?.addEventListener('keydown', e => { if (e.key === 'Enter') closeNameModal(true); });
  // Stemmenlijst verversen als het toestel zijn stemmen (of de studio-index) pas later levert
  window.addEventListener('vocado-voices', () => { if (document.querySelector('#screen-settings.active')) renderVoiceSettings(); });
  // Af en toe de naam in de melding onder een goed antwoord ('✓ Correct, Jim!')
  window.addEventListener('vocado-answer', e => {
    const name = getName();
    if (!name || !e.detail?.correct || Math.random() > 0.4) return;
    setTimeout(() => {
      const fb = document.querySelector('#exercise-container .mc-feedback.show, #exercise-container .type-feedback.show');
      if (fb && /^\s*✓ (Correct|Goed)!/.test(fb.innerHTML)) fb.innerHTML = fb.innerHTML.replace(/✓ (Correct|Goed)!/, `✓ $1, ${name}!`);
    }, 40);
  });
}

/** Sprint 10: Pas het thema toe via data-attribuut op <html>. */
function applyTheme(theme) {
  const html = document.documentElement;
  if (theme === 'light') html.dataset.theme = 'light';
  else if (theme === 'dark') html.dataset.theme = 'dark';
  else delete html.dataset.theme; // 'auto' = geen class, volgt systeem
}

// ─── PLAATSINGSTOETS ──────────────────────────────────────────────────────────
function renderPlacement() {
  const container = $id('placement-container');
  container.innerHTML = `
    <div class="placement-intro">
      <div class="placement-flag">${getLang().flag}</div>
      <h2 class="placement-title">Hoe goed is jouw ${getLang().name}?</h2>
      <p class="placement-desc">Wij zoeken de beste startplek voor jou. Sla lessen over die je al kent, of begin gewoon bij het begin.</p>
      <div class="placement-choices">
        <button class="pl-choice-btn" id="pl-new">
          <span class="pl-choice-emoji">🐣</span>
          <div>
            <div class="pl-choice-title">Helemaal nieuw</div>
            <div class="pl-choice-sub">Begin bij les 1 — de basis</div>
          </div>
        </button>
        <button class="pl-choice-btn" id="pl-some">
          <span class="pl-choice-emoji">📖</span>
          <div>
            <div class="pl-choice-title">Ik ken wat basiswoorden</div>
            <div class="pl-choice-sub">Doe de korte toets (15 vragen)</div>
          </div>
        </button>
        <button class="pl-choice-btn" id="pl-exp">
          <span class="pl-choice-emoji">🎓</span>
          <div>
            <div class="pl-choice-title">Ik spreek al wat ${getLang().name}</div>
            <div class="pl-choice-sub">Doe de korte toets (15 vragen)</div>
          </div>
        </button>
      </div>
    </div>
  `;

  $id('pl-new').addEventListener('click', () => {
    markPlacementDone();
    navigate('home');
  });
  $id('pl-some').addEventListener('click', startPlacementQuiz);
  $id('pl-exp').addEventListener('click',  startPlacementQuiz);
}

function startPlacementQuiz() {
  // 15 woorden verspreid over 5 groepen van 12 A1-lessen (3 per groep, lessen 1–60)
  const a1Words = VOCAB.filter(w => w.level === 'A1');
  const groups  = [
    a1Words.filter(w => w.lesson >= 1  && w.lesson <= 12),
    a1Words.filter(w => w.lesson >= 13 && w.lesson <= 24),
    a1Words.filter(w => w.lesson >= 25 && w.lesson <= 36),
    a1Words.filter(w => w.lesson >= 37 && w.lesson <= 48),
    a1Words.filter(w => w.lesson >= 49 && w.lesson <= 60),
  ];
  placementQuestions = groups.flatMap(g => shuffle(g).slice(0, 3)).slice(0, 15);
  placementIndex = 0;
  placementScore = 0;
  renderPlacementQuestion();
}

function renderPlacementQuestion() {
  if (placementIndex >= placementQuestions.length) {
    showPlacementResult();
    return;
  }

  const word    = placementQuestions[placementIndex];
  const pool    = VOCAB.filter(w => w.id !== word.id && w.level === 'A1');
  const wrongs  = shuffle(pool).slice(0, 3);
  const options = shuffle([word, ...wrongs]);
  const container = $id('placement-container');

  container.innerHTML = `
    <div class="pq-wrap">
      <div class="pq-top">
        <div class="pq-progress-bar"><div class="pq-progress-fill" style="width:${placementIndex / 15 * 100}%"></div></div>
        <div class="pq-count">${placementIndex + 1} <span>/ 15</span></div>
      </div>
      <div class="pq-question">
        <div class="pq-label">Wat betekent dit woord?</div>
        <div class="pq-word">${word.it}</div>
        ${word.ph ? `<div class="pq-ph">[${word.ph}]</div>` : ''}
      </div>
      <div class="pq-options">
        ${options.map((opt, i) => `
          <button class="pq-option" data-id="${opt.id}" data-correct="${opt.id === word.id}">
            <span class="pq-letter">${['A','B','C','D'][i]}</span>
            <span class="pq-text">${opt.nl}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;

  container.querySelectorAll('.pq-option').forEach(btn => {
    btn.addEventListener('click', () => {
      const isCorrect = btn.dataset.correct === 'true';
      if (isCorrect) placementScore++;
      container.querySelectorAll('.pq-option').forEach(b => {
        b.disabled = true;
        if (b.dataset.correct === 'true') b.classList.add('pq-correct');
        else if (b === btn && !isCorrect) b.classList.add('pq-wrong');
      });
      setTimeout(() => { placementIndex++; renderPlacementQuestion(); }, 700);
    });
  });
}

function showPlacementResult() {
  let skipTo = 0, startAt = 1, msg = '', detail = '';

  if      (placementScore >= 13) { skipTo = 60; startAt = 61; msg = 'Uitstekend!';          detail = 'Je beheerst A1 al — ga direct naar A2!'; }
  else if (placementScore >= 10) { skipTo = 39; startAt = 40; msg = 'Goed gedaan!';         detail = 'Je hebt een stevige basis.'; }
  else if (placementScore >= 5)  { skipTo = 19; startAt = 20; msg = 'Mooi begin!';          detail = 'Je kent al wat woorden.'; }
  else                            { skipTo = 0;  startAt = 1;  msg = 'Begin bij de basis!';  detail = 'Geen zorgen — solide fundamenten zijn goud waard.'; }

  const container = $id('placement-container');
  container.innerHTML = `
    <div class="pr-wrap">
      <div class="pr-ring">
        <svg viewBox="0 0 100 100" class="pr-svg">
          <circle cx="50" cy="50" r="40" fill="none" stroke="var(--surface2)" stroke-width="10"/>
          <circle cx="50" cy="50" r="40" fill="none" stroke="var(--accent)" stroke-width="10"
            stroke-dasharray="${2 * Math.PI * 40}"
            stroke-dashoffset="${2 * Math.PI * 40 * (1 - placementScore / 15)}"
            stroke-linecap="round" transform="rotate(-90 50 50)"/>
        </svg>
        <div class="pr-score-inner">
          <div class="pr-score-num">${placementScore}</div>
          <div class="pr-score-denom">/ 15</div>
        </div>
      </div>
      <div class="pr-msg">${msg}</div>
      <div class="pr-detail">${detail}</div>
      <div class="pr-rec-box">
        <div class="pr-rec-label">Aanbevolen startpunt</div>
        <div class="pr-rec-lesson">Les ${startAt}</div>
        ${skipTo > 0 ? `<div class="pr-rec-skip">Lessen 1–${skipTo} worden overgeslagen — je kunt ze altijd nog doen</div>` : ''}
      </div>
      <button class="lc-btn primary" id="pr-start">Start bij les ${startAt} →</button>
      <button class="lc-btn secondary" id="pr-begin">Toch beginnen bij les 1</button>
    </div>
  `;

  $id('pr-start').addEventListener('click', () => {
    for (let i = 1; i <= skipTo; i++) {
      skipLesson(i);  // overgeslagen, NIET voltooid — geen XP, geen achievements
    }
    markPlacementDone();
    navigate('lesson', { lessonId: startAt });
  });
  $id('pr-begin').addEventListener('click', () => {
    markPlacementDone();
    navigate('home');
  });
}

// ─── STATS ────────────────────────────────────────────────────────────────────
function renderStats() {
  const prog = getProgress();
  $id('stat-seen').textContent     = VOCAB.filter(w => isWordSeen(w.id)).length;
  $id('stat-learned').textContent  = VOCAB.filter(w => isWordLearned(w.id)).length;
  $id('stat-lessons').textContent  = prog.completedLessons.length;
  $id('stat-skipped').textContent  = getSkippedCount();
  $id('stat-streak').textContent   = getStreak();
  $id('stat-xp').textContent       = prog.xp;
  $id('stat-accuracy').textContent = getAccuracy() + '%';

  // ── Lessen-lijst ────────────────────────────────────────────────────────────
  const list = $id('stats-lesson-list');
  list.innerHTML = '';
  CURRICULUM.forEach(lesson => {
    const pct      = getLearnedPercent(lesson.words);
    const done     = isLessonCompleted(lesson.id);
    const skipped  = isLessonSkipped(lesson.id);
    const item = document.createElement('div');
    item.className = 'stats-lesson-item';
    item.innerHTML = `
      <div class="sli-header">
        <span>${lesson.emoji} ${lesson.title}</span>
        <span class="sli-pct">${done ? '✓' : skipped ? '↷' : pct + '%'}</span>
      </div>
      <div class="sli-bar"><div class="sli-fill${skipped ? ' skipped' : ''}" style="width:${skipped ? '100' : pct}%"></div></div>
    `;
    list.appendChild(item);
  });
}

// ─── WOORDENBOEK ──────────────────────────────────────────────────────────────
function renderDictionary() {
  const searchInput = $id('dict-search');
  const dictList    = $id('dict-list');
  const filterBtns  = document.querySelectorAll('.dict-filter-btn');
  let activeLevel   = 'all';

  function getStatusBadge(wordId) {
    if (isWordLearned(wordId))  return '<span class="dict-badge learned">Geleerd</span>';
    if (isWordSeen(wordId))     return '<span class="dict-badge seen">Gezien</span>';
    return '<span class="dict-badge new">Nieuw</span>';
  }

  function render() {
    const query = (searchInput?.value || '').toLowerCase().trim();
    const filtered = VOCAB.filter(w => {
      const matchLevel = activeLevel === 'all' || w.level === activeLevel;
      const matchQuery = !query || w.it.toLowerCase().includes(query) || w.nl.toLowerCase().includes(query);
      return matchLevel && matchQuery;
    });

    dictList.innerHTML = filtered.length === 0
      ? '<div class="dict-empty">Geen woorden gevonden</div>'
      : filtered.map(w => `
          <div class="dict-item">
            <div class="dict-item-top">
              <span class="dict-it">${w.it}</span>
              ${getStatusBadge(w.id)}
            </div>
            <div class="dict-nl">${w.nl}</div>
            ${w.ph ? `<div class="dict-ph">[${w.ph}]</div>` : ''}
          </div>
        `).join('');
  }

  render();
  searchInput?.addEventListener('input', render);
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeLevel = btn.dataset.level;
      render();
    });
  });
}

// ─── ACHIEVEMENTS ─────────────────────────────────────────────────────────────
function renderAchievements() {
  $id('achievements-list').innerHTML = getAchievements().map(a => `
    <div class="achievement-item ${a.earned ? 'earned' : 'locked'}">
      <div class="ach-emoji">${a.earned ? a.emoji : '🔒'}</div>
      <div class="ach-info">
        <div class="ach-label">${a.label}</div>
        <div class="ach-status">${a.earned ? '✓ Behaald!' : 'Nog niet behaald'}</div>
      </div>
    </div>
  `).join('');
}

// ─── TOAST ────────────────────────────────────────────────────────────────────
let toastTimer;
export function showToast(msg) {
  const t = $id('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
}

// v1.62: het toestel heeft geen stem voor de actieve taal (Android zonder taalpakket)
window.addEventListener('vocado-tts-unavailable', e => {
  const name = e.detail?.name || 'deze taal';
  showToast(`Geen ${name.replace(/s$/, 'se')} stem op dit toestel — installeer die via Instellingen › Tekst-naar-spraak`);
});

// ─── TAALKEUZE (v1.48) ────────────────────────────────────────────────────────
let _loadedLang = null;

/** v1.52: taal wisselen zonder herlaad (een herlaad gaf op iOS een verkeerde viewport-hoogte). */
async function switchLang(code) {
  if (!LANGS[code]) return;
  setActiveLangCode(code);
  closeLangModal();
  if (code !== _loadedLang) {
    await loadData();
    _loadedLang = code;
    initAudio();   // stem van de nieuwe taal
    currentLesson = null; isMilestoneMode = false; isReviewMode = false;
    exerciseQueue = []; exerciseIndex = 0; exerciseHistory = [];
  }
  applyLangUI();
  navigate(isPlacementDone() ? 'home' : 'placement');
}
// ── v1.69: welkomstscherm — het eerste scherm voor nieuwe gebruikers, met alleen de vraag naar de naam ──
function renderWelcome() {
  const mas = $id('welcome-mas');
  if (mas) mas.innerHTML = isPlayful() ? mascotSVG({ mood: 'happy', acc: ['flower'], anim: 'wave', size: 150 }) : ($id('lang-logo')?.innerHTML || '');
  const input = $id('welcome-name'), go = $id('welcome-go'), skip = $id('welcome-skip');
  if (!input || !go) return;
  input.value = getName();
  const sync = () => { go.disabled = !input.value.trim(); };
  const next = (save) => {
    if (save && input.value.trim()) setName(input.value); else saveSettings({ nameAsked: true });
    input.blur();
    navigate('lang');
  };
  input.oninput = sync;
  input.onkeydown = e => { if (e.key === 'Enter' && input.value.trim()) next(true); };
  go.onclick = () => next(true);
  if (skip) skip.onclick = () => next(false);
  sync();
}

function chooseLang(code) {
  switchLang(code);
}

/** Titel, versieregel, vlagknop en woordenboekfilters van de actieve taal. */
function applyLangUI() {
  const L = getLang();
  document.title = `Vocado — ${L.name}`;
  const lf = $id('lang-btn-flag');
  if (lf) lf.textContent = L.flag;
  const vd = $id('version-detail');
  if (vd) vd.textContent = `· ${L.name} · ${CURRICULUM.length} lessen · ${VOCAB.length} woorden`;
  const present = new Set(VOCAB.map(w => w.level));
  document.querySelectorAll('.dict-filter-btn[data-level]').forEach(b => {
    b.style.display = (b.dataset.level !== 'all' && !present.has(b.dataset.level)) ? 'none' : '';
  });
}

function renderLangScreen() {
  const grid = $id('lang-grid');
  if (!grid) return;
  const tag = $id('lang-tagline');
  if (tag) tag.textContent = getName() ? `Hoi ${getName()}! Welke taal wil je leren?` : 'Kies een taal om te beginnen';
  grid.innerHTML = Object.values(LANGS).map(L => `
    <button class="lang-card lang-available" data-lang="${L.code}">
      <span class="lang-flag">${L.flag}</span>
      <div>
        <div class="lang-name">${L.name}</div>
        <div class="lang-level">${L.levels}</div>
      </div>
    </button>`).join('') + `
    <div class="lang-card lang-soon">
      <span class="lang-flag">🇫🇷</span>
      <div class="lang-name">Frans</div>
      <span class="lang-badge">Binnenkort</span>
    </div>`;
  grid.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => chooseLang(b.dataset.lang)));
}

function renderLangSettings(listId = 'lang-settings-list') {
  const list = $id(listId);
  if (!list) return;
  const active = getLang().code;
  list.innerHTML = Object.values(LANGS).map(L => `
    <button class="lang-settings-item ${L.code === active ? 'lang-settings-active' : ''}" data-lang="${L.code}">
      <span>${L.flag}</span><span class="lsi-name">${L.name}</span>${L.code === active ? '<span class="lsi-check">✓</span>' : `<span class="lang-badge">${L.levels}</span>`}
    </button>`).join('') + `
    <div class="lang-settings-item lang-settings-soon">
      <span>🇫🇷</span><span class="lsi-name">Frans</span><span class="lang-badge">Binnenkort</span>
    </div>`;
  list.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.lang !== active) switchLang(b.dataset.lang);
  }));
}

/** v1.49: taal wisselen vanaf het homescherm (knop met vlag naast de instellingen). */
function openLangModal() {
  renderLangSettings('lang-modal-list');
  $id('lang-modal').style.display = 'flex';
}
function closeLangModal() { $id('lang-modal').style.display = 'none'; }

// ─── INIT ─────────────────────────────────────────────────────────────────────
async function init() {
  await loadData();
  _loadedLang = getLang().code;
  migrateOldSkipped();    // eenmalige migratie: 0-XP completed → skipped
  migrateXPToV10();       // Sprint 10: herschaal XP naar nieuwe waarden
  migrateToV14();         // Sprint 14: hernummer les-IDs 21-60 naar nieuwe structuur
  migrateWordIds(ID_MAP); // v1.44: SRS-staat van verwijderde dubbele woorden overzetten
  migratePartialLessonsV144(); // v1.44: opgeslagen oefenrijen met oude IDs wissen
  // v1.47: changelog-modal
  $id('changelog-btn')?.addEventListener('click', openChangelog);
  $id('lang-btn')?.addEventListener('click', openLangModal);
  // v1.54: schermdiagnose
  $id('diag-btn')?.addEventListener('click', () => {
    const out = $id('diag-out');
    const nd = window._navDiag || {};
    const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
    const lines = [
      `versie: ${$id('version-detail') ? 'v' + document.querySelector('.settings-version').textContent.match(/v([\d.]+)/)?.[1] : '?'}`,
      `standalone: ${document.documentElement.classList.contains('standalone')}`,
      `screen: ${screen.width} × ${screen.height}`,
      `innerHeight: ${window.innerHeight} · clientHeight: ${document.documentElement.clientHeight}`,
      `visualViewport: ${window.visualViewport ? Math.round(window.visualViewport.height) : '-'}`,
      `--app-height: ${css('--app-height')} · --sab: ${css('--sab')} · --safe-t: ${css('--safe-t')}`,
      `menubalk (homescherm): top ${nd.navTop ?? '-'} · bottom ${nd.navBottom ?? '-'} · label bottom ${nd.labelBottom ?? '-'}`,
      `UA: ${navigator.userAgent.slice(0, 80)}`,
    ];
    out.textContent = lines.join('\n');
    out.style.display = out.style.display === 'none' ? '' : 'none';
  });
  $id('mic-btn')?.addEventListener('click', runMicTest);
  $id('lang-modal-close')?.addEventListener('click', closeLangModal);
  $id('lang-modal')?.addEventListener('click', e => { if (e.target.id === 'lang-modal') closeLangModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLangModal(); });
  document.querySelector('.settings-version')?.addEventListener('click', openChangelog);
  $id('changelog-close')?.addEventListener('click', closeChangelog);
  $id('changelog-modal')?.addEventListener('click', e => { if (e.target.id === 'changelog-modal') closeChangelog(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeChangelog(); });
  migrateSettingsV10();   // Sprint 10: migreer dagdoel (10/20/30/50 → 50/100/150/200)
  const settings = getSettings();
  applyTheme(settings.theme || 'auto');  // Sprint 10: thema toepassen
  initPlayful();                          // v1.64: speelse modus (mascotte luistert naar antwoorden)
  initFx();                               // v1.65: geluidseffecten en trillingen
  initNameUI();                           // v1.65: naam vragen en in feedback gebruiken
  initAudio();
  setTTSRate(settings.ttsRate);
  updateStreak();

  window.app = { navigate, showToast };

  // Nav-knoppen
  document.querySelectorAll('.nav-btn[data-screen]').forEach(btn =>
    btn.addEventListener('click', () => navigate(btn.dataset.screen))
  );

  // Terug-knoppen — les-terugknop toont bevestigingsdialog
  document.querySelectorAll('[data-back]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.back;
      const inLesson = document.getElementById('screen-lesson')?.classList.contains('active');
      if (inLesson && target === 'home' && exerciseQueue.length > 0 && exerciseIndex > 0) {
        $id('exit-lesson-modal')?.classList.add('active');
      } else {
        navigate(target);
      }
    });
  });

  // Les-verlaten modal knoppen
  $id('exit-lesson-stay')?.addEventListener('click', () => {
    $id('exit-lesson-modal')?.classList.remove('active');
  });
  $id('exit-lesson-leave')?.addEventListener('click', () => {
    $id('exit-lesson-modal')?.classList.remove('active');
    navigate('home');
  });

  // Review-knop
  $id('review-btn')?.addEventListener('click', () => navigate('review'));

  // Instellingen-knop (gear icon in home header)
  $id('settings-btn')?.addEventListener('click', () => navigate('settings'));

  // Reset-knop
  $id('reset-btn')?.addEventListener('click', () => {
    if (confirm('Weet je zeker dat je alle voortgang wilt resetten? Dit kan niet ongedaan worden.')) {
      resetProgress();
      localStorage.removeItem(getLang().keys.srs);
      navigate('home');
      showToast('Voortgang gereset');
    }
  });

  // ── Installeer als app (instellingen) ─────────────────────────────────────
  const installSection = $id('settings-install-section');
  const installBtn     = $id('settings-install-btn');
  const installSub     = $id('settings-install-sub');

  if (IS_STANDALONE) {
    // Al geïnstalleerd: sectie verbergen of "al geïnstalleerd" tonen
    if (installSection) installSection.style.display = 'none';
  } else {
    if (IS_IOS) {
      if (installSub) installSub.textContent = 'Tik op het deelicoon ↑ in Safari, dan "Zet op beginscherm". Opent als volwaardige app.';
      if (installBtn) {
        installBtn.textContent = '📋 Bekijk instructies';
        installBtn.addEventListener('click', () => {
          showToast('Safari → deelicoon ↑ → "Zet op beginscherm"');
        });
      }
    } else {
      installBtn?.addEventListener('click', async () => {
        const prompt = window._deferredInstallPrompt;
        if (prompt) {
          window._deferredInstallPrompt = null;
          prompt.prompt();
          const { outcome } = await prompt.userChoice;
          if (outcome === 'accepted') {
            localStorage.setItem('vocado_install_dismissed', '1');
            $id('install-banner')?.style && ($id('install-banner').style.display = 'none');
            if (installSection) installSection.style.display = 'none';
            showToast('✅ Vocado geïnstalleerd!');
          }
        } else {
          showToast('Open Vocado in Chrome of Edge om te installeren');
        }
      });
    }
  }

  // Plaatsingstoets opnieuw doen (vanuit instellingen)
  $id('redo-placement-btn')?.addEventListener('click', () => {
    saveSettings({ placementDone: false });
    navigate('placement');
  });

  // ── Voortgang delen via herstellink ────────────────────────────────────────
  $id('share-progress-btn')?.addEventListener('click', async () => {
    const prog = getProgress();
    const compactData = {
      v: 2,
      completedLessons: prog.completedLessons,
      skippedLessons:   prog.skippedLessons  || [],
      passedMilestones: prog.passedMilestones || [],
      xp:               prog.xp,
      streak:           prog.streak,
      achievements:     prog.achievements    || []
    };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(compactData))));
    const url     = `${new URL('./', location.href).href}?herstel=${encoded}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: getLang().name + ' — mijn Vocado-voortgang',
          text:  `Ik heb ${prog.completedLessons.length} lessen voltooid en ${prog.xp} XP verdiend!`,
          url
        });
      } catch (e) { /* gebruiker heeft geannuleerd */ }
    } else {
      try {
        await navigator.clipboard.writeText(url);
        showToast('Herstellink gekopieerd! 📋');
      } catch (e) {
        showToast('Kon link niet kopiëren');
      }
    }
  });

  // ── Exporteer voortgang als back-upcode ────────────────────────────────────
  $id('export-progress-btn')?.addEventListener('click', async () => {
    const raw  = localStorage.getItem(getLang().keys.progress) || '{}';
    const code = btoa(unescape(encodeURIComponent(raw)));
    const out  = $id('export-code-output');
    try {
      await navigator.clipboard.writeText(code);
      showToast('✅ Back-upcode gekopieerd naar klembord!');
      if (out) out.style.display = 'none';
    } catch {
      // Klembord niet beschikbaar — toon de code in het tekstveld
      if (out) {
        out.style.display = 'block';
        out.value = code;
        out.select();
        showToast('Kopieer de code handmatig uit het veld hieronder');
      }
    }
  });

  // ── Importeer voortgang via geplakte code ──────────────────────────────────
  $id('import-progress-btn')?.addEventListener('click', () => {
    const code = $id('import-code-input')?.value?.trim();
    if (!code) { showToast('Plak eerst een back-upcode in het veld'); return; }
    try {
      const json = decodeURIComponent(escape(atob(code)));
      const data = JSON.parse(json);
      // Minimale validatie: moet een object zijn met bekende sleutels
      if (typeof data !== 'object' || data === null) throw new Error('Ongeldig');
      const lessen = data.completedLessons?.length ?? '?';
      const xp     = data.xp ?? '?';
      const ok = window.confirm(
        `Voortgang herstellen?\n\n${lessen} lessen voltooid · ${xp} XP\n\nJe huidige voortgang wordt overschreven.`
      );
      if (ok) {
        localStorage.setItem(getLang().keys.progress, json);
        showToast('✅ Voortgang hersteld!');
        setTimeout(() => location.reload(), 800);
      }
    } catch {
      showToast('❌ Ongeldige code — controleer of je de volledige code hebt geplakt');
    }
  });

  // ── Herstellink detecteren (?herstel=...) ─────────────────────────────────
  const herstelParam = new URLSearchParams(location.search).get('herstel');
  if (herstelParam) {
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(herstelParam))));
      if (data.v === 2 && Array.isArray(data.completedLessons)) {
        const modal = $id('restore-modal');
        if (modal) {
          const el = $id('restore-info');
          if (el) el.textContent = `${data.completedLessons.length} lessen voltooid · ${data.xp || 0} XP`;
          modal.classList.add('active');
          $id('restore-confirm')?.addEventListener('click', () => {
            localStorage.setItem(getLang().keys.progress, JSON.stringify(data));
            history.replaceState(null, '', location.pathname);
            location.reload();
          });
          $id('restore-cancel')?.addEventListener('click', () => {
            modal.classList.remove('active');
            history.replaceState(null, '', location.pathname);
          });
        }
      }
    } catch (e) {
      history.replaceState(null, '', location.pathname);
    }
  }

  // Taalkeuzescherm (nieuw), dan plaatsingstoets
  renderLangScreen();
  applyLangUI();

  // Bestaande Italiaanse gebruikers (van vóór v1.48) hebben nooit een taal gekozen: neem Italiaans aan
  if (!hasChosenLang() && isPlacementDone()) setActiveLangCode('it');

  if (!hasChosenLang())        navigate(!getName() && !getSettings().nameAsked ? 'welcome' : 'lang');
  else if (!isPlacementDone()) navigate('placement');
  else                         navigate('home');
}

init().catch(err => {
  console.error('App kon niet laden:', err);
  const screen = document.getElementById('screen-home');
  if (screen) {
    screen.classList.add('active');
    screen.innerHTML = `
      <div class="empty-state" style="height:100dvh">
        <div style="font-size:48px">⚠️</div>
        <div class="empty-title">App kon niet laden</div>
        <div class="empty-sub">${err.message}<br><br>Ververs de pagina.</div>
      </div>
    `;
  }
  document.getElementById('loading')?.classList.add('hidden');
});
