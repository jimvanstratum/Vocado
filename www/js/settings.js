import { getLang } from './lang.js?v=4';
/**
 * Settings — gebruikersinstellingen opslaan en ophalen.
 * Sprint 10: thema (auto/licht/donker), dagdoel in minuten.
 */

const SETTINGS_KEY = 'italiano_settings_v1';

const SETTINGS_DEFAULTS = {
  dagdoel:        100,   // XP dagdoel per dag (50/100/150/200 = ~5/10/15/20 min)
  ttsRate:        1.0,   // TTS spreeksnelheid (0.7 = langzaam, 1.0 = normaal, 1.3 = snel)
  placementDone:  false, // plaatsingstoets al afgerond?
  theme:          'auto', // 'auto' | 'light' | 'dark'
  playfulLevel:   'normal', // v1.70: 'normal' (af en toe een reactie) | 'max' (bij elk antwoord)
  playful:        true,   // v1.64: speelse modus (mascotte, animaties, plaatjes); uit te zetten in Instellingen
  speakingOn:     false,  // v1.73: spreekoefeningen; pas aan na een geslaagde microfoontest in Instellingen (proef)
  sounds:         true,   // v1.65: geluidseffecten (goed/fout, reeks, les afgerond)
  haptics:        true,   // v1.65: trillingen bij antwoorden (v1.70: geen knop meer in Instellingen, staat altijd aan)
  name:           '',     // v1.65: voornaam van de gebruiker (komt terug in begroeting en feedback)
  ttsGender:      'auto', // v1.65: voorkeur stem 'auto' | 'f' | 'm'
  ttsVoices:      {},     // v1.65: zelf gekozen toestelstem per taal { it: voiceURI, … }
  ttsStudio:      true    // v1.65: opgenomen studiostem gebruiken als die voor de taal beschikbaar is
};

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...SETTINGS_DEFAULTS, ...JSON.parse(raw) } : { ...SETTINGS_DEFAULTS };
  } catch { return { ...SETTINGS_DEFAULTS }; }
}

export function saveSettings(partial) {
  const updated = { ...getSettings(), ...partial };
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated)); } catch {}
  return updated;
}

/** Sprint 10: migreer oude dagdoel-waarden (10/20/30/50) naar nieuwe XP-waarden. */
export function migrateSettingsV10() {
  const s = getSettings();
  if (s.settingsMigratedV10) return;
  const oldToNew = { 10: 50, 20: 100, 30: 150, 50: 200 };
  const newDagdoel = oldToNew[s.dagdoel] || s.dagdoel;
  saveSettings({ dagdoel: newDagdoel, settingsMigratedV10: true });
}

// v1.48: plaatsingstoets per taal (Italiaans houdt de oude sleutel 'placementDone')
export function isPlacementDone()  { return !!getSettings()[getLang().keys.placement]; }
export function markPlacementDone(){ saveSettings({ [getLang().keys.placement]: true }); }

// v1.65: naam van de gebruiker. Wordt in HTML gezet, dus bij het opslaan ontdaan van tekens die opmaak kunnen breken.
export function cleanName(raw) {
  return String(raw || '').replace(/[<>&"'`\\\/{}\[\]\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
}
export function getName() { return cleanName(getSettings().name); }
export function setName(raw) { return saveSettings({ name: cleanName(raw), nameAsked: true }).name; }
