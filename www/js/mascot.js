/**
 * Mascot — de Vocado-avocado als bewegende mascotte (v1.64, 'speelse modus').
 *
 * De vormen komen uit het echte logo (www/icon.svg), maar dan in losse onderdelen: lijf, pit, gezicht,
 * armen en benen. Het logo heeft één gezamenlijke donkere omtrek; hier krijgt elk onderdeel zijn eigen
 * omtrek (stroke), zodat armen en benen los kunnen bewegen. Elk bewegend onderdeel zit in een draaipunt-
 * groep (translate → groep → translate terug), zodat de CSS-animaties in index.html alleen `transform`
 * hoeven te zetten en niet afhankelijk zijn van transform-origin-gedrag in SVG (Safari).
 *
 * Alles hier is uitgeschakeld als de instelling 'Speelse modus' uit staat: isPlayful() is dan false en
 * de aanroepers tonen de gewone weergave.
 */

import { getSettings, saveSettings, getName } from './settings.js?v=26';

// Alles zit in één afgesloten blok: de productie-build (build.py) plakt alle modules in één bestand,
// en daar mogen hulpnamen als P, C of split niet botsen met die van andere modules.
const Mascot = (() => {
  // ── Vormen uit het logo ──────────────────────────────────────────────────────
  const P = {
    rim: 'M504.806 153.202C505.906 153.013 507.029 153.009 508.151 152.959C537.137 151.472 565.511 161.655 586.937 181.232C595.321 188.917 602.365 197.946 607.781 207.946C623.845 236.955 623.201 264.255 630.703 295.327C638.398 327.194 658.139 356.651 676.721 383.015C700.266 416.42 713.262 455.321 714.971 496.16C717.609 550.798 698.482 604.255 661.782 644.818C626.134 683.552 576.635 708.302 523.778 710.566C516.374 711.348 506.255 710.942 498.837 710.388C459.01 707.252 421.034 692.262 389.802 667.35C347.553 633.93 320.31 585.096 314.066 531.59C307.793 478.593 321.515 425.907 351.673 382.419C367.58 359.481 381.357 339.883 391.586 313.663C407.725 272.295 400.758 228.667 430.542 192.657C450.481 168.548 474.17 156.577 504.806 153.202Z',
    flesh: 'M506.4 181.204C527.255 178.535 551.177 187.007 566.792 200.731C592.635 223.445 596.065 254.541 601.076 286.314C603.433 301.264 608.254 317.117 614.015 331.117C624.548 357.162 640.631 377.378 655.74 400.547C674.528 428.82 685.552 461.536 687.708 495.414C691.026 542.849 675.233 589.64 643.85 625.363C612.944 660.098 569.534 681.172 523.125 683.971C371.719 689.018 291.174 524.934 371.429 402.267C388.27 376.525 405.458 354.187 416.551 325.078C421.186 312.779 424.732 300.097 427.148 287.177C432.456 259.408 432.805 233.939 451.652 210.528C465.443 193.397 484.627 183.514 506.4 181.204Z',
    pit: 'M390.692 528.994C381.784 478.914 404.134 428.434 447.199 401.365C490.263 374.296 545.441 376.043 586.707 405.784C632.382 438.703 650.39 498.109 630.68 550.848C610.97 603.587 558.414 636.622 502.345 631.516C446.275 626.41 400.551 584.425 390.692 528.994Z',
    pitShade: 'M586.707 405.784C632.382 438.703 650.39 498.109 630.68 550.848C610.97 603.587 558.414 636.622 502.345 631.516C446.275 626.41 400.551 584.425 390.692 528.994C391.23 528.403 390.876 528.615 391.834 528.512C392.938 529.647 396.128 536.733 397.337 538.901C399.539 542.845 401.972 546.655 404.623 550.312C442.24 601.645 510.957 611.694 562.165 574.337C607.346 541.378 623.156 480.169 599.982 429.383C596.346 421.415 590.555 415.072 586.467 407.461C586.547 406.902 586.627 406.343 586.707 405.784Z',
    pitLight: 'M457.869 420.176C502.062 416.592 496.067 480.052 451.864 488.466C443.993 488.854 436.459 488.335 429.939 483.197C419.376 474.907 418.459 460.017 423.297 448.336C429.415 433.566 441.752 422.248 457.869 420.176Z',
    mouth: 'M487.925 330.111C496.66 330.369 504.093 334.74 513.221 334.668C517.17 334.653 521.108 334.245 524.976 333.452C535.814 331.135 553.962 324.403 551.838 345.018C550.998 353.168 545.026 360.751 538.532 365.62C534.14 368.607 529.226 370.739 524.045 371.906C513.424 374.242 502.006 372.456 492.289 366.473C482.94 360.717 472.897 346.116 479.506 334.959C481.234 332.044 484.628 330.783 487.925 330.111Z',
    tongue: 'M510.93 351.626C521.466 350.285 529.587 352.779 537.854 359.312C531.96 363.636 527.353 365.385 520.377 367.158C508.971 368.512 502.241 366.17 492.709 360.259C499.68 355.198 502.605 353.395 510.93 351.626Z',
    eyeR: 'M564.51 284.678C574.92 282.447 585.175 289.052 587.45 299.453C589.725 309.853 583.164 320.136 572.773 322.455C562.319 324.789 551.96 318.179 549.672 307.716C547.383 297.252 554.037 286.922 564.51 284.678Z',
    eyeRhi: 'M560.549 291.8C563.579 290.787 566.856 292.425 567.865 295.456C568.874 298.488 567.232 301.763 564.199 302.768C561.172 303.771 557.904 302.132 556.897 299.107C555.89 296.081 557.524 292.811 560.549 291.8Z',
    eyeL: 'M456.711 284.693C467.068 282.717 477.082 289.458 479.15 299.797C481.218 310.136 474.567 320.21 464.246 322.37C453.795 324.557 443.566 317.803 441.472 307.333C439.378 296.863 446.223 286.694 456.711 284.693Z',
    eyeLhi: 'M452.888 291.655C455.997 291.179 458.911 293.293 459.423 296.397C459.935 299.5 457.856 302.438 454.759 302.987C452.723 303.348 450.65 302.586 449.331 300.993C448.013 299.4 447.653 297.22 448.389 295.288C449.126 293.355 450.844 291.968 452.888 291.655Z',
    armR: 'M805.951 319.977C823.685 318.923 807.034 342.019 812.017 347.797C820.724 350.999 832.47 319.195 841.614 337.701C843.96 342.45 826.719 355.424 823.761 359.253C823.31 360.836 823.374 360.733 823.866 362.325C829.087 366.72 840.603 355.425 845.099 361.419C846.426 371.832 828.339 373.655 825.047 378.466C819.545 386.509 815.522 387.591 806.567 390.601C804.173 395.092 802.015 402.104 798.96 407.92C787.087 431.011 768.129 449.69 744.864 461.22C742.586 462.427 740.124 463.441 737.756 464.477C736.344 457.396 735.403 452.497 733.327 445.585C758.351 430.332 776.272 403.892 783.671 375.79C780.61 364.594 772.979 359.131 768.678 349.553C764.318 339.844 776.073 339.852 780.597 346.355C781.265 347.315 786.506 352.977 786.892 353.158C795.267 357.076 800.596 358.87 800.701 369.614C800.772 372.756 800.405 378.779 805.356 378.066C808.569 375.908 808.537 372.206 808.193 368.778C807.115 358.042 802.55 352.082 792.837 348.078C797.539 339.168 799.904 325.186 805.951 319.977Z',
    armL: 'M219.916 319.987C224.178 320.072 226.239 321.818 227.899 325.627C231.09 332.947 233.342 340.768 236.584 348.116C227.8 352.621 221.164 358.868 221.408 369.344C221.482 372.562 221.769 375.982 224.153 378.33C230.605 379.831 227.948 368.566 228.676 365.757C230.097 360.281 238.021 355.541 242.571 352.289C247.247 348.947 256.288 336.441 261.638 344.485C263.614 347.507 259.404 353.329 257.458 355.835C252.324 362.446 248.711 367.409 246.008 375.395C254.138 404.347 269.482 428.281 295.143 444.482C293.288 451.161 292.109 457.191 290.791 463.997L285.706 461.709C253.929 446.202 236.258 422.819 223.187 390.932C212.04 387.205 210.04 385.86 203.062 376.491C198.011 374.482 178.945 367.88 185.441 360.479C190.342 354.896 201.328 368.468 206.18 361.863C206.557 354.786 183.391 344.918 188.81 336.041C198.005 320.98 209.147 350.93 217.437 347.87C223.665 341.297 207.332 327.243 219.916 319.987Z',
    legR: 'M616.307 711.53C620.596 722.863 618.374 750.375 616.947 762.986C623.913 765.119 630.817 766.878 636.643 771.428C639.802 772.72 647.925 785.217 643.451 788.122C635.738 793.128 609.902 792.348 601.622 791.68C592.995 791.18 573.48 789.922 573.415 778.243C573.322 761.556 573.834 745.208 571.506 728.582C587.025 724.575 602.051 718.856 616.307 711.53Z',
    legL: 'M421.741 716.146C435.268 723.092 452.442 727.807 467.168 731.266C466.628 737.732 466.088 744.981 465.798 751.416C464.516 779.857 472.982 789.072 438.623 791.472C425.553 792.301 410.399 792.883 397.756 789.339C394.821 788.192 393.397 786.392 394.275 783.283C398.061 769.89 410.609 766.772 421.918 763.088C421.78 758.161 420.673 751.626 420.386 746.366C419.788 735.391 420.338 726.854 421.741 716.146Z',
    stem: 'M501.764 126.866C501.348 115.146 496.783 96.5187 506.093 87.8306C530.429 65.1197 526.643 115.694 526.699 127.035C517.848 126.447 510.618 126.465 501.764 126.866Z'
  };
  const C = { dark: '#384F35', rim: '#819F60', flesh: '#E1D06E', pit: '#784934', pitShade: '#54352A', pitLight: '#A26B4D',
              pink: '#E59796', red: '#E0566B', gold: '#F2C94C', white: '#FEFEFE', navy: '#2B3A55', blue: '#5BB8D4' };
  const OUT = `stroke="${C.dark}" stroke-width="22" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke"`;
  const LINE = `fill="none" stroke="${C.dark}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"`;
  const ACC = `stroke="${C.dark}" stroke-width="10" stroke-linejoin="round" stroke-linecap="round"`;

  /** Draaipunt-groep: `cls` draait/schaalt rond (x, y). */
  const piv = (cls, x, y, inner) => `<g transform="translate(${x} ${y})"><g class="${cls}"><g transform="translate(${-x} ${-y})">${inner}</g></g></g>`;

  // ── Gezichten ────────────────────────────────────────────────────────────────
  const EYE_L = { x: 460, y: 304 }, EYE_R = { x: 568.5, y: 303.5 };
  const eyeOpen = (side) => side === 'l'
    ? `<path fill="${C.dark}" d="${P.eyeL}"/><path fill="${C.white}" d="${P.eyeLhi}"/>`
    : `<path fill="${C.dark}" d="${P.eyeR}"/><path fill="${C.white}" d="${P.eyeRhi}"/>`;
  const eyeArc  = (e, up = true) => `<path ${LINE} d="M${e.x - 21} ${e.y + (up ? 8 : -4)}Q${e.x} ${e.y + (up ? -24 : 20)} ${e.x + 21} ${e.y + (up ? 8 : -4)}"/>`;
  const eyeHeart = (e) => `<path fill="${C.red}" stroke="${C.dark}" stroke-width="6" stroke-linejoin="round" d="M${e.x} ${e.y + 24}C${e.x - 44} ${e.y - 4} ${e.x - 20} ${e.y - 34} ${e.x} ${e.y - 12}C${e.x + 20} ${e.y - 34} ${e.x + 44} ${e.y - 4} ${e.x} ${e.y + 24}Z"/>`;
  const starPts = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
    return `${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  const eyeStar = (e) => `<polygon fill="${C.dark}" points="${starPts(e.x, e.y, 30, 13)}"/><circle cx="${e.x - 6}" cy="${e.y - 7}" r="5" fill="${C.white}"/>`;
  const eyePair = (l, r) => piv('mas-eye', EYE_L.x, EYE_L.y, l) + piv('mas-eye', EYE_R.x, EYE_R.y, r);

  const mouthOpen  = `<path fill="${C.dark}" d="${P.mouth}"/><path fill="${C.pink}" d="${P.tongue}"/>`;
  const mouthSmile = `<path ${LINE} d="M486 338Q513 370 540 338"/>`;
  const mouthO     = `<ellipse cx="513" cy="352" rx="17" ry="21" fill="${C.dark}"/><ellipse cx="513" cy="360" rx="9" ry="9" fill="${C.pink}"/>`;
  const mouthWavy  = `<path ${LINE} d="M484 354q9.5 -12 19 0t19 0t19 0"/>`;
  const mouthGrin  = `<g transform="translate(513.5 345) scale(1.28) translate(-513.5 -349)">${mouthOpen}</g>`;
  const mouthTongue = `<path ${LINE} d="M486 338Q513 368 540 338"/><path fill="${C.pink}" stroke="${C.dark}" stroke-width="7" stroke-linejoin="round" d="M506 356h26v10a13 13 0 0 1 -26 0z"/>`;
  const mouthSmall = `<path ${LINE} d="M497 348Q513 360 529 348"/>`;
  const blush = `<ellipse cx="418" cy="342" rx="21" ry="12" fill="${C.pink}" opacity=".75"/><ellipse cx="609" cy="342" rx="21" ry="12" fill="${C.pink}" opacity=".75"/>`;
  const sweat = `<path class="mas-sweat" fill="${C.blue}" stroke="${C.dark}" stroke-width="6" stroke-linejoin="round" d="M650 232c14 22 20 32 20 42a20 20 0 0 1 -40 0c0 -10 6 -20 20 -42z"/>`;
  const brows = `<path ${LINE} d="M438 262l42 12M591 262l-42 12"/>`;

  const FACES = {
    happy:  () => eyePair(eyeOpen('l'), eyeOpen('r')) + mouthOpen,
    joy:    () => eyePair(eyeArc(EYE_L), eyeArc(EYE_R)) + mouthGrin + blush,
    wink:   () => eyePair(eyeOpen('l'), eyeArc(EYE_R)) + mouthOpen + blush,
    wow:    () => eyePair(`<g transform="translate(${EYE_L.x} ${EYE_L.y}) scale(1.28) translate(${-EYE_L.x} ${-EYE_L.y})">${eyeOpen('l')}</g>`,
                          `<g transform="translate(${EYE_R.x} ${EYE_R.y}) scale(1.28) translate(${-EYE_R.x} ${-EYE_R.y})">${eyeOpen('r')}</g>`) + mouthO,
    love:   () => eyePair(eyeHeart(EYE_L), eyeHeart(EYE_R)) + mouthOpen + blush,
    star:   () => eyePair(eyeStar(EYE_L), eyeStar(EYE_R)) + mouthGrin,
    tongue: () => eyePair(eyeArc(EYE_L), eyeOpen('r')) + mouthTongue,
    cool:   () => mouthSmile,                                      // ogen zitten achter de zonnebril
    oops:   () => eyePair(eyeOpen('l'), eyeOpen('r')) + mouthWavy + sweat,
    hmm:    () => eyePair(eyeOpen('l'), eyeOpen('r')) + mouthSmall,
    brave:  () => eyePair(eyeOpen('l'), eyeOpen('r')) + brows + mouthSmile,
    // v1.65: zes extra gezichten
    laugh:  () => eyePair(eyeArc(EYE_L), eyeArc(EYE_R)) + mouthGrin + blush +
                  `<path fill="${C.blue}" d="M420 300q-16 20 -6 32q14 8 20 -8zM608 300q16 20 6 32q-14 8 -20 -8z"/>`,
    smirk:  () => eyePair(eyeOpen('l'), eyeOpen('r')) + `<path ${LINE} d="M544 256l44 -10"/><path ${LINE} d="M490 344Q520 364 546 334"/>`,
    dizzy:  () => eyePair(`<path ${LINE} d="M442 286l36 36M478 286l-36 36"/>`, `<path ${LINE} d="M550 286l36 36M586 286l-36 36"/>`) + mouthWavy,
    shock:  () => eyePair(`<g transform="translate(${EYE_L.x} ${EYE_L.y}) scale(1.42) translate(${-EYE_L.x} ${-EYE_L.y})">${eyeOpen('l')}</g>`,
                          `<g transform="translate(${EYE_R.x} ${EYE_R.y}) scale(1.42) translate(${-EYE_R.x} ${-EYE_R.y})">${eyeOpen('r')}</g>`) +
                  `<g transform="translate(513 354) scale(1.3) translate(-513 -352)">${mouthO}</g>`,
    proud:  () => eyePair(eyeArc(EYE_L), eyeArc(EYE_R)) + mouthSmile + blush,
    think:  () => eyePair(eyeOpen('l'), eyeOpen('r')) + `<path ${LINE} d="M440 262l40 -6"/>` + mouthSmall +
                  `<text class="mas-zzz" x="640" y="214" font-size="96" font-weight="800" fill="${C.dark}" font-family="inherit">?</text>`,
    sleep:  () => eyePair(eyeArc(EYE_L, false), eyeArc(EYE_R, false)) + mouthSmall +
                  `<text class="mas-zzz" x="640" y="210" font-size="72" font-weight="800" fill="${C.dark}" font-family="inherit">z</text>` +
                  `<text class="mas-zzz mas-zzz2" x="690" y="150" font-size="54" font-weight="800" fill="${C.dark}" font-family="inherit">z</text>`,
  };

  // ── Accessoires ──────────────────────────────────────────────────────────────
  // Hoeden zitten op de kruin (± y 170), handdingen bewegen mee met de arm. v1.65: 11 erbij (24 in totaal).
  const PURPLE = '#7A5BB5', DARKGLASS = '#20262B';
  const HATS = {
    party: `<g transform="rotate(-9 512 190)"><path fill="${C.red}" ${ACC} d="M436 196L512 -16L588 196Z"/>
            <path fill="none" stroke="${C.gold}" stroke-width="13" stroke-linecap="round" d="M471 110l66 -22M455 158l102 -34"/>
            <circle cx="512" cy="-22" r="24" fill="${C.gold}" ${ACC}/><path fill="${C.white}" ${ACC} d="M428 186h168a10 10 0 0 1 0 22h-168a10 10 0 0 1 0 -22z"/></g>`,
    crown: `<path fill="${C.gold}" ${ACC} d="M430 196L418 84L470 134L512 58L554 134L606 84L594 196Z"/>
            <circle cx="512" cy="160" r="13" fill="${C.red}"/><circle cx="462" cy="166" r="9" fill="${C.blue}"/><circle cx="562" cy="166" r="9" fill="${C.blue}"/>`,
    grad:  `<path fill="${C.navy}" ${ACC} d="M446 138v52q66 34 132 0v-52z"/><path fill="${C.navy}" ${ACC} d="M512 76L662 132L512 188L362 132Z"/>
            <path fill="none" stroke="${C.gold}" stroke-width="9" stroke-linecap="round" d="M512 132L632 142V214"/><path fill="${C.gold}" ${ACC} d="M620 214h24l6 44h-36z"/>`,
    chef:  `<path fill="${C.white}" ${ACC} d="M440 196v-58a54 54 0 0 1 14 -104a66 66 0 0 1 116 0a54 54 0 0 1 14 104v58z"/><path fill="none" stroke="${C.dark}" stroke-width="8" stroke-linecap="round" d="M440 160h144"/>`,
    beanie:`<path fill="${C.red}" ${ACC} d="M424 190c0 -116 176 -116 176 0z"/><path fill="${C.white}" ${ACC} d="M414 178h196a12 12 0 0 1 0 30h-196a12 12 0 0 1 0 -30z"/><circle cx="512" cy="96" r="24" fill="${C.white}" ${ACC}/>`,
    tophat:`<path fill="${C.navy}" ${ACC} d="M448 180v-136a10 10 0 0 1 10 -10h108a10 10 0 0 1 10 10v136z"/><path fill="${C.red}" d="M453 140h118v32h-118z"/>
            <path fill="${C.navy}" ${ACC} d="M396 174h232a12 12 0 0 1 0 28h-232a12 12 0 0 1 0 -28z"/>`,
    cowboy:`<path fill="${C.pitLight}" ${ACC} d="M350 196q20 -34 76 -22q10 -110 86 -92q76 -18 86 92q56 -12 76 22q-162 34 -324 0z"/>
            <path fill="${C.pitShade}" d="M430 150q82 18 164 0v20q-82 18 -164 0z"/>`,
    pirate:`<path fill="${DARKGLASS}" ${ACC} d="M376 200q30 -150 136 -128q106 -22 136 128q-136 -44 -272 0z"/>
            <circle cx="512" cy="132" r="19" fill="${C.white}"/><path fill="none" stroke="${C.white}" stroke-width="9" stroke-linecap="round" d="M478 164l68 22M546 164l-68 22"/>`,
    wizard:`<path fill="${PURPLE}" ${ACC} d="M432 196Q470 60 560 -60Q566 60 596 196Z"/><path fill="${PURPLE}" ${ACC} d="M388 184h252a12 12 0 0 1 0 28h-252a12 12 0 0 1 0 -28z"/>
            <polygon fill="${C.gold}" points="${starPts(520, 110, 22, 10)}"/><polygon fill="${C.gold}" points="${starPts(548, 20, 13, 6)}"/><circle cx="486" cy="158" r="7" fill="${C.gold}"/>`,
  };
  // Onder de ogen (masker) en over het gezicht (brillen, snor)
  const UNDERFACE = {
    mask: `<path fill="${C.red}" ${ACC} d="M402 280q111 -34 222 0q10 30 0 52q-56 20 -111 -6q-55 26 -111 6q-10 -22 0 -52z"/>`,
  };
  const FACEWEAR = {
    shades: `<path fill="${DARKGLASS}" ${ACC} d="M420 280h78a10 10 0 0 1 10 10v20a28 28 0 0 1 -28 28h-42a28 28 0 0 1 -28 -28v-20a10 10 0 0 1 10 -10zM530 280h78a10 10 0 0 1 10 10v20a28 28 0 0 1 -28 28h-42a28 28 0 0 1 -28 -28v-20a10 10 0 0 1 10 -10z"/>
             <path fill="none" stroke="${C.dark}" stroke-width="10" d="M506 292h28"/><path fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55" d="M436 296l16 -8M546 296l16 -8"/>`,
    glasses: `<circle cx="${EYE_L.x}" cy="${EYE_L.y}" r="36" fill="#fff" fill-opacity=".28" ${ACC}/><circle cx="${EYE_R.x}" cy="${EYE_R.y}" r="36" fill="#fff" fill-opacity=".28" ${ACC}/>
             <path fill="none" stroke="${C.dark}" stroke-width="10" stroke-linecap="round" d="M496 300q18 -12 36 0M424 296l-28 -10M604 296l28 -10"/>`,
    moustache: `<path fill="${C.pitShade}" stroke="${C.dark}" stroke-width="6" stroke-linejoin="round" d="M513 330c-12 -18 -44 -12 -62 8c22 10 46 8 62 -4c16 12 40 14 62 4c-18 -20 -50 -26 -62 -8z"/>`,
    headphones: `<path fill="none" stroke="${C.dark}" stroke-width="20" stroke-linecap="round" d="M352 300C352 40 672 40 672 300"/>
             <path fill="${C.red}" ${ACC} d="M326 262h34a12 12 0 0 1 12 12v76a12 12 0 0 1 -12 12h-34a12 12 0 0 1 -12 -12v-76a12 12 0 0 1 12 -12zM664 262h34a12 12 0 0 1 12 12v76a12 12 0 0 1 -12 12h-34a12 12 0 0 1 -12 -12v-76a12 12 0 0 1 12 -12z"/>`,
  };
  const BACK = {
    cape: `<path class="mas-cape" fill="${C.red}" ${ACC} d="M392 318C330 470 290 600 268 742q62 -34 122 0q62 -34 122 0q62 -34 122 0q62 -34 122 0C734 600 694 470 632 318Z"/>`,
  };
  // Vóór op het lijf
  const FRONT = {
    bowtie: `<path fill="${C.red}" ${ACC} d="M513 396L462 368V424ZM513 396L564 368V424Z"/><circle cx="513" cy="396" r="12" fill="${C.red}" ${ACC}/>`,
  };
  const pompom = (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="46" fill="${C.gold}" ${ACC}/><path fill="none" stroke="${C.red}" stroke-width="9" stroke-linecap="round" d="M${cx - 22} ${cy - 14}l16 14M${cx + 20} ${cy - 18}l-12 18M${cx - 6} ${cy + 26}l8 -20M${cx + 26} ${cy + 16}l-18 -8"/>`;
  const HAND = {
    balloon: `<path fill="none" stroke="${C.dark}" stroke-width="7" stroke-linecap="round" d="M812 332C840 280 800 230 846 168"/>
              <ellipse cx="852" cy="92" rx="64" ry="76" fill="${C.red}" ${ACC}/><path fill="${C.red}" ${ACC} d="M840 166h24l-12 -16z"/><path fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6" d="M822 66q8 -26 30 -34"/>`,
    trophy:  `<g transform="translate(22 -6)"><path fill="${C.gold}" ${ACC} d="M748 198h112v44a56 56 0 0 1 -112 0z"/><path fill="none" stroke="${C.dark}" stroke-width="10" d="M748 214h-22a26 26 0 0 0 26 40M860 214h22a26 26 0 0 1 -26 40"/>
              <path fill="${C.gold}" ${ACC} d="M794 296h20v28h-20zM770 324h68v20h-68z"/><polygon fill="#fff" opacity=".85" points="${starPts(804, 236, 20, 9)}"/></g>`,
    flag:    `<path fill="none" stroke="${C.dark}" stroke-width="12" stroke-linecap="round" d="M812 346V132"/><path fill="${C.red}" ${ACC} d="M812 136L912 172L812 208Z"/><polygon fill="${C.gold}" points="${starPts(842, 172, 15, 7)}"/>`,
    wand:    `<path fill="none" stroke="${C.dark}" stroke-width="13" stroke-linecap="round" d="M810 344L852 196"/><polygon fill="${C.gold}" ${ACC} points="${starPts(858, 168, 44, 19)}"/>
              <path class="mas-twinkle" fill="none" stroke="${C.gold}" stroke-width="9" stroke-linecap="round" d="M918 108l18 -18M932 176h26M790 104l-16 -18"/>`,
    flower:  `<path fill="none" stroke="${C.dark}" stroke-width="11" stroke-linecap="round" d="M812 344Q820 280 838 222"/>
              ${[0, 72, 144, 216, 288].map(a => `<circle cx="${(838 + 30 * Math.cos(a * Math.PI / 180)).toFixed(0)}" cy="${(196 + 30 * Math.sin(a * Math.PI / 180)).toFixed(0)}" r="20" fill="${C.pink}" ${ACC}/>`).join('')}<circle cx="838" cy="196" r="17" fill="${C.gold}" ${ACC}/>`,
    icecream:`<path fill="${C.pitLight}" ${ACC} d="M782 262h64l-32 84z"/><circle cx="814" cy="238" r="38" fill="${C.pink}" ${ACC}/><circle cx="814" cy="190" r="30" fill="${C.white}" ${ACC}/><circle cx="814" cy="156" r="10" fill="${C.red}"/>`,
    mic:     `<path fill="none" stroke="${C.dark}" stroke-width="17" stroke-linecap="round" d="M812 344L838 262"/><circle cx="846" cy="236" r="30" fill="#AEB8B0" ${ACC}/><path fill="none" stroke="${C.dark}" stroke-width="6" d="M826 226h40M830 244h34"/>`,
    pompoms: pompom(812, 318),
  };
  const HAND_L = { pompoms: pompom(214, 318) };

  const MOODS = Object.keys(FACES);
  const ACCESSORIES = [...new Set([HATS, UNDERFACE, FACEWEAR, BACK, FRONT, HAND].flatMap(m => Object.keys(m)))];

  /**
   * Bouw de mascotte als inline SVG.
   * @param {object} o
   * @param {string} [o.mood='happy']  gezicht (zie MOODS)
   * @param {string[]} [o.acc=[]]      accessoires (zie ACCESSORIES)
   * @param {string} [o.anim='idle']   animatieklasse (mas-a-<anim>, CSS in index.html)
   * @param {number} [o.size=96]       breedte in px
   * @param {string} [o.cls='']        extra klasse(n)
   */
  function mascotSVG({ mood = 'happy', acc = [], anim = 'idle', size = 96, cls = '' } = {}) {
    const has = (k) => acc.includes(k);
    const pick = (map) => Object.keys(map).filter(has).map(k => map[k]).join('');
    const face = (FACES[has('shades') ? 'cool' : mood] || FACES.happy)();
    const limb = (d) => `<path fill="${C.rim}" ${OUT} d="${d}"/>`;
    const body =
      `<path fill="${C.pitShade}" stroke="${C.dark}" stroke-width="8" stroke-linejoin="round" d="${P.stem}"/>` +
      `<path fill="${C.rim}" ${OUT} d="${P.rim}"/><path fill="${C.flesh}" d="${P.flesh}"/>` +
      `<path fill="${C.pit}" d="${P.pit}"/><path fill="${C.pitShade}" d="${P.pitShade}"/><path fill="${C.pitLight}" d="${P.pitLight}"/>`;
    const inner =
      pick(BACK) +
      piv('mas-leg mas-leg-l', 438, 722, limb(P.legL)) + piv('mas-leg mas-leg-r', 608, 718, limb(P.legR)) +
      piv('mas-arm mas-arm-l', 294, 452, limb(P.armL) + pick(HAND_L)) +
      piv('mas-arm mas-arm-r', 734, 452, limb(P.armR) + pick(HAND)) +
      `<g class="mas-body">${body}${pick(FRONT)}</g>` +
      piv('mas-face', 513, 330, pick(UNDERFACE) + face + pick(FACEWEAR)) +
      piv('mas-hat', 512, 190, pick(HATS));
    const h = Math.round(size * 940 / 790);
    return `<svg class="mas mas-a-${anim} ${cls}" width="${size}" height="${h}" viewBox="120 -90 790 940" aria-hidden="true" focusable="false">` +
      piv('mas-shadow', 512, 808, `<ellipse cx="512" cy="808" rx="170" ry="17" fill="#000"/>`) +
      piv('mas-all', 512, 806, piv('mas-turn', 512, 440, inner)) + `</svg>`;
  }

  // ── Aan/uit ──────────────────────────────────────────────────────────────────
  function isPlayful() { return getSettings().playful !== false; }
  /** v1.70: 'max' = de mascotte reageert op elk antwoord; anders af en toe. */
  function isPlayfulMax() { return isPlayful() && getSettings().playfulLevel === 'max'; }
  /** @param {boolean|'normal'|'max'|'off'} on */
  function setPlayful(on) {
    if (on === 'max' || on === 'normal') saveSettings({ playful: true, playfulLevel: on });
    else saveSettings({ playful: !!on && on !== 'off' });
    applyPlayfulClass();
  }
  function applyPlayfulClass() {
    document.documentElement.classList.toggle('playful', isPlayful());
    if (!isPlayful()) { document.getElementById('mas-fx')?.replaceChildren(); document.getElementById('mas-runner')?.remove(); }
  }
  const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ── Hulpjes ──────────────────────────────────────────────────────────────────
  const rnd = (a, b) => a + Math.random() * (b - a);
  /** Kies willekeurig, maar nooit één van de laatste `avoid` keuzes uit dezelfde lijst. */
  const _recent = new Map();
  function pickFresh(key, list, avoid = 3) {
    const last = _recent.get(key) || [];
    const pool = list.map((_, i) => i).filter(i => !last.includes(i));
    const i = (pool.length ? pool : list.map((_, j) => j))[Math.floor(Math.random() * (pool.length || list.length))];
    _recent.set(key, [...last, i].slice(-Math.min(avoid, list.length - 1)));
    return list[i];
  }
  function fxLayer() {
    let el = document.getElementById('mas-fx');
    if (!el) { el = document.createElement('div'); el.id = 'mas-fx'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
    return el;
  }

  // ── Deeltjes (confetti, sterren, hartjes, …) ─────────────────────────────────
  const CONFETTI_COLORS = ['#E0566B', '#F2C94C', '#5BB8D4', '#819F60', '#F2994A', '#BB6BD9'];
  const PARTICLE_SETS = {
    confetti:  null,                                   // gekleurde snippers
    stars:     ['⭐', '🌟', '✨'],
    hearts:    ['💚', '💛', '🧡'],
    avocados:  ['🥑', '🥑', '🌱'],
    notes:     ['🎵', '🎶', '🎵'],
    sparkles:  ['✨', '💫', '✨'],
    balloons:  ['🎈', '🎈', '🎉'],
    fruit:     ['🍋', '🍓', '🥑', '🍊'],
  };
  /**
   * Laat deeltjes uit een punt spatten (of van boven vallen / van onder opstijgen).
   * @param {string} kind  sleutel uit PARTICLE_SETS
   * @param {object} [o]   { x, y } in viewport-px (standaard midden-onder), count, mode: 'burst' | 'rain' | 'rise'
   */
  function particles(kind = 'confetti', { x, y, count = 18, mode = 'burst' } = {}) {
    if (!isPlayful() || reducedMotion()) return;
    const layer = fxLayer();
    const W = window.innerWidth, H = window.innerHeight;
    const set = PARTICLE_SETS[kind];
    const ox = x ?? W / 2, oy = y ?? H * 0.6;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = `mas-p mas-p-${mode}` + (set ? ' mas-p-emoji' : '');
      if (set) { el.textContent = set[i % set.length]; el.style.fontSize = `${rnd(16, 28).toFixed(0)}px`; }
      else { el.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length]; el.style.width = `${rnd(6, 10).toFixed(0)}px`; el.style.height = `${rnd(9, 15).toFixed(0)}px`; }
      let sx = ox, sy = oy, dx, dy;
      if (mode === 'rain')      { sx = rnd(0, W); sy = -30; dx = rnd(-40, 40); dy = H + 60; }
      else if (mode === 'rise') { sx = rnd(0, W); sy = H + 30; dx = rnd(-50, 50); dy = -(H * rnd(0.6, 1.1)); }
      else { const a = rnd(-Math.PI, 0) + rnd(-0.3, 0.3), d = rnd(70, 190); dx = Math.cos(a) * d; dy = Math.sin(a) * d; }
      el.style.left = `${sx}px`; el.style.top = `${sy}px`;
      el.style.setProperty('--dx', `${dx.toFixed(0)}px`);
      el.style.setProperty('--dy', `${dy.toFixed(0)}px`);
      el.style.setProperty('--rot', `${rnd(-540, 540).toFixed(0)}deg`);
      const dur = mode === 'burst' ? rnd(0.9, 1.4) : rnd(1.8, 3.2);
      el.style.animationDuration = `${dur.toFixed(2)}s`;
      el.style.animationDelay = `${(mode === 'burst' ? rnd(0, 0.08) : rnd(0, 0.9)).toFixed(2)}s`;
      layer.appendChild(el);
      setTimeout(() => el.remove(), (dur + 1.1) * 1000);
    }
  }

  // ── Teksten (v1.65: ruim drie keer zoveel, en met je naam) ───────────────────
  // Regels met {naam} doen alleen mee als er een naam is ingesteld; {n} is het aantal op rij.
  const withName = (list) => { const n = getName(); return n ? list : list.filter(t => !t.includes('{naam}')); };
  const fill = (t, extra = {}) => t.replace('{naam}', getName()).replace('{n}', extra.n ?? '');
  /** Kies een verse regel uit `list` (nooit één van de laatste `avoid`) en vul de naam in. */
  const say = (key, list, avoid = 8, extra) => fill(pickFresh(key + (getName() ? ':n' : ''), withName(list), avoid), extra);

  const PRAISE = [
    'Goed zo!', 'Top!', 'Lekker bezig!', 'Knap hoor!', 'Guac-tastisch!', 'Avo-geweldig!', 'Pit-tig goed!', 'Helemaal goed!', 'Wauw!', 'Yes!',
    'Jij kunt het!', 'Zo doe je dat!', 'Kei-goed!', 'Super!', 'Rijp voor meer!', 'Bam, raak!', 'Wat een held!', 'Smullen!', 'Dat zat er goed in!',
    'Precies goed!', 'Boem, goed!', 'Jij staat in brand!', 'Dit gaat lekker!', 'Hoppa!', 'Raak!', 'Wat ben jij snel!', 'Daar word ik blij van!',
    'Kat in het bakkie!', 'Appeltje-eitje!', 'Avocadootje-eitje!', 'Slim bezig!', 'Dat wist je gewoon!', 'Je hersenen staan aan!',
    'Tien met een griffel!', 'En een zoen van de juf erbij!', 'Mijn pit springt ervan!', 'Zo groen als ik ben, zo goed ben jij!',
    'Daar lust ik er nog wel een paar van!', 'Zie je wel, je kunt het!', 'Topper!', 'Geniaal!', 'Meesterlijk!', 'Wat een antwoord!', 'Lekker hoor!',
    'Dat smaakt naar meer!', 'Goed gezien!', 'Scherp!', 'Kampioen!', 'Je groeit als een avocadoboom!', 'Olé!', 'Bingo!', 'Bravo!', 'Joepie!',
    'Vet goed!', 'Strak!', 'Als een zonnetje!', 'Daar zeg je me wat!', 'Recht in de roos!', 'Ik klap mijn handjes blauw!', 'Dat ging gesmeerd!',
    'Goed zo, {naam}!', 'Top, {naam}!', '{naam}, jij bent een kei!', 'Knap, {naam}!', '{naam} scoort!', 'High five, {naam}!', 'Lekker bezig, {naam}!',
    '{naam}, wat een held!', 'Zo doe je dat, {naam}!', '{naam} weet het gewoon!',
  ];
  const COMFORT = [
    'Bijna!', 'Geeft niks!', 'Oeps, volgende keer!', 'Fouten maken mag!', 'Kop op!', 'Daar leer je van!', 'Nog even oefenen!', 'Je komt er wel!',
    'Rustig aan, komt goed!', 'Net niet!', 'Dat was een lastige!', 'Deze onthoud je nu voor altijd.', 'Niet erg, ik had hem ook fout.',
    'Zelfs avocado\'s vallen weleens uit de boom.', 'Foutje, bedankt!', 'Daar groeit iets moois uit.', 'Volgende keer raak!',
    'Ook slimme koppen missen er eentje.', 'Adem in, adem uit, verder!', 'Dit woord komt nog terug, beloofd.', 'Even een pitstop.',
    'Oefening baart kunst.', 'Je was er dichtbij!', 'Geen paniek, wel een pit.', 'Morgen weet je hem wél.', 'Hup, door!',
    'Vallen, opstaan, guacamole.', 'Zo leer je het snelst.', 'Ik zag wat je bedoelde.', 'Niemand is in één dag rijp.',
    'Geeft niks, {naam}!', 'Kop op, {naam}!', 'Bijna, {naam}!', 'Komt goed, {naam}.', '{naam}, deze pakken we de volgende keer.',
  ];
  // Hoe de mascotte eruitziet en beweegt bij een goed antwoord (los van de tekst: 42 × 70 combinaties)
  const REACT_OK = [
    { anim: 'jump',   mood: 'joy',    fx: 'confetti' },                  { anim: 'dance',  mood: 'happy',  fx: 'notes', acc: ['headphones'] },
    { anim: 'spin',   mood: 'wink',   fx: 'stars' },                     { anim: 'cheer',  mood: 'joy',    fx: 'hearts' },
    { anim: 'flip',   mood: 'wow',    fx: 'sparkles' },                  { anim: 'nod',    mood: 'cool',   fx: null, acc: ['shades'] },
    { anim: 'hop',    mood: 'love',   fx: 'hearts' },                    { anim: 'shimmy', mood: 'tongue', fx: 'avocados' },
    { anim: 'wave',   mood: 'happy',  fx: null },                        { anim: 'bow',    mood: 'wink',   fx: 'stars', acc: ['tophat'] },
    { anim: 'cheer',  mood: 'star',   fx: 'sparkles', acc: ['wand'] },   { anim: 'jump',   mood: 'star',   fx: 'fruit' },
    { anim: 'dance',  mood: 'joy',    fx: 'confetti', acc: ['party'] },  { anim: 'hop',    mood: 'happy',  fx: null, acc: ['flag'] },
    { anim: 'moonwalk', mood: 'cool', fx: 'notes', acc: ['shades'] },    { anim: 'cartwheel', mood: 'laugh', fx: 'stars' },
    { anim: 'clap',   mood: 'proud',  fx: 'sparkles' },                  { anim: 'flex',   mood: 'smirk',  fx: null },
    { anim: 'rocket', mood: 'wow',    fx: 'sparkles' },                  { anim: 'roll',   mood: 'laugh',  fx: 'avocados' },
    { anim: 'headbang', mood: 'tongue', fx: 'notes', acc: ['headphones'] }, { anim: 'salute', mood: 'proud', fx: null, acc: ['pirate'] },
    { anim: 'splitjump', mood: 'joy', fx: 'confetti' },                  { anim: 'wiggle', mood: 'laugh',  fx: 'hearts' },
    { anim: 'zoom',   mood: 'star',   fx: 'stars' },                     { anim: 'moonbounce', mood: 'happy', fx: 'balloons' },
    { anim: 'tapdance', mood: 'wink', fx: 'notes', acc: ['tophat', 'bowtie'] }, { anim: 'conga', mood: 'joy', fx: 'fruit', acc: ['flower'] },
    { anim: 'lap',    mood: 'laugh',  fx: 'confetti', acc: ['flag'] },   { anim: 'heartbeat', mood: 'love', fx: 'hearts' },
    { anim: 'tada',   mood: 'star',   fx: 'sparkles', acc: ['wizard', 'wand'] }, { anim: 'hula', mood: 'happy', fx: 'fruit', acc: ['flower'] },
    { anim: 'disco',  mood: 'cool',   fx: 'notes', acc: ['shades', 'bowtie'] }, { anim: 'robot', mood: 'smirk', fx: null, acc: ['glasses'] },
    { anim: 'drumroll', mood: 'joy',  fx: 'stars' },                     { anim: 'hattip', mood: 'wink',   fx: null, acc: ['cowboy'] },
    { anim: 'excited', mood: 'laugh', fx: 'confetti', acc: ['pompoms'] }, { anim: 'swim',  mood: 'tongue', fx: null },
    { anim: 'twist',  mood: 'joy',    fx: 'notes', acc: ['mic'] },       { anim: 'skip',   mood: 'happy',  fx: 'hearts', acc: ['icecream'] },
    { anim: 'cheer',  mood: 'proud',  fx: 'confetti', acc: ['pompoms'] }, { anim: 'flex',  mood: 'cool',   fx: 'stars', acc: ['mask', 'cape'] },
  ];
  const REACT_NO = [
    { anim: 'shake',   mood: 'oops' },   { anim: 'wobble',  mood: 'hmm' },    { anim: 'nod',     mood: 'happy' },
    { anim: 'stretch', mood: 'brave' },  { anim: 'bow',     mood: 'hmm' },    { anim: 'wave',    mood: 'wink' },
    { anim: 'shrug',   mood: 'smirk' },  { anim: 'dizzy',   mood: 'dizzy' },  { anim: 'duck',    mood: 'oops' },
    { anim: 'sway',    mood: 'think' },  { anim: 'tiptoe',  mood: 'hmm' },    { anim: 'limbo',   mood: 'shock' },
    { anim: 'heartbeat', mood: 'happy' }, { anim: 'shrug',  mood: 'think', acc: ['glasses'] }, { anim: 'nod', mood: 'proud' },
    { anim: 'sway',    mood: 'wink', acc: ['flower'] }, { anim: 'stretch', mood: 'happy', acc: ['beanie'] }, { anim: 'wobble', mood: 'brave', acc: ['mask'] },
  ];
  // Beloning bij een reeks goede antwoorden. Bewust pas vanaf 5: drie op rij komt te vaak voor en werd druk.
  const COMBO_LOOKS = {
    5:  { anim: 'cheer', mood: 'joy',   acc: ['party'],           fx: 'stars',    count: 26 },
    10: { anim: 'flip',  mood: 'star',  acc: ['crown', 'cape'],   fx: 'confetti', count: 44 },
    15: { anim: 'disco', mood: 'cool',  acc: ['shades', 'bowtie'], fx: 'hearts',  count: 44 },
    20: { anim: 'cheer', mood: 'star',  acc: ['crown', 'trophy'], fx: 'confetti', count: 56 },
    30: { anim: 'rocket', mood: 'laugh', acc: ['mask', 'cape'],   fx: 'stars',    count: 56 },
    40: { anim: 'lap',   mood: 'proud', acc: ['crown', 'pompoms'], fx: 'fruit',   count: 56 },
    50: { anim: 'tada',  mood: 'star',  acc: ['wizard', 'trophy'], fx: 'confetti', count: 64 },
  };
  const COMBO_TEXT = {
    5:  ['5 op rij! 🔥', 'Vijf op rij, je staat in brand! 🔥', 'High five! ✋', 'Vijf op rij, {naam}! 🔥'],
    10: ['10 op rij!! 🚀', 'Tien op rij, naar de maan! 🚀', 'Dubbele cijfers! 🔟', 'Tien op rij, {naam}! 🚀'],
    15: ['15 op rij! Ongelooflijk!', 'Vijftien! Wie houdt jou tegen?', 'Vijftien op rij, {naam}!'],
    20: ['20 op rij! Avocado-kampioen! 🏆', 'Twintig! Ik val van mijn tak! 🏆', '{naam}, twintig op rij! 🏆'],
    more: ['{n} op rij! Dit is niet normaal meer!', '{n} op rij! Ik kan het bijna niet bijhouden!', '{n} op rij, {naam}! Legendarisch!'],
  };
  const comboAt = (n) => COMBO_LOOKS[n] ? { ...COMBO_LOOKS[n], text: say('combo' + n, COMBO_TEXT[n] || COMBO_TEXT.more, 1, { n }) } : null;
  let _streak = 0;
  let _quiet = 0;        // zoveel antwoorden blijft de mascotte nog stil
  function resetCombo() { _streak = 0; _quiet = 1; }   // de eerste oefening van een sessie begint rustig

  /**
   * Laat de mascotte kort reageren op een antwoord. Wordt aangestuurd door het event 'vocado-answer'.
   * Niet na elk antwoord (dat wordt snel te druk): na een reactie blijft hij 2 tot 4 antwoorden stil.
   * In de stand 'Maximaal' (v1.70, `playfulLevel: 'max'`) reageert hij wél op elk antwoord.
   * Een mijlpaal in de reeks (3, 5, 10, … op rij) is de uitzondering: die wordt altijd gevierd.
   * @param {boolean} correct
   * @param {boolean} [force]  altijd tonen (voor tests en voorbeelden)
   */
  function react(correct, force = false) {
    if (!isPlayful()) return;
    _streak = correct ? _streak + 1 : 0;
    const combo = correct ? comboAt(_streak) : null;
    if (!combo && !force && !isPlayfulMax()) {
      if (_quiet > 0) { _quiet--; return; }
      if (correct && COMBO_LOOKS[_streak + 1]) return;   // het volgende goede antwoord is een mijlpaal: niet twee keer achter elkaar
    }
    _quiet = 2 + Math.floor(Math.random() * 3);
    const r = combo || pickFresh(correct ? 'ok' : 'no', correct ? REACT_OK : REACT_NO, correct ? 12 : 6);
    const text = combo ? combo.text : say(correct ? 'praise' : 'comfort', correct ? PRAISE : COMFORT, correct ? 20 : 10);
    const layer = fxLayer();
    layer.querySelectorAll('.mas-pop').forEach(n => n.remove());
    const typing = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '');   // toetsenbord open → bovenaan tonen
    const pop = document.createElement('div');
    pop.className = `mas-pop ${typing ? 'mas-pop-top' : 'mas-pop-bottom'} ${combo ? 'mas-pop-combo' : ''} ${correct ? 'is-ok' : 'is-no'}`;
    pop.innerHTML = `<div class="mas-bubble">${text}</div>` + mascotSVG({ mood: r.mood, acc: r.acc || [], anim: reducedMotion() ? 'still' : r.anim, size: combo ? 132 : 96 });
    layer.appendChild(pop);
    if (r.fx) {
      const b = pop.getBoundingClientRect();
      particles(r.fx, { x: b.left + b.width * 0.6, y: b.top + b.height * 0.45, count: r.count || 14 });
    }
    const life = combo ? 2300 : 1700;
    setTimeout(() => pop.classList.add('mas-pop-out'), life);
    setTimeout(() => pop.remove(), life + 350);
  }

  // ── Afsluitscène (les, herhaling, toetsles) ──────────────────────────────────
  // Uiterlijk en tekst worden los van elkaar gekozen (30 × 34 combinaties bij een goede les).
  const SCENE_LOOKS_GOOD = [
    { anim: 'dance', mood: 'joy',   acc: ['party'],            fx: ['confetti', 'rain'] },  { anim: 'cheer', mood: 'star',  acc: ['trophy'],  fx: ['stars', 'burst'] },
    { anim: 'float', mood: 'happy', acc: ['balloon'],          fx: ['balloons', 'rise'] },  { anim: 'spin',  mood: 'wink',  acc: ['crown'],   fx: ['sparkles', 'burst'] },
    { anim: 'jump',  mood: 'joy',   acc: ['grad'],             fx: ['confetti', 'burst'] }, { anim: 'nod',   mood: 'cool',  acc: ['shades', 'headphones'], fx: ['notes', 'rise'] },
    { anim: 'flip',  mood: 'wow',   acc: ['cape'],             fx: ['stars', 'rain'] },     { anim: 'cheer', mood: 'love',  acc: ['wand'],    fx: ['hearts', 'rise'] },
    { anim: 'hop',   mood: 'tongue', acc: ['chef'],            fx: ['fruit', 'rain'] },     { anim: 'dance', mood: 'star',  acc: ['tophat', 'flag'], fx: ['confetti', 'rain'] },
    { anim: 'moonwalk', mood: 'cool', acc: ['shades', 'bowtie'], fx: ['notes', 'rise'] },   { anim: 'cartwheel', mood: 'laugh', acc: [],      fx: ['stars', 'burst'] },
    { anim: 'clap',  mood: 'proud', acc: ['crown'],            fx: ['sparkles', 'rain'] },  { anim: 'flex',  mood: 'smirk', acc: ['mask', 'cape'], fx: ['stars', 'burst'] },
    { anim: 'rocket', mood: 'wow',  acc: [],                   fx: ['sparkles', 'rise'] },  { anim: 'disco', mood: 'joy',   acc: ['headphones'], fx: ['notes', 'rain'] },
    { anim: 'conga', mood: 'laugh', acc: ['flower'],           fx: ['fruit', 'rain'] },     { anim: 'lap',   mood: 'joy',   acc: ['flag'],    fx: ['confetti', 'rain'] },
    { anim: 'tada',  mood: 'star',  acc: ['wizard', 'wand'],   fx: ['sparkles', 'burst'] }, { anim: 'hula',  mood: 'happy', acc: ['flower'],  fx: ['fruit', 'rise'] },
    { anim: 'tapdance', mood: 'wink', acc: ['tophat', 'bowtie'], fx: ['stars', 'rain'] },   { anim: 'splitjump', mood: 'joy', acc: ['pompoms'], fx: ['confetti', 'burst'] },
    { anim: 'hattip', mood: 'wink', acc: ['cowboy'],           fx: ['stars', 'burst'] },    { anim: 'salute', mood: 'proud', acc: ['pirate'], fx: ['confetti', 'rain'] },
    { anim: 'heartbeat', mood: 'love', acc: ['flower'],        fx: ['hearts', 'rise'] },    { anim: 'twist', mood: 'laugh', acc: ['mic'],     fx: ['notes', 'rise'] },
    { anim: 'skip',  mood: 'tongue', acc: ['icecream'],        fx: ['fruit', 'rain'] },     { anim: 'excited', mood: 'star', acc: ['pompoms'], fx: ['confetti', 'burst'] },
    { anim: 'moonbounce', mood: 'happy', acc: ['balloon'],     fx: ['balloons', 'rise'] },  { anim: 'drumroll', mood: 'joy', acc: ['party'],  fx: ['confetti', 'rain'] },
  ];
  const SCENE_LINES_GOOD = [
    'Feestje! Deze les zit erin.', 'Een beker voor jou!', 'Je gaat de lucht in!', 'Koninklijk gedaan!', 'Weer iets geleerd. Geslaagd!',
    'Zo cool als een avocado.', 'Superheld van de dag!', 'Tovenarij? Nee, gewoon goed geoefend.', 'Dat smaakt naar meer!', 'Applaus! Buig maar even.',
    'Wat een show! De zaal staat op de banken.', 'Jij bent de ster van vandaag.', 'Les gehaald, humeur opperbest.', 'Dit verdient een dansje.',
    'Kijk mij eens trots zijn!', 'Olé! Dat ging als een trein.', 'Ik zet het in de krant: les afgerond!', 'Zo, die zit in je hoofd.',
    'Nog zo eentje en je bent rijp.', 'Ik gooi mijn hoed in de lucht!', 'Daar mag wel een ijsje op.', 'Muziek aan, les uit!', 'Hiep hiep hoera!',
    'Jij maakt er een feestje van.', 'Tada! Weer een les erbij.', 'Je bent een avocado-kampioen.', 'Wat een antwoordenregen!',
    'Ik ben er stil van. Bijna dan.', 'Dit ging gesmeerd.', 'Applaus voor jezelf!', 'Mijn pit gloeit van trots.',
    'Hoera voor {naam}!', '{naam}, wat een les!', 'Knap gedaan, {naam}!', '{naam} is niet te stoppen!',
  ];
  const SCENE_LOOKS_OK = [
    { anim: 'wave',    mood: 'happy', acc: ['beanie'],  fx: ['avocados', 'rise'] }, { anim: 'stretch', mood: 'brave', acc: [],          fx: ['sparkles', 'burst'] },
    { anim: 'nod',     mood: 'wink',  acc: ['flag'],    fx: null },                 { anim: 'hop',     mood: 'happy', acc: ['balloon'], fx: ['hearts', 'rise'] },
    { anim: 'sway',    mood: 'proud', acc: ['flower'],  fx: ['hearts', 'rise'] },   { anim: 'shrug',   mood: 'smirk', acc: ['glasses'], fx: null },
    { anim: 'heartbeat', mood: 'happy', acc: [],        fx: ['hearts', 'burst'] },  { anim: 'tiptoe',  mood: 'think', acc: ['grad'],    fx: null },
    { anim: 'flex',    mood: 'brave', acc: ['mask'],    fx: ['stars', 'burst'] },   { anim: 'bow',     mood: 'wink',  acc: ['tophat'],  fx: null },
  ];
  const SCENE_LINES_OK = [
    'Goed bezig. Elke les telt!', 'Oefenen maakt je sterker.', 'Klaar! Morgen gaat het nog beter.', 'Je hebt doorgezet. Knap!',
    'Niet alles ging goed, wel alles geprobeerd.', 'Dit was een pittige. Morgen makkelijker.', 'Doorzetten is ook een kunst.',
    'Elke fout is een woord dat je straks kent.', 'Even uitblazen. Goed gewerkt.', 'Je bent verder dan gisteren.',
    'Rome is ook niet in één les gebouwd.', 'Nog een keertje en het zit erin.', 'Goed volgehouden, {naam}.', '{naam}, de aanhouder wint.',
  ];
  /**
   * HTML voor de mascotte bovenaan een afsluitscherm, of '' als de speelse modus uit staat.
   * Roep daarna playScene() aan om de deeltjes te starten.
   */
  let _pendingScene = null;
  function sceneHTML(accuracy = 100) {
    if (!isPlayful()) return '';
    const good = accuracy >= 70;
    const s = good ? pickFresh('sceneGood', SCENE_LOOKS_GOOD, 10) : pickFresh('sceneOk', SCENE_LOOKS_OK, 4);
    const line = say(good ? 'lineGood' : 'lineOk', good ? SCENE_LINES_GOOD : SCENE_LINES_OK, good ? 12 : 5);
    _pendingScene = s;
    return `<div class="mas-scene">${mascotSVG({ mood: s.mood, acc: s.acc, anim: reducedMotion() ? 'still' : s.anim, size: 150 })}<div class="mas-scene-line">${line}</div></div>`;
  }
  function playScene() {
    const s = _pendingScene; _pendingScene = null;
    if (!s || !s.fx || !isPlayful()) return;
    const [kind, mode] = s.fx;
    const host = document.querySelector('.mas-scene .mas');
    const b = host?.getBoundingClientRect();
    particles(kind, { mode, count: mode === 'burst' ? 34 : 26, x: b ? b.left + b.width / 2 : undefined, y: b ? b.top + b.height * 0.4 : undefined });
    if (mode !== 'burst') setTimeout(() => particles('confetti', { count: 24, x: b ? b.left + b.width / 2 : undefined, y: b ? b.top + b.height * 0.4 : undefined }), 500);
  }

  // ── Lopertje op de voortgangsbalk ────────────────────────────────────────────
  /** Zet de kleine mascotte op de voortgangsbalk van de les op `pct` procent. */
  function setRunner(pct) {
    const track = document.querySelector('#screen-lesson .lesson-progress-track');
    if (!track) return;
    let el = document.getElementById('mas-runner');
    if (!isPlayful()) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('div'); el.id = 'mas-runner';
      el.innerHTML = mascotSVG({ anim: 'runner', size: 26 });
      track.appendChild(el);
    }
    el.style.left = `${Math.max(0, Math.min(100, pct))}%`;
    if (!reducedMotion()) {
      el.classList.remove('is-running'); void el.offsetWidth; el.classList.add('is-running');
      clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('is-running'), 700);
    }
  }

  // ── Maatje op het homescherm ─────────────────────────────────────────────────
  const DAILY_LOOKS = [[], ['party'], ['shades'], ['beanie'], ['crown'], ['headphones'], ['chef'], ['tophat'], ['cape'], ['flag'], ['balloon'], ['grad'],
    ['wand'], ['shades', 'cape'], ['crown', 'wand'], ['cowboy'], ['pirate'], ['wizard'], ['glasses'], ['moustache'], ['mask', 'cape'], ['bowtie'],
    ['flower'], ['icecream'], ['mic'], ['pompoms'], ['tophat', 'bowtie'], ['glasses', 'grad'], ['cowboy', 'moustache'], ['wizard', 'wand'], ['beanie', 'icecream']];
  const TRICKS = [
    { anim: 'jump', mood: 'joy' }, { anim: 'spin', mood: 'wink' }, { anim: 'dance', mood: 'happy' }, { anim: 'flip', mood: 'wow' },
    { anim: 'cheer', mood: 'star' }, { anim: 'shimmy', mood: 'tongue' }, { anim: 'bow', mood: 'wink' }, { anim: 'wobble', mood: 'love' },
    { anim: 'hop', mood: 'joy' }, { anim: 'stretch', mood: 'brave' }, { anim: 'wave', mood: 'happy' }, { anim: 'moonwalk', mood: 'cool' },
    { anim: 'cartwheel', mood: 'laugh' }, { anim: 'clap', mood: 'proud' }, { anim: 'flex', mood: 'smirk' }, { anim: 'duck', mood: 'shock' },
    { anim: 'rocket', mood: 'wow' }, { anim: 'roll', mood: 'dizzy' }, { anim: 'headbang', mood: 'tongue' }, { anim: 'salute', mood: 'proud' },
    { anim: 'kick', mood: 'brave' }, { anim: 'splitjump', mood: 'joy' }, { anim: 'wiggle', mood: 'laugh' }, { anim: 'zoom', mood: 'star' },
    { anim: 'tapdance', mood: 'wink' }, { anim: 'conga', mood: 'joy' }, { anim: 'lap', mood: 'laugh' }, { anim: 'heartbeat', mood: 'love' },
    { anim: 'limbo', mood: 'smirk' }, { anim: 'stomp', mood: 'brave' }, { anim: 'tada', mood: 'star' }, { anim: 'hula', mood: 'happy' },
    { anim: 'disco', mood: 'cool' }, { anim: 'robot', mood: 'think' }, { anim: 'drumroll', mood: 'joy' }, { anim: 'swim', mood: 'tongue' },
    { anim: 'twist', mood: 'laugh' }, { anim: 'skip', mood: 'happy' }, { anim: 'excited', mood: 'star' }, { anim: 'runplace', mood: 'brave' },
  ];
  const FUN = [
    'Wist je dat een avocado eigenlijk een bes is?', 'Ik ben voor de helft pit. De andere helft is zin om te leren!', 'Een avocado rijpt pas ná het plukken. Net als kennis.',
    'Tik me nog eens, dan doe ik een kunstje.', 'Mijn lievelingswoord? Guacamole.', 'Elke dag een beetje, dan word je vanzelf rijp.',
    'Avocado\'s groeien aan bomen van wel 20 meter hoog!', 'Ik heb geen haast. Jij ook niet. Eén les is genoeg.', 'Wist je dat "avocado" uit het Azteeks komt?',
    'Hoe meer woorden, hoe meer smaak.', 'Ik oefen stiekem mee, hoor.', 'Zullen we er eentje doen?', 'Fouten zijn gewoon pitten: daar groeit iets uit.',
    'Vandaag voelt als een goede dag voor nieuwe woorden.', 'Psst… de herhaling maakt je slimmer.', 'High five! Nou ja, ik heb maar vier vingers en een duim.',
    'Wat is groen en kan niet stilzitten? Ik!', 'Ik ben geen peer. Ik lijk er alleen een beetje op.', 'Mijn pit is mijn sixpack.',
    'Ik word niet bruin van de zon, alleen van wachten.', 'Waarom ging de avocado naar school? Om rijper te worden.',
    'Ik spreek vier talen: Italiaans, Spaans, Engels en Guacamools.', 'Toast zonder mij is gewoon brood.', 'Ik heb vandaag al tien woorden gegeten. Lekker.',
    'Een dag niet geleerd is een dag niet gerijpt.', 'In Mexico heet ik aguacate. Chic hè?', 'In het Italiaans heet ik gewoon avocado. Makkelijk!',
    'In het Engels zeggen ze ook avocado. Ik ben wereldberoemd.', 'Ik heb een harde pit, maar een zacht hart.', 'Zullen we samen iets nieuws leren?',
    'Ik tel schapen in het Spaans: una oveja, dos ovejas…', 'Elke dag vijf minuten is beter dan één keer een uur.', 'Wist je dat een avocadoboom wel 400 jaar kan worden?',
    'Avocado\'s hebben meer kalium dan bananen. Neem dat, banaan!', 'Ik ben fruit. Echt waar. Vraag maar aan je juf.',
    'Niet in de koelkast leggen alsjeblieft, daar krijg ik het koud.', 'Mijn hobby? Rijpen. En jij?', 'Ik ben vandaag extra smeuïg.', 'Als je me aantikt, word ik blij.',
    'Ooit word ik guacamole. Maar eerst: woordjes!', 'Vandaag al gelachen? Nu wel.', 'Hoe heet een avocado die kan zingen? Avocadoremi.',
    'Ik ben groen van jaloezie op jouw reeks.', 'Wie oefent, die wint. Wie niet oefent, wordt bruin.', 'Mijn lievelingsdag? Guaca-maandag.',
    'Je bent vandaag mijn favoriete mens.', 'Ik kan niet zwemmen, maar wel drijven in de sla.', 'Een woord per dag houdt het vergeten weg.',
    'Ik heb geen oren, maar ik luister goed.', 'Wat zegt een avocado bij het afscheid? Ik pit ervandoor!', 'Ik sta altijd aan jouw kant. Meestal de groene.',
    'Hé {naam}, tik me nog eens!', '{naam}, weet jij al wat avocado in het Spaans is? Aguacate!', 'Fijn dat je er bent, {naam}.', '{naam}, zullen we er eentje doen?',
    '{naam}, jij en ik: wij worden hier goed in.',
  ];
  /**
   * Vul het maatje op het homescherm.
   * @param {object} ctx  { streak, dueCount, nextTitle, goalDone, langName, firstTime }
   */
  function renderBuddy(ctx = {}) {
    const host = document.getElementById('home-buddy');
    if (!host) return;
    const playful = isPlayful();   // v1.76: het maatje staat altijd op home; met de speelse modus uit staat hij stil
    host.style.display = '';
    const day = Math.floor(Date.now() / 86400000);
    const look = DAILY_LOOKS[day % DAILY_LOOKS.length];
    const hour = new Date().getHours();
    const name = getName();
    const daypart = hour < 6 ? 'Zo vroeg al op' : hour < 12 ? 'Goedemorgen' : hour < 18 ? 'Goedemiddag' : 'Goedenavond';
    const hello = hour < 6 ? (name ? `Zo vroeg al op, ${name}?` : 'Zo vroeg al op?') : (name ? `${daypart}, ${name}!` : `${daypart}!`);
    const any = (arr) => arr[day % arr.length];   // per dag een andere formulering
    const lines = [];
    if (ctx.firstTime) lines.push(`Hoi${name ? ' ' + name : ''}, ik ben Vocado! Ik doe vanaf nu met je mee. Liever rustig? Zet de speelse modus uit bij Instellingen.`);
    if (ctx.goalDone) lines.push(`${hello} ${any(['Je dagdoel is al gehaald. Wat een kanjer!', 'Dagdoel binnen! Alles wat je nu doet is bonus.', 'Je dagdoel is gehaald. Ik ben trots, tot in mijn pit.'])}`);
    if (ctx.streak >= 2) lines.push(`${hello} ${any([`Al ${ctx.streak} dagen op rij. Niet te stoppen!`, `${ctx.streak} dagen op rij! Je reeks groeit als kool. Nou ja, als avocado.`, `Dag ${ctx.streak} van je reeks. Zullen we hem heel houden?`])}`);
    if (ctx.dueCount > 0) lines.push(`${hello} Er ${ctx.dueCount === 1 ? 'staat 1 woord' : `staan ${ctx.dueCount} woorden`} klaar om te herhalen.`);
    if (ctx.nextTitle) lines.push(`${hello} ${any([`Zin in "${ctx.nextTitle}"?`, `Vandaag op het menu: "${ctx.nextTitle}".`, `Zullen we "${ctx.nextTitle}" doen?`])}`);
    lines.push(`${hello} Klaar voor een beetje ${ctx.langName || 'taal'}?`);
    const first = lines[0];
    if (!playful) {
      host.innerHTML = `<div class="buddy-mas buddy-still">${mascotSVG({ anim: 'still', size: 84 })}</div><div class="buddy-bubble" id="buddy-bubble">${first}</div>`;
      return;
    }
    host.innerHTML = `<button class="buddy-mas" id="buddy-mas" aria-label="Laat Vocado een kunstje doen">${mascotSVG({ acc: look, anim: reducedMotion() ? 'still' : 'idle', size: 84 })}</button>` +
                     `<div class="buddy-bubble" id="buddy-bubble">${first}</div>`;
    const btn = host.querySelector('#buddy-mas'), bubble = host.querySelector('#buddy-bubble');
    let busy = false;
    btn.addEventListener('click', () => {
      if (busy) return; busy = true;
      const t = pickFresh('trick', TRICKS, 14);
      btn.innerHTML = mascotSVG({ mood: t.mood, acc: look, anim: reducedMotion() ? 'still' : t.anim, size: 84 });
      bubble.textContent = say('fun', FUN, 20);
      bubble.classList.remove('buddy-pop'); void bubble.offsetWidth; bubble.classList.add('buddy-pop');
      const b = btn.getBoundingClientRect();
      particles(pickFresh('trickfx', ['stars', 'hearts', 'avocados', 'sparkles', 'notes', 'fruit', 'confetti'], 3), { x: b.left + b.width / 2, y: b.top + b.height * 0.4, count: 10 });
      window.dispatchEvent(new Event('vocado-trick'));   // fx.js: plopje + tik
      setTimeout(() => { btn.innerHTML = mascotSVG({ acc: look, anim: reducedMotion() ? 'still' : 'idle', size: 84 }); busy = false; }, 1800);
    });
  }

  /** Kleine zwaaiende mascotte voor de introkaart van een les ('' als de speelse modus uit staat). */
  function introMascot() {
    if (!isPlayful()) return '';
    const look = pickFresh('introLook', [[], ['flag'], ['grad'], ['beanie'], ['wand'], ['headphones'], ['glasses'], ['bowtie'], ['flower'], ['cowboy'], ['mic'], ['glasses', 'grad']], 4);
    const anim = pickFresh('introAnim', ['wave', 'hop', 'sway', 'wiggle', 'salute', 'nod'], 2);
    return `<div class="intro-mas">${mascotSVG({ mood: 'happy', acc: look, anim: reducedMotion() ? 'still' : anim, size: 92 })}</div>`;
  }

  /** Plaatje bij een woord (emoji uit de woordenlijst), alleen in de speelse modus. */
  function wordEmoji(word, cls = '') {
    return (isPlayful() && word && word.emoji) ? `<div class="word-emoji ${cls}" aria-hidden="true">${word.emoji}</div>` : '';
  }

  // ── Koppeling met de app ─────────────────────────────────────────────────────
  let _inited = false;
  function initPlayful() {
    applyPlayfulClass();
    if (_inited) return; _inited = true;
    window.addEventListener('vocado-answer', (e) => {
      // Flashcards zijn zelfbeoordeling ('moeilijk' is geen fout): daar geen reactie
      if (document.querySelector('#exercise-container .flashcard-ex')) return;
      react(!!e.detail?.correct);
    });
  }

  return { MOODS, ACCESSORIES, mascotSVG, isPlayful, isPlayfulMax, setPlayful, applyPlayfulClass, particles, resetCombo, react, sceneHTML, playScene, setRunner, renderBuddy, introMascot, wordEmoji, initPlayful };
})();

export const MOODS = Mascot.MOODS;
export const ACCESSORIES = Mascot.ACCESSORIES;
export const mascotSVG = Mascot.mascotSVG;
export const isPlayful = Mascot.isPlayful;
export const isPlayfulMax = Mascot.isPlayfulMax;
export const setPlayful = Mascot.setPlayful;
export const applyPlayfulClass = Mascot.applyPlayfulClass;
export const particles = Mascot.particles;
export const resetCombo = Mascot.resetCombo;
export const react = Mascot.react;
export const sceneHTML = Mascot.sceneHTML;
export const playScene = Mascot.playScene;
export const setRunner = Mascot.setRunner;
export const renderBuddy = Mascot.renderBuddy;
export const introMascot = Mascot.introMascot;
export const wordEmoji = Mascot.wordEmoji;
export const initPlayful = Mascot.initPlayful;
