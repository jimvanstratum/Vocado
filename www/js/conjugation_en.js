/**
 * Engelse vervoegingsmotor (v1.64). Woorden staan in de woordenlijst als infinitief met 'to' ('to eat',
 * 'to get up'); de motor vervoegt het eerste woord en laat de rest staan ('gets up').
 *
 * Tijden: presente (present simple), continuous (am/is/are + -ing), past (past simple), futuro (will),
 * perfect (have/has + voltooid deelwoord, v1.65).
 * A1 oefent alleen de present simple: daar zit het leerpunt in de derde persoon (he/she eats).
 * Bij twijfel over een onregelmatig werkwoord: toevoegen aan IRREG_PAST of EXCLUDE, nooit laten gokken.
 */

// Alles zit in één afgesloten blok: de productie-build (build.py) plakt alle modules in één bestand,
// en daar mogen hulpnamen als P, C of split niet botsen met die van andere modules.
const EnConj = (() => {
  const EN_PRONOUNS = ['I', 'you', 'he/she', 'we', 'you (meervoud)', 'they'];
  const EN_TENSE_LABELS = {
    presente:   'present simple (tegenwoordige tijd)',
    continuous: 'present continuous (nu bezig)',
    past:       'past simple (verleden tijd)',
    futuro:     'future met will (toekomende tijd)',
    perfect:    'present perfect (voltooide tijd)',
  };

  // Onpersoonlijk of geen gewoon werkwoord: niet als vervoegoefening
  const EXCLUDE = new Set(['rain', 'snow', 'can', 'must', 'may', 'should', 'will',
    // v1.66: gebeurt vanzelf of hoort bij een dier/plant ('I happen', 'I purr' zijn geen zinnige oefening)
    'happen', 'occur', 'cost', 'bloom', 'wilt', 'bark', 'purr', 'date',
    // geen werkwoord: 'to some extent', 'to whom it may concern'
    'some', 'whom']);
  // Uitdrukkingen waarbij het onderwerp een ding is ('the war broke out'): niet met I/you/we oefenen
  const NO_PERSON = new Set(['to die out', 'to take place', 'to break out', 'to come true']);
  // Toestand als geheel: geen present continuous ('is having a lot in common' is fout)
  const STATIVE_PHRASE = /^to (have (a lot in common|green fingers)|look like|get on well with)$/;
  // Toestandswerkwoorden: geen present continuous ('is knowing' is fout)
  const STATIVE = new Set(['be', 'know', 'believe', 'belong', 'own', 'owe', 'seem', 'need', 'want', 'like', 'understand', 'misunderstand',
    'mind', 'suppose', 'doubt', 'deserve', 'mean', 'agree', 'disagree', 'remember', 'forget', 'wish', 'trust', 'fear', 'matter',
    'suit', 'fit', 'tend', 'reckon', 'assume', 'realise', 'recall', 'appear', 'dare', 'fancy', 'weigh', 'intend', 'regret']);

  const BE_PRES = ['am', 'are', 'is', 'are', 'are', 'are'];
  const BE_PAST = ['was', 'were', 'was', 'were', 'were', 'were'];

  // Onregelmatige verleden tijd; meerdere vormen = alle goed (eerste is de voorkeursvorm, Brits)
  const IRREG_PAST = {
    have: ['had'], do: ['did'], go: ['went'], eat: ['ate'], drink: ['drank'], see: ['saw'], come: ['came'], get: ['got'], give: ['gave'],
    take: ['took'], make: ['made'], say: ['said'], tell: ['told'], know: ['knew'], think: ['thought'], buy: ['bought'], bring: ['brought'],
    write: ['wrote'], read: ['read'], speak: ['spoke'], sleep: ['slept'], run: ['ran'], swim: ['swam'], sing: ['sang'], sit: ['sat'],
    stand: ['stood'], find: ['found'], lose: ['lost'], leave: ['left'], meet: ['met'], pay: ['paid'], put: ['put'], cut: ['cut'], let: ['let'],
    feel: ['felt'], keep: ['kept'], hear: ['heard'], teach: ['taught'], understand: ['understood'], begin: ['began'], break: ['broke'],
    choose: ['chose'], drive: ['drove'], fly: ['flew'], forget: ['forgot'], wear: ['wore'], win: ['won'], send: ['sent'], spend: ['spent'],
    build: ['built'], catch: ['caught'], fall: ['fell'], grow: ['grew'], hold: ['held'], ride: ['rode'], sell: ['sold'], wake: ['woke'],
    draw: ['drew'], throw: ['threw'], hide: ['hid'], hurt: ['hurt'], shut: ['shut'], lend: ['lent'], mean: ['meant'], ring: ['rang'],
    rise: ['rose'], shine: ['shone'], sweep: ['swept'], cost: ['cost'], hit: ['hit'], become: ['became'], blow: ['blew'], bite: ['bit'],
    feed: ['fed'], fight: ['fought'], freeze: ['froze'], hang: ['hung'], lie: ['lay'], light: ['lit'], shake: ['shook'], shoot: ['shot'],
    steal: ['stole'], stick: ['stuck'], swing: ['swung'], tear: ['tore'], lead: ['led'], lay: ['laid'], set: ['set'], quit: ['quit'],
    learn: ['learned', 'learnt'], dream: ['dreamed', 'dreamt'], smell: ['smelled', 'smelt'], spell: ['spelled', 'spelt'],
    burn: ['burned', 'burnt'], spill: ['spilled', 'spilt'], lean: ['leaned', 'leant'],
    // v1.66 (A2/B1)
    beat: ['beat'], bleed: ['bled'], deal: ['dealt'], dig: ['dug'], forbid: ['forbade'], forgive: ['forgave'], spread: ['spread'],
    misunderstand: ['misunderstood'], overcome: ['overcame'], overtake: ['overtook'], rebuild: ['rebuilt'], rewrite: ['rewrote'],
    undo: ['undid'], unwind: ['unwound'], withdraw: ['withdrew'],
  };
  // Voltooid deelwoord waar dat afwijkt van de verleden tijd (anders: zelfde vorm als de past simple)
  const IRREG_PP = {
    be: ['been'], do: ['done'], go: ['gone'], eat: ['eaten'], drink: ['drunk'], see: ['seen'], come: ['come'], give: ['given'], take: ['taken'],
    know: ['known'], write: ['written'], speak: ['spoken'], run: ['run'], swim: ['swum'], sing: ['sung'], begin: ['begun'], break: ['broken'],
    choose: ['chosen'], drive: ['driven'], fly: ['flown'], forget: ['forgotten'], wear: ['worn'], fall: ['fallen'], grow: ['grown'], ride: ['ridden'],
    wake: ['woken'], draw: ['drawn'], throw: ['thrown'], hide: ['hidden'], ring: ['rung'], rise: ['risen'], become: ['become'], blow: ['blown'],
    bite: ['bitten'], freeze: ['frozen'], lie: ['lain'], shake: ['shaken'], steal: ['stolen'], tear: ['torn'], show: ['shown', 'showed'], get: ['got'],
    beat: ['beaten'], forbid: ['forbidden'], forgive: ['forgiven'], overcome: ['overcome'], overtake: ['overtaken'], rewrite: ['rewritten'],
    undo: ['undone'], withdraw: ['withdrawn'], prove: ['proved', 'proven'], mow: ['mown', 'mowed'],
  };
  const HAVE_PRES = ['have', 'have', 'has', 'have', 'have', 'have'];

  // Eindmedeklinker verdubbelen vóór -ing/-ed (Brits: ook travel → travelling)
  const DOUBLE = new Set(['run', 'sit', 'swim', 'stop', 'get', 'put', 'shop', 'cut', 'plan', 'begin', 'win', 'hit', 'let', 'chat', 'clap', 'drop',
    'hug', 'jog', 'nod', 'rub', 'skip', 'step', 'tap', 'travel', 'forget', 'prefer', 'shut', 'dig', 'beg', 'grab', 'hop', 'knit', 'wrap',
    'slip', 'trip', 'spin', 'plug', 'stir', 'refer', 'set', 'quit', 'cancel', 'fit', 'pat', 'pet', 'rob', 'tip', 'zip', 'swap',
    'chop', 'crop', 'log', 'mop', 'nag', 'sum', 'occur', 'admit', 'forbid', 'regret', 'transfer', 'fulfil', 'quarrel', 'worship']);

  /** Splits 'to get up' → { verb: 'get', rest: ' up' }; null als het geen infinitief met 'to' is. */
  function split(it) {
    const m = /^to ([a-z]+)((?: [a-z']+)*)$/.exec((it || '').trim().toLowerCase());
    return m ? { verb: m[1], rest: m[2] } : null;
  }

  function enIsConjugatable(it) {
    const s = split(it);
    // 'to brush your teeth': het bezittelijk voornaamwoord zou mee moeten veranderen (his/her), dus overslaan
    return !!s && !EXCLUDE.has(s.verb) && !NO_PERSON.has((it || '').trim().toLowerCase()) && !/ (your|my|one's)( |$)/.test(s.rest) && !(s.verb === 'be' && / born$/.test(s.rest));
  }
  function enCanUseTense(it, tense) { return enIsConjugatable(it) && (tense in EN_TENSE_LABELS); }

  function third(v) {
    if (v === 'be') return 'is';
    if (v === 'have') return 'has';
    if (/(s|sh|ch|x|z|o)$/.test(v)) return v + 'es';              // watches, goes, does, washes
    if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';      // studies (maar: plays)
    return v + 's';
  }
  function ing(v) {
    if (v === 'be') return 'being';
    if (/ie$/.test(v)) return v.slice(0, -2) + 'ying';            // lie → lying
    if (/[^eoy]e$/.test(v)) return v.slice(0, -1) + 'ing';        // make → making (maar: see → seeing)
    if (DOUBLE.has(v)) return v + v.slice(-1) + 'ing';            // run → running
    return v + 'ing';
  }
  function pastForms(v, p) {
    if (v === 'be') return [BE_PAST[p]];
    if (IRREG_PAST[v]) return IRREG_PAST[v];
    if (/e$/.test(v)) return [v + 'd'];                           // like → liked
    if (/[^aeiou]y$/.test(v)) return [v.slice(0, -1) + 'ied'];    // study → studied
    if (DOUBLE.has(v)) return [v + v.slice(-1) + 'ed'];           // stop → stopped
    return [v + 'ed'];
  }

  /** Geaccepteerde antwoorden voor persoon p (eerste = canoniek). */
  function enConjugateAccepted(it, p, tense = 'presente') {
    const s = split(it);
    if (!s) return [it];
    const { verb, rest } = s;
    if (tense === 'continuous') return [`${BE_PRES[p]} ${ing(verb)}${rest}`];
    if (tense === 'past')       return pastForms(verb, p).map(f => f + rest);
    if (tense === 'futuro')     return [`will ${verb}${rest}`];
    if (tense === 'perfect')    return (IRREG_PP[verb] || pastForms(verb, 2)).map(f => `${HAVE_PRES[p]} ${f}${rest}`);
    if (verb === 'be')          return [BE_PRES[p] + rest];
    return [(p === 2 ? third(verb) : verb) + rest];
  }

  /**
   * Tijdkeuze per niveau en les, afgestemd op de grammatica-opbouw van de lessen:
   * A1 alleen present simple; A2: past simple vanaf les 62, will vanaf les 64, present perfect vanaf les 91;
   * B1: alles.
   */
  function enPickTense(word) {
    if (word.level === 'A1') return 'presente';
    const n = word.lesson || 0, r = Math.random();
    const opts = word.level === 'A2'
      ? [['presente', 0.3], ['continuous', 0.15], ['past', n >= 62 ? 0.3 : 0], ['futuro', n >= 64 ? 0.1 : 0], ['perfect', n >= 91 ? 0.15 : 0]]
      : [['presente', 0.2], ['continuous', 0.15], ['past', 0.3], ['futuro', 0.1], ['perfect', 0.25]];
    if (STATIVE.has(split(word.it)?.verb) || STATIVE_PHRASE.test((word.it || '').trim().toLowerCase())) opts[1][1] = 0;
    const total = opts.reduce((sum, [, w]) => sum + w, 0);
    let acc = 0;
    for (const [t, w] of opts) { acc += w / total; if (r < acc) return t; }
    return 'presente';
  }

  /** In het Engels verschilt alleen he/she; kies die persoon daarom vaker dan toeval. */
  function enPickPerson(it) {
    if (split(it)?.verb === 'be') return Math.floor(Math.random() * 6);
    return Math.random() < 0.5 ? 2 : [0, 1, 3, 5][Math.floor(Math.random() * 4)];
  }

  /** Plausibele foute vormen voor meerkeuze (de echte vormen van andere personen zijn er in het Engels te weinig). */
  function enDistractors(it, p, tense = 'presente') {
    const s = split(it);
    if (!s) return [];
    const { verb, rest } = s;
    const right = new Set(enConjugateAccepted(it, p, tense));
    const otherBe = BE_PRES[p] === 'is' ? 'are' : 'is';
    let cand;
    if (verb === 'be' && tense === 'presente') cand = ['am', 'are', 'is', 'be'];
    else if (tense === 'presente')   cand = [verb, third(verb), ing(verb), `to ${verb}`];
    else if (tense === 'continuous') cand = [`${BE_PRES[p]} ${verb}`, ing(verb), `${otherBe} ${ing(verb)}`, verb];
    else if (tense === 'perfect')    cand = [`${HAVE_PRES[p] === 'has' ? 'have' : 'has'} ${(IRREG_PP[verb] || pastForms(verb, 2))[0]}`, `${HAVE_PRES[p]} ${verb}`, pastForms(verb, p)[0], `${HAVE_PRES[p]} ${ing(verb)}`, IRREG_PP[verb] ? `${HAVE_PRES[p]} ${pastForms(verb, 2)[0]}` : `${BE_PRES[p]} ${pastForms(verb, 2)[0]}`];
    else if (tense === 'past')       cand = [verb, third(verb), ing(verb), IRREG_PAST[verb] ? `${verb}ed` : `${verb}`, verb === 'be' ? (BE_PAST[p] === 'was' ? 'were' : 'was') : `did ${verb}ed`];
    else                             cand = [`will ${third(verb)}`, verb, `will ${ing(verb)}`, third(verb)];
    return [...new Set(cand.map(f => f + rest))].filter(f => !right.has(f));
  }

  return { EN_PRONOUNS, EN_TENSE_LABELS, enIsConjugatable, enCanUseTense, enConjugateAccepted, enPickTense, enPickPerson, enDistractors };
})();

export const EN_PRONOUNS = EnConj.EN_PRONOUNS;
export const EN_TENSE_LABELS = EnConj.EN_TENSE_LABELS;
export const enIsConjugatable = EnConj.enIsConjugatable;
export const enCanUseTense = EnConj.enCanUseTense;
export const enConjugateAccepted = EnConj.enConjugateAccepted;
export const enPickTense = EnConj.enPickTense;
export const enPickPerson = EnConj.enPickPerson;
export const enDistractors = EnConj.enDistractors;
