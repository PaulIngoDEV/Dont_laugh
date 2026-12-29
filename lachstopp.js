/* Lachstopp, Spielfeld der Web-App (auch als Home-Assistant-Karte nutzbar): 20-Minuten-Timer, Buzzer und Leben-Zähler */

const VERSION = 35;
const BACKGROUND = "#5a3390";
const LIVES = 2;

// Standard-Sounds. Groß- und Kleinschreibung muss zur Datei in /config/www/ passen.
// Sie gelten, wenn in der Karte nichts anderes gewählt ist. "builtin" = eingebauter Ton.
const SOUNDS = {
  start: "/local/lol_start.mp3", // läuft ab Beginn des Countdowns, bei START und WEITER
  stop: "/local/Ente.mp3",
  end: "/local/ende.mp3",
  gong: "builtin",
  life: "builtin", // wenn jemand ein Leben verliert
};

const STYLE = `
  /* --b: Buzzergröße, richtet sich nach Breite und Höhe, damit die Spieler ohne Scrollen passen */
  :host { display: block; --b: min(170px, 42vw, max(112px, 20.5vh)); }
  ha-card { display: block; position: relative; isolation: isolate; overflow: hidden; background: none; color: #f6f0ff; padding: 18px; text-align: center; }
  .head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
  h2 { flex: 1 0 100%; margin: 0; font-size: 1.15rem; font-weight: 700; text-align: left; overflow-wrap: anywhere; }
  button { font: inherit; color: inherit; border: 0; cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
  button:focus-visible { outline: 3px solid #fff; outline-offset: 3px; }
  .reset { background: #341b57; border-radius: 10px; padding: 0 14px; min-height: 44px; flex: none; }
  .tools { position: relative; z-index: 20; display: flex; gap: 8px; flex: none; }
  .cancel { display: none; min-height: 44px; padding: 0 14px; border-radius: 10px; background: #341b57; }
  .countdown .cancel { display: block; }
  /* Menü-Knopf: drei Striche, geöffnet ein Kreuz */
  .menu { position: relative; width: 48px; height: 48px; padding: 0; border-radius: 50%; background: #341b57; }
  .menu i { position: absolute; left: 13px; top: 22.5px; width: 22px; height: 3px; border-radius: 2px; background: currentColor; transition: transform .2s, opacity .2s; }
  .menu i:nth-child(1) { transform: translateY(-7px); }
  .menu i:nth-child(3) { transform: translateY(7px); }
  .menu[aria-expanded="true"] i:nth-child(1) { transform: rotate(45deg); }
  .menu[aria-expanded="true"] i:nth-child(2) { opacity: 0; }
  .menu[aria-expanded="true"] i:nth-child(3) { transform: rotate(-45deg); }
  .items { position: absolute; right: 0; top: 56px; width: 236px; padding: 6px; border-radius: 16px; background: #26133f; border: 2px solid #6d4b9b; box-shadow: 0 12px 32px rgb(0 0 0 / .5); transform-origin: calc(100% - 24px) 0; animation: pop .28s cubic-bezier(.3, 1.6, .5, 1); }
  .items[hidden] { display: none; }
  .items button { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 50px; padding: 0 12px; border-radius: 10px; background: none; text-align: left; font-weight: 600; }
  .items button:active { background: #4a2a75; }
  .items button:disabled { opacity: .45; cursor: default; background: none; }
  .items svg { width: 24px; height: 24px; flex: none; color: #cdb6ea; }
  @media (hover: hover) { .items button:not(:disabled):hover { background: #3d2263; } }
  @keyframes pop { from { opacity: 0; transform: scale(.3); } }
  @media (prefers-reduced-motion: reduce) { .items { animation: none; } .menu i { transition: none; } }
  /* Klappanzeige: jede Ziffer besteht aus zwei Hälften, beim Wechsel klappt ein Blatt um */
  .time { position: relative; pointer-events: none; display: flex; justify-content: center; gap: .07em; font-size: clamp(2.8rem, min(19vw, 8.8vh), 5.2rem); font-weight: 800; line-height: 1; margin: 16px 0 14px; font-variant-numeric: tabular-nums; }
  .time.long { font-size: clamp(2.4rem, min(15vw, 8vh), 4.4rem); }
  .colon { width: .3em; line-height: 1.2em; }
  .digit { position: relative; width: .78em; height: 1.26em; perspective: 5em; filter: drop-shadow(0 5px 0 rgb(23 12 38 / .55)); }
  .half { position: absolute; left: 0; right: 0; height: 50%; overflow: hidden; background: #341b57; backface-visibility: hidden; }
  .half span { position: absolute; left: 0; right: 0; height: 200%; line-height: 1.26em; text-align: center; }
  .up { top: 0; border-radius: .13em .13em 0 0; transform-origin: 50% 100%; background: #43286b; }
  .down { bottom: 0; border-radius: 0 0 .13em .13em; transform-origin: 50% 0; }
  .up span { top: 0; }
  .down span { bottom: 0; }
  .leaf { visibility: hidden; }
  .digit::after { content: ""; position: absolute; left: 0; right: 0; top: calc(50% - 1.5px); height: 3px; background: #1d0e31; }
  /* Lacher, die bei einem der Uhr-Späße aufsteigen */
  .ha { position: absolute; top: 0; font-size: 1.3rem; line-height: 1; color: #fff; text-shadow: 0 2px 0 #17101f; opacity: 0; pointer-events: none; }
  .status { min-height: 2.8em; margin: 12px 0 0; line-height: 1.4; display: flex; align-items: center; justify-content: center; overflow-wrap: anywhere; }
  /* Roter Buzzer mit Metallring wie im Logo */
  .buzzer { width: var(--b); aspect-ratio: 1; border-radius: 50%; padding: 0 12px; margin: 20px 0 max(38px, calc(var(--b) * .66 - 44px)); font-size: calc(var(--b) * .135); line-height: 1.15; font-weight: 800; user-select: none; -webkit-user-select: none;
    color: #fff; text-shadow: 0 2px 3px rgb(90 0 15 / .6);
    background: radial-gradient(circle at 38% 24%, #ff7a6e 0, #e3202f 46%, #b50f25 100%);
    box-shadow: inset 0 -11px 0 #860a1b, 0 0 0 9px #d5cce2, 0 0 0 20px #3b2f4c, 0 10px 0 20px #17101f; }
  .buzzer .label { display: inline-block; }
  /* Countdown: Ring läuft um den Buzzer ab, bei null Druckwellen */
  .ring, .blast { position: absolute; left: 50%; top: calc(20px + var(--b) / 2); translate: -50% -50%; pointer-events: none; }
  .ring { z-index: 1; width: calc(var(--b) + 72px); aspect-ratio: 1; rotate: -90deg; opacity: 0; transition: opacity .2s; }
  .ring circle { fill: none; stroke: #35d0ba; stroke-width: 4; stroke-dasharray: 1 1; }
  .countdown .ring { opacity: 1; }
  .blast { width: var(--b); aspect-ratio: 1; box-sizing: border-box; border: 12px solid #35d0ba; border-radius: 50%; opacity: 0; }
  /* Gedrückt, im Countdown bleibt er unten */
  .buzzer:active, .countdown .buzzer { transform: scale(.96); background: radial-gradient(circle at 38% 24%, #f0594e 0, #c91829 46%, #9c0c1f 100%);
    box-shadow: inset 0 -2px 0 #860a1b, 0 0 0 13px #d5cce2, 0 0 0 24px #3b2f4c, 0 10px 0 24px #17101f; }
  .countdown .buzzer { font-size: calc(var(--b) * .5); line-height: 1; font-variant-numeric: tabular-nums; cursor: default; }
  .last .time { color: #ffb86b; }
  /* Gong: Metallscheibe im Holzgestell, groß gezeichnet und klein rechts unten neben den Buzzer gesetzt */
  .stand { position: absolute; z-index: 2; right: -8px; top: calc(var(--b) * 1.66 - 115px); transform: scale(.44); transform-origin: 100% 0; width: 220px; height: 186px; }
  .stand .frame { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .gong { position: absolute; left: 42px; top: 34px; width: 136px; height: 136px; padding: 0; border-radius: 50%; color: #3a2c05; font-size: 1.1rem; font-weight: 800; user-select: none; -webkit-user-select: none; transform-origin: 50% 0;
    background: radial-gradient(circle at 36% 26%, rgb(255 255 255 / .55) 0, transparent 42%),
      radial-gradient(circle closest-side, #f7da7c 0, #f2cf63 38%, #b98d2c 42%, #f2cf63 47%, #e6bd4f 70%, #c1923a 73%, #f0cb5c 78%, #e3b949 100%);
    box-shadow: inset 0 0 0 5px #c4983a, 0 7px 0 #7d6119; }
  .gong i { position: absolute; inset: 0; border: 5px solid #f2cf63; border-radius: inherit; opacity: 0; pointer-events: none; }
  .gong .word { position: absolute; left: -90px; right: -10px; top: -78px; font-size: 2.7rem; line-height: 1; color: #fff; text-shadow: 0 6px 0 #17101f; opacity: 0; }
  .gong svg { position: absolute; pointer-events: none; opacity: 0; }
  .gong .eye { width: 34px; height: 34px; top: 20px; left: 28px; }
  .gong .eye + .eye { left: auto; right: 28px; }
  .gong .mallet { width: 76px; height: 100px; right: -44px; top: 32px; transform-origin: 85% 95%; z-index: 1; }
  .gong .star { width: 22px; height: 22px; left: calc(50% - 11px); top: calc(50% - 11px); }
  .gong:active { transform: scale(.96); }
  .bg { position: absolute; inset: 0; z-index: -2; background: var(--lachstopp-bg, ${BACKGROUND}); }
  .stage { position: relative; }
  /* Halb so groß gezeichnet und verdoppelt, das spart beim Drehen Speicher. */
  .rays { position: absolute; z-index: -1; left: 50%; top: calc(20px + var(--b) / 2); width: 110vmax; height: 110vmax; margin: -55vmax 0 0 -55vmax; border-radius: 50%; pointer-events: none; will-change: transform; transform: scale(2);
    background: repeating-conic-gradient(rgb(255 255 255 / .11) 0 14.8deg, transparent 15deg 29.8deg, rgb(255 255 255 / .11) 30deg); }
  /* Als ganze Seite (Web-App): Hintergrund füllt den Bildschirm. */
  .page { overflow: visible; }
  .page .bg { position: fixed; }
  .page h2 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); } /* nur für Vorleseprogramme */
  .players { display: grid; grid-template-columns: repeat(auto-fit, minmax(134px, 1fr)); gap: 10px; }
  .player { background: #341b57; border-radius: 14px; padding: 8px 10px 13px; display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 6px; }
  .player b { text-align: left; font-size: .92rem; line-height: 1.2; overflow-wrap: anywhere; }
  /* Ausgeschieden: Karte ist umgedreht, auf der Rückseite stehen nur Name und Raus-Stempel */
  .player.out { box-sizing: border-box; min-height: 113px; grid-template-columns: 1fr; align-content: center; justify-items: center; gap: 10px; background: #26133f; }
  .player.out b { text-align: center; color: #e0d5f0; }
  .player.out .faces, .player.out .strike { display: none; }
  .stamp { display: none; padding: 5px 12px; border: 3px solid #ff5a66; border-radius: 8px; color: #ff5a66; font-size: 1.3rem; line-height: 1; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; transform: rotate(-7deg); }
  .player.out .stamp { display: block; }
  /* Spiel vorbei: Gewinner golden mit Krone, die anderen treten zurück */
  .player.winner { position: relative; background: #5a4210; box-shadow: 0 0 0 3px #f2cf63, 0 0 22px 4px rgb(242 207 99 / .55); animation: shine 1.4s ease-in-out infinite alternate; }
  .player.winner .strike { display: none; }
  .player.winner .stamp { display: block; grid-column: 1 / -1; justify-self: center; margin: 12px 0; border-color: #f2cf63; color: #f2cf63; }
  .player .crown { display: none; }
  .player.winner .crown { display: block; position: absolute; left: -9px; top: -20px; width: 38px; height: 31px; transform: rotate(-16deg); }
  .player.beaten { opacity: .6; }
  @keyframes shine { to { box-shadow: 0 0 0 3px #ffe9a3, 0 0 34px 10px rgb(242 207 99 / .8); } }
  @media (prefers-reduced-motion: reduce) { .player.winner { animation: none; } }
  .boom .crown { position: absolute; left: 50%; top: 42%; width: min(46vw, 30vh); translate: -50% calc(-50% - min(37vw, 24vh)); }
  .boom .flake { position: absolute; left: 0; top: 0; width: 11px; height: 18px; border-radius: 2px; opacity: 0; }
  .faces { display: flex; justify-content: center; gap: 3px; }
  .face { position: relative; width: 26px; height: 26px; }
  .face svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .face .empty, .face.lost .full { opacity: 0; }
  .face.lost .empty { opacity: 1; }
  /* Große Animation beim Verlust eines Lebens, liegt über allem und stört das Tippen nicht. */
  .boom { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; pointer-events: none;
    color: #fff; background: rgb(25 10 42 / .82); display: none; z-index: 10; }
  .boom.show { display: block; }
  .boom .big { position: absolute; left: 50%; top: 42%; width: min(72vw, 46vh); aspect-ratio: 1; translate: -50% -50%; }
  .boom .big svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .boom .wave, .boom .bit { position: absolute; left: 50%; top: 42%; opacity: 0; }
  .boom .wave { width: min(72vw, 46vh); aspect-ratio: 1; translate: -50% -50%; border: 10px solid #ff5a66; border-radius: 50%; box-sizing: border-box; }
  .boom .bit { width: 22px; height: 22px; margin: -11px; border-radius: 5px; }
  .boom p { position: absolute; z-index: 1; left: 16px; right: 16px; top: calc(42% + min(40vw, 26vh)); margin: 0; font-size: clamp(1.7rem, 8vw, 3rem); line-height: 1.15; font-weight: 800; overflow-wrap: anywhere; text-shadow: 0 3px 0 #17101f; }
  /* Kleiner Buzzer je Spieler, gebaut wie der große, mit stummem Smiley */
  .strike { grid-column: 1 / -1; justify-self: center; display: grid; place-items: center; position: relative; width: 48px; height: 48px; margin: 6px; padding: 0; border-radius: 50%; font-size: .8rem; line-height: 1; font-weight: 700; user-select: none; -webkit-user-select: none;
    background: radial-gradient(circle at 38% 24%, #ff7a6e 0, #e3202f 46%, #b50f25 100%);
    box-shadow: inset 0 -4px 0 #860a1b, 0 0 0 3px #d5cce2, 0 0 0 7px #58476f, 0 4px 0 7px #17101f; }
  .strike::before { content: ""; position: absolute; inset: -8px; border-radius: 50%; } /* größere Tippfläche */
  .strike svg { width: 32px; height: 32px; margin-top: -3px; }
  .strike:active { transform: scale(.93); background: radial-gradient(circle at 38% 24%, #f0594e 0, #c91829 46%, #9c0c1f 100%); box-shadow: inset 0 -1px 0 #860a1b, 0 0 0 4px #d5cce2, 0 0 0 8px #58476f, 0 3px 0 8px #17101f; }
  /* Gesperrt, solange nicht gebuzzert wurde: grau mit Schloss */
  .strike:disabled { cursor: default; transform: none; color: #e0d5f0; background: #4a3a63; box-shadow: inset 0 -4px 0 #35274a, 0 0 0 3px #8d7fa3, 0 0 0 7px #58476f, 0 4px 0 7px #17101f; }
  .strike .lock, .strike:disabled .mute { display: none; }
  .strike:disabled .lock { display: block; }
  /* Schalter: Display anlassen. Gestrichelt = gewünscht, aber noch nicht aktiv */
  .awake { display: flex; align-items: center; gap: 8px; flex: none; min-height: 44px; padding: 0; background: none; font-size: .9rem; }
  .awake i { position: relative; box-sizing: border-box; width: 46px; height: 28px; border: 2px solid #b79bdb; border-radius: 14px; background: #341b57; transition: background .2s; }
  .awake i::after { content: ""; position: absolute; left: 3px; top: 3px; width: 18px; height: 18px; border-radius: 50%; background: #e0d5f0; transition: transform .2s; }
  .awake[aria-checked="true"] i { border-color: #35d0ba; border-style: dashed; }
  .awake[aria-checked="true"] i::after { transform: translateX(18px); }
  .awake.on i { border-style: solid; background: #35d0ba; }
  .awake.on i::after { background: #10302c; }
  .awake:disabled { opacity: .5; cursor: default; }
  .version { margin-top: 14px; font-size: 0.75rem; color: #e0d5f0; }
  .edit { display: grid; gap: 8px; }
  .row { display: flex; gap: 8px; }
  .row input { flex: 1; min-width: 0; box-sizing: border-box; min-height: 48px; padding: 0 14px; font: inherit; font-size: 16px; color: inherit; background: #341b57; border: 2px solid transparent; border-radius: 12px; }
  .row input::placeholder { color: #e0d5f0; }
  .row input:focus { outline: none; border-color: #35d0ba; }
  .remove { flex: none; width: 48px; min-height: 48px; border-radius: 12px; background: #341b57; font-size: 1.3rem; }
  .add { min-height: 48px; border-radius: 12px; background: none; border: 2px dashed #b79bdb; }
`;

// Lachender Smiley = Leben, grauer mit zugenähtem Mund = verlorenes Leben
const LAUGHING = `<svg class="full" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#f2cf63"/>
  <path d="M8 58A46 46 0 0 0 92 58A44 40 0 0 1 8 58Z" fill="#d9a93a"/>
  <path d="M20 42Q30 26 40 42M60 42Q70 26 80 42" fill="none" stroke="#3a2105" stroke-width="7" stroke-linecap="round"/>
  <path d="M22 54H78C78 74 66 84 50 84S22 74 22 54Z" fill="#3a2105"/><path d="M34 76C38 68 62 68 66 76C61 82 56 84 50 84S39 82 34 76Z" fill="#ff5a66"/></svg>`;
const SILENCED = `<svg class="empty" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#6f5a8f"/>
  <g fill="none" stroke="#251338" stroke-width="7" stroke-linecap="round"><path d="M24 30L40 44M40 30L24 44M60 30L76 44M76 30L60 44"/>
  <path d="M28 68H72M38 61V75M50 61V75M62 61V75" stroke-width="5"/></g></svg>`;

// Holzgestell, in dem der Gong hängt
const FRAME = `<svg class="frame" viewBox="0 0 220 186" aria-hidden="true"><path d="M78 18L84 46M142 18L136 46" stroke="#e0d5f0" stroke-width="4" stroke-linecap="round"/>
  <path d="M26 20V174M194 20V174" stroke="#8a5a34" stroke-width="12"/><path d="M10 178H42M178 178H210" stroke="#6b4325" stroke-width="12" stroke-linecap="round"/>
  <path d="M10 16H210" stroke="#a06a3e" stroke-width="14" stroke-linecap="round"/></svg>`;

// Zahnrad für die Einstellungen (nur in der Web-App)
const GEAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="currentColor" stroke-width="4.4">${[0, 45, 90, 135].map((turn) => `<path d="M12 1.5V6M12 18V22.5" transform="rotate(${turn} 12 12)"/>`).join("")}</g><circle cx="12" cy="12" r="5.6" fill="none" stroke="currentColor" stroke-width="4"/></svg>`;

const INFO = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="7.4" r="1.6" fill="currentColor"/><path d="M12 11.2V17" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>`;

const PLAY = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M10 7.8V16.2L16.6 12Z" fill="currentColor"/></svg>`;

const RESTART = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12A7.5 7.5 0 1 1 16.8 6.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M17.8 1.8V7.6H12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// Bild auf dem kleinen Buzzer: stummer Smiley in Weiß
const MUTE = `<svg class="mute" viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"><circle cx="16" cy="16" r="13"/><path d="M8.8 10.2L13 14.4M13 10.2L8.8 14.4M19 10.2L23.2 14.4M23.2 10.2L19 14.4"/><path d="M9.5 21H22.5M13 18.8V23.2M19 18.8V23.2" stroke-width="2.2"/></g></svg>`;

const LOCK = `<svg class="lock" viewBox="0 0 32 32" aria-hidden="true"><path d="M10.5 15V11A5.5 5.5 0 0 1 21.5 11V15" fill="none" stroke="#e0d5f0" stroke-width="3"/><rect x="7" y="14" width="18" height="13" rx="3" fill="#e0d5f0"/><path d="M16 19V22.5" stroke="#4a3a63" stroke-width="3" stroke-linecap="round"/></svg>`;

const CROWN = `<svg class="crown" viewBox="0 0 76 62" aria-hidden="true"><path d="M8 50L3 17L22 30L38 5L54 30L73 17L68 50Z" fill="#f2cf63" stroke="#a87514" stroke-width="4" stroke-linejoin="round"/><path d="M8 50H68V58H8Z" fill="#e0a92e" stroke="#a87514" stroke-width="4" stroke-linejoin="round"/><circle cx="38" cy="39" r="5" fill="#ff5a66"/><circle cx="20" cy="41" r="4" fill="#35d0ba"/><circle cx="56" cy="41" r="4" fill="#35d0ba"/></svg>`;

// Teile der Gong-Animation: schwindelige Augen, Sterne, Schlägel
const EYE = `<svg class="eye" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#fff"/><path d="M20 20C22 17 26 20 24 24S14 27 13 20S20 9 27 13S34 26 27 31" fill="none" stroke="#3a2c05" stroke-width="3.5" stroke-linecap="round"/></svg>`;
const STAR = `<svg class="star" viewBox="0 0 24 24"><path d="M12 1L15 9L23 9.5L17 14.5L19 23L12 18L5 23L7 14.5L1 9.5L9 9Z" fill="#fff"/></svg>`;
const MALLET = `<svg class="mallet" viewBox="0 0 76 100"><path d="M64 94L26 30" stroke="#8a5a34" stroke-width="9" stroke-linecap="round"/><ellipse cx="22" cy="24" rx="21" ry="17" transform="rotate(-30 22 24)" fill="#ff5a66"/><path d="M9 20Q14 10 25 10" fill="none" stroke="#ffb0b5" stroke-width="4" stroke-linecap="round"/></svg>`;

const pickSound = (...choices) => {
  const choice = choices.find((c) => c !== undefined && c !== null);
  return choice === "builtin" ? "" : choice;
};

// Auswahlliste im Karten-Editor, eigene Pfade lassen sich dort auch eintippen.
const soundField = (name, file) => ({
  name,
  selector: {
    select: {
      mode: "dropdown",
      custom_value: true,
      options: [
        ...(file === "builtin" ? [] : [{ value: file, label: file.split("/").pop() }]),
        { value: "builtin", label: "Eingebauter Ton" },
      ],
    },
  },
});

class LachstoppCard extends HTMLElement {
  static getStubConfig() {
    return {
      title: "Lachstopp",
      minutes: 20,
      sound_start: SOUNDS.start,
      sound_stop: SOUNDS.stop,
      sound_end: SOUNDS.end,
    };
  }

  static getConfigForm() {
    const labels = {
      title: "Titel",
      minutes: "Spielzeit (Minuten)",
      countdown: "Countdown vor Start und Weiter (Sekunden, 0 = aus)",
      players: "Spieler (Vorgabe, in der Karte änderbar)",
      sound_start: "Sound für Start/Weiter",
      countdown_beeps: "Pieptöne im Countdown",
      sound_stop: "Sound für Stopp",
      sound_end: "Sound für das Spielende",
      sound_gong: "Sound für den Gong",
      sound_life: "Sound beim Verlust eines Lebens",
      flash_seconds: "Rot blinken beim Stopp (Sekunden, 0 = aus)",
      media_player: "Lautsprecher (nur mit eigenen Sounds)",
      keep_awake: "Display anlassen (Vorgabe, in der Karte umschaltbar)",
      pause_on_buzz: "Timer beim Buzzern anhalten",
    };
    return {
      schema: [
        { name: "title", selector: { text: {} } },
        { name: "minutes", selector: { number: { min: 1, max: 120, mode: "box" } } },
        { name: "countdown", default: 3, selector: { number: { min: 0, max: 60, mode: "box" } } },
        { name: "players", selector: { text: { multiple: true } } },
        soundField("sound_start", SOUNDS.start),
        { name: "countdown_beeps", selector: { boolean: {} } },
        soundField("sound_stop", SOUNDS.stop),
        soundField("sound_end", SOUNDS.end),
        soundField("sound_gong", SOUNDS.gong),
        soundField("sound_life", SOUNDS.life),
        { name: "flash_seconds", default: 4, selector: { number: { min: 0, max: 30, mode: "box" } } },
        { name: "media_player", selector: { entity: { domain: "media_player" } } },
        { name: "keep_awake", default: true, selector: { boolean: {} } },
        { name: "pause_on_buzz", default: true, selector: { boolean: {} } },
      ],
      computeLabel: (field) => labels[field.name] || field.name,
      computeHelper: (field) => (/^sound_/.test(field.name)
        ? "Auswählen oder eigenen Pfad eintippen, z. B. /local/hupe.mp3" : undefined),
    };
  }

  set hass(hass) {
    this._hass = hass;
  }

  setConfig(config) {
    const minutes = config.minutes === undefined ? 20 : Number(config.minutes);
    if (!(minutes > 0)) throw new Error("minutes muss größer als 0 sein");
    const countdown = config.countdown === undefined ? 3 : Number(config.countdown);
    if (!(countdown >= 0)) throw new Error("countdown darf nicht negativ sein");
    if (config.players && !Array.isArray(config.players)) throw new Error("players muss eine Liste sein");
    this._config = { title: "Lachstopp", pause_on_buzz: true, ...config, minutes, countdown };
    this._defaults = (config.players || []).map(String).filter((name) => name.trim());
    this._defaultsKey = JSON.stringify(this._defaults);
    this._duration = minutes * 60000;
    this._key = `lachstopp:${this._config.title}`;
    // Pieptöne würden einen eigenen Startsound stören, deshalb dann nur auf Wunsch.
    this._beeps = config.countdown_beeps === undefined ? !pickSound(config.sound_start, SOUNDS.start) : !!config.countdown_beeps;
    const before = this._sounds || {};
    this._sounds = {
      start: pickSound(config.sound_start, SOUNDS.start),
      stop: pickSound(config.sound_stop, config.sound_url, SOUNDS.stop), // sound_url: Name aus älteren Versionen
      end: pickSound(config.sound_end, SOUNDS.end),
      gong: pickSound(config.sound_gong, SOUNDS.gong),
      life: pickSound(config.sound_life, SOUNDS.life),
    };
    Object.values(this._audio || {}).forEach((audio) => audio.pause());
    // Unveränderte Sounds behalten, sonst ginge die Freischaltung durch das Antippen verloren.
    this._audio = Object.fromEntries(Object.entries(this._audio || {}).filter(([kind]) => before[kind] === this._sounds[kind]));
    // Bei anderer Spielzeit beginnt ein neues Spiel, die eingetragenen Namen bleiben aber stehen.
    const names = this._state && this._state.defaults === this._defaultsKey ? this._state.names : undefined;
    const saved = this._load();
    this._state = saved || this._fresh(names);
    if (!saved && names) this._save(); // sonst wären die Namen nach dem Neuladen weg
    this._awake = config.keep_awake !== false;
    try {
      const saved = localStorage.getItem(`${this._key}:display`);
      if (saved !== null) this._awake = saved === "1";
    } catch (e) {
      /* Dann gilt die Konfiguration. */
    }
    this._build();
    this._update();
    this._syncWakeLock();
  }

  connectedCallback() {
    clearInterval(this._interval);
    this._interval = setInterval(() => this._tick(), 100);
    // Das System hebt die Sperre beim Wegwechseln auf, danach neu anfordern.
    this._onVisible = this._onVisible || (() => this._syncWakeLock());
    document.addEventListener("visibilitychange", this._onVisible);
    this._syncWakeLock();
  }

  disconnectedCallback() {
    clearInterval(this._interval);
    clearTimeout(this._endTimer);
    this._hideBoom();
    this._stopGag();
    this._closeMenu();
    document.removeEventListener("visibilitychange", this._onVisible);
    this._syncWakeLock();
    clearTimeout(this._confirmTimer);
    this._confirming = false;
  }

  getCardSize() {
    return 9;
  }

  // --- Spielstand ---

  get _players() {
    return this._state.names;
  }

  _fresh(names = this._defaults) {
    const list = names.length ? [...names] : ["", "", ""];
    return {
      phase: "ready", // ready | countdown | running | buzzed | over
      remaining: this._duration,
      endAt: null,
      startAt: null, // Ende des Countdowns
      duration: this._duration,
      defaults: this._defaultsKey,
      names: list, // Vor dem Start bearbeitbar, leere Felder zählen nicht mit.
      lives: list.map(() => LIVES),
    };
  }

  _load() {
    try {
      const saved = JSON.parse(localStorage.getItem(this._key));
      const fits = saved && saved.duration === this._duration &&
        saved.defaults === this._defaultsKey && Array.isArray(saved.names) &&
        Array.isArray(saved.lives) && saved.lives.length === saved.names.length;
      return fits ? saved : null;
    } catch (e) {
      return null;
    }
  }

  _save() {
    try {
      localStorage.setItem(this._key, JSON.stringify(this._state));
    } catch (e) {
      /* Ohne Speicher läuft das Spiel trotzdem. */
    }
  }

  _remaining() {
    const s = this._state;
    return s.endAt ? Math.max(0, s.endAt - Date.now()) : s.remaining;
  }

  _tick() {
    if (!this._state) return;
    if (this._state.endAt && this._remaining() <= 0) {
      this._finish();
    } else if (this._state.phase === "countdown") {
      this._tickCountdown();
    } else if (this._state.endAt) {
      this._update();
    }
  }

  _countdownLeft() {
    return Math.max(1, Math.ceil((this._state.startAt - Date.now()) / 1000));
  }

  _tickCountdown() {
    const s = this._state;
    if (Date.now() >= s.startAt) {
      if (!s.endAt) s.endAt = s.startAt + s.remaining;
      s.startAt = null;
      s.phase = "running";
      if (this._config.countdown > 0 && this._beeps) this._tone("triangle", 988, 988, 0, 0.5, 0.45);
      if (navigator.vibrate) navigator.vibrate(200);
      if (this._config.countdown > 0) this._launch();
      this._save();
    } else if (this._countdownLeft() !== this._lastCount) {
      this._lastCount = this._countdownLeft();
      this._beat();
      if (this._beeps) this._tone("sine", 660, 660, 0, 0.1, 0.35);
    }
    this._update();
  }

  // Jede Sekunde: Zahl springt herein, Buzzer pumpt, der Ring läuft weiter ab.
  _beat() {
    const { buzzer, label, ring } = this._el;
    const left = this._state.startAt - Date.now();
    if (!buzzer.animate || left <= 0) return;
    if (this._ringRun) this._ringRun.cancel();
    const total = Math.max(left, this._config.countdown * 1000);
    this._ringRun = ring.animate([{ strokeDashoffset: 1 - left / total }, { strokeDashoffset: 1 }], { duration: left, fill: "forwards" });
    if (this._calm()) return;
    label.animate([
      { transform: "scale(2.6)", opacity: 0 }, { transform: "scale(.85)", opacity: 1, offset: 0.25 },
      { transform: "scale(1)", opacity: 1, offset: 0.4 }, { transform: "scale(1)", opacity: 1, offset: 0.8 },
      { transform: "scale(.6)", opacity: 0.2 }], { duration: 1000, easing: "ease-out" });
    buzzer.animate([
      { transform: "scale(.96)" }, { transform: "scale(.86)", offset: 0.12 }, { transform: "scale(1.04)", offset: 0.35 },
      { transform: "scale(.96)", offset: 0.6 }, { transform: "scale(.96)" }], { duration: 1000, easing: "ease-in-out" });
  }

  // Bei null: Der Buzzer schnellt hoch, Druckwellen, kurz "LOS!".
  _launch() {
    this._goUntil = Date.now() + 900;
    const { buzzer, label } = this._el;
    if (!buzzer.animate || this._calm()) return;
    buzzer.animate([
      { transform: "scale(.84)" }, { transform: "scale(1.16)", offset: 0.3 }, { transform: "scale(.95)", offset: 0.55 },
      { transform: "scale(1.04)", offset: 0.78 }, { transform: "scale(1)" }], { duration: 700, easing: "ease-out" });
    label.animate([{ transform: "scale(.3)" }, { transform: "scale(1.9)", offset: 0.35 }, { transform: "scale(1.6)", offset: 0.8 }, { transform: "scale(1)" }],
      { duration: 900, easing: "ease-out" });
    this.shadowRoot.querySelectorAll(".blast").forEach((el, i) => el.animate(
      [{ opacity: 0.95, transform: "scale(1)" }, { opacity: 0, transform: "scale(3.4)" }],
      { duration: 900, delay: i * 160, easing: "ease-out" }));
  }

  _begin() {
    const s = this._state;
    s.resuming = s.phase === "buzzed";
    if (!s.resuming) {
      s.names = s.names.map((name) => name.trim()).filter(Boolean);
      s.lives = s.names.map(() => LIVES);
    }
    this._hideBoom();
    s.phase = "countdown";
    s.startAt = Date.now() + this._config.countdown * 1000;
    // Der Startsound läuft schon zum Countdown, der erste Piepton entfällt dafür.
    this._lastCount = this._countdownLeft();
    this._playSound("start");
    this._unlockSound("end");
    this._beat();
    this._save();
    if (!s.resuming) this._renderPlayers();
    this._tickCountdown();
  }

  _press() {
    // Kurze Sperre nach Stopp und Spielende, damit ein zweiter Druck nicht gleich weiterspielt oder das Ergebnis löscht.
    if (Date.now() < (this._lockUntil || 0)) return;
    const s = this._state;
    if (s.endAt && this._remaining() <= 0) return this._finish();
    if (s.phase === "over") return this._reset();
    if (s.phase === "countdown") return; // Doppeltes Drücken ignorieren
    if (s.phase !== "running") return this._begin();
    if (navigator.vibrate) navigator.vibrate(120);
    this._playSound("stop");
    this._flashRed();
    s.phase = "buzzed";
    this._lockUntil = Date.now() + 1000;
    if (this._config.pause_on_buzz) {
      s.remaining = this._remaining();
      s.endAt = null;
    }
    this._save();
    this._update();
  }

  _tapPlayer(index) {
    const s = this._state;
    if (s.phase !== "buzzed" || s.lives[index] <= 0) return; // erst nach dem Buzzern
    // Kurze Sperre, damit ein Doppeltipp nicht zwei Leben kostet.
    const now = Date.now();
    if (now - (this._lastStrike?.[index] || 0) < 900) return;
    this._lastStrike = { ...this._lastStrike, [index]: now };
    s.lives[index] -= 1;
    this._playSound("life");
    if (navigator.vibrate) navigator.vibrate([80, 60, 80]);
    this._loseLife(index);
    // Nur noch eine Person übrig: Spiel vorbei (allein gespielt: wenn alle Leben weg sind).
    const alive = s.lives.filter((n) => n > 0).length;
    if (alive <= (this._players.length > 1 ? 1 : 0)) return this._finish(3250); // erst „ist raus!“ und das Umdrehen der Karte zeigen
    this._save();
    this._update();
  }

  // soundDelay: Der Schlusston wartet, bis der Ton für das letzte Leben verklungen ist.
  _finish(delay = 0) {
    const s = this._state;
    s.remaining = this._remaining();
    s.endAt = null;
    s.startAt = null;
    s.phase = "over";
    this._lockUntil = Date.now() + 1000;
    clearTimeout(this._endTimer);
    const end = () => {
      this._playSound("end");
      this._celebrate();
    };
    if (delay) this._endTimer = setTimeout(end, delay);
    else end();
    if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 600]);
    this._save();
    this._update();
  }

  // Menü oben rechts (nur in der Web-App)
  _buildMenu($) {
    this._closeMenu();
    this._el.menu = $(".menu");
    this._el.items = $(".items");
    this._el.restart = $(".restart");
    const choose = (name) => () => {
      this._closeMenu();
      this.dispatchEvent(new CustomEvent(name));
    };
    $(".intro").addEventListener("click", choose("lachstopp-intro"));
    $(".info").addEventListener("click", choose("lachstopp-info"));
    $(".gear").addEventListener("click", choose("lachstopp-settings"));
    $(".cancel").addEventListener("click", () => this._askReset());
    this._el.restart.addEventListener("click", () => {
      this._askReset();
      if (!this._confirming) this._closeMenu(); // Bei der Rückfrage bleibt das Menü offen.
    });
    this._el.menu.addEventListener("click", () => (this._menuOpen ? this._closeMenu() : this._openMenu()));
  }

  _openMenu() {
    this._menuOpen = new AbortController();
    this._el.items.hidden = false;
    this._el.menu.setAttribute("aria-expanded", "true");
    const { signal } = this._menuOpen;
    // Tippen daneben schließt das Menü. Der Buzzer reagiert dabei trotzdem sofort.
    const tools = this._el.items.parentNode;
    window.addEventListener("pointerdown", (event) => {
      if (!event.composedPath().includes(tools)) this._closeMenu();
    }, { signal });
    window.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      this._closeMenu();
      this._el.menu.focus();
    }, { signal });
  }

  _closeMenu() {
    if (!this._menuOpen) return;
    this._menuOpen.abort();
    this._menuOpen = null;
    this._el.items.hidden = true;
    this._el.menu.setAttribute("aria-expanded", "false");
  }

  _askReset() {
    if (this._state.phase === "ready") return;
    if (this._state.phase === "countdown" && this._state.resuming) {
      // Nur das Weiterspielen abbrechen, nicht das ganze Spiel.
      this._stopSounds();
      this._state.phase = "buzzed";
      this._state.startAt = null;
      this._save();
      return this._update();
    }
    if (["over", "countdown"].includes(this._state.phase) || this._confirming) return this._reset();
    this._confirming = true;
    this._update();
    this._confirmTimer = setTimeout(() => {
      this._confirming = false;
      this._update();
    }, 3000);
  }

  _reset() {
    if (this._state.phase === "countdown") this._stopSounds();
    clearTimeout(this._endTimer);
    clearTimeout(this._confirmTimer);
    this._confirming = false;
    this._lastStrike = {};
    this._lockUntil = 0;
    this._hideBoom();
    this._state = this._fresh(this._state.names);
    this._save();
    this._renderPlayers();
    this._update();
  }

  // --- Sound ---

  _context() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!this._ctx) this._ctx = new Ctx();
    if (this._ctx.state !== "running") this._ctx.resume().catch(() => {});
    return this._ctx;
  }

  _tone(type, from, to, start, length, volume) {
    const ctx = this._context();
    if (!ctx) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
    gain.gain.setValueAtTime(volume, t + length * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  // Manche Browser erlauben Ton nur direkt beim Antippen. Der Schlusssound kommt
  // später von selbst, deshalb wird er beim Antippen einmal stumm angespielt.
  _unlockSound(kind) {
    const url = this._sounds[kind];
    if (!url || this._config.media_player) return;
    const audio = this._audio[kind] || (this._audio[kind] = new Audio(url));
    audio.muted = true;
    audio.play().then(() => {
      if (audio.muted) audio.pause();
    }).catch(() => {});
  }

  _stopSounds() {
    Object.values(this._audio).forEach((audio) => audio.pause());
    const entity = this._config.media_player;
    if (entity && this._hass && this._sounds.start) {
      Promise.resolve(this._hass.callService("media_player", "media_stop", { entity_id: entity })).catch(() => {});
    }
  }

  _playSound(kind) {
    this._context(); // Schaltet den Schlusston beim ersten Antippen frei.
    Object.values(this._audio).forEach((audio) => audio.pause());
    const url = this._sounds[kind];
    const entity = this._config.media_player;
    if (!url) return this._synth(kind);
    if (entity && this._hass) {
      Promise.resolve(this._hass.callService("media_player", "play_media", {
        entity_id: entity,
        media_content_id: new URL(url, location.origin).href,
        media_content_type: "music",
      })).catch(() => this._synth(kind));
      return;
    }
    const audio = this._audio[kind] || (this._audio[kind] = new Audio(url));
    audio.muted = false;
    audio.currentTime = 0;
    audio.play().catch((error) => {
      // AbortError: Der andere Sound hat diesen abgelöst, kein Ersatzton nötig.
      if (error.name !== "AbortError") this._synth(kind);
    });
  }

  // Angeschlagener Ton, der sofort da ist und langsam ausklingt
  _ring(frequency, volume, length) {
    const ctx = this._context();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(frequency * 1.02, t);
    osc.frequency.exponentialRampToValueAtTime(frequency, t + 0.25);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  _synth(kind) {
    if (kind === "start") {
      // Kurz, kurz, lang und aufsteigend
      this._tone("triangle", 440, 440, 0, 0.12, 0.4);
      this._tone("triangle", 587, 587, 0.15, 0.12, 0.4);
      this._tone("triangle", 880, 880, 0.3, 0.4, 0.4);
    } else if (kind === "end") {
      // Drei Schläge abwärts, dann ein langer Schlussakkord
      [523, 415, 330].forEach((f, i) => this._tone("triangle", f, f * 0.98, i * 0.35, 0.32, 0.4));
      [131, 262, 330, 392].forEach((f) => this._tone("triangle", f, f * 0.99, 1.1, 1.8, 0.2));
    } else if (kind === "gong") {
      // Tiefer Grundton mit schrägen Obertönen, die unterschiedlich lange nachklingen
      [[98, 0.4, 4], [146, 0.22, 3.2], [207, 0.2, 2.6], [271, 0.14, 2], [389, 0.1, 1.3], [562, 0.06, 0.7]]
        .forEach(([f, volume, length]) => this._ring(f, volume, length));
    } else if (kind === "life") {
      // Zwei Töne, die nach unten wegrutschen
      this._tone("triangle", 494, 370, 0, 0.22, 0.4);
      this._tone("triangle", 370, 139, 0.26, 0.5, 0.4);
    } else {
      // Tief und schnarrend
      this._tone("sawtooth", 196, 165, 0, 0.6, 0.22);
      this._tone("square", 147, 123, 0, 0.6, 0.14);
    }
  }

  // --- Display wach halten, solange die Karte sichtbar ist ---

  async _syncWakeLock() {
    const wanted = () => this._awake && this.isConnected && document.visibilityState === "visible";
    if (!wanted()) {
      const lock = this._wakeLock;
      this._wakeLock = null;
      if (lock) lock.release().catch(() => {});
    } else if (navigator.wakeLock && !this._wakeLock && !this._lockPending) {
      this._lockPending = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (wanted()) {
          this._wakeLock = lock;
          lock.addEventListener("release", () => {
            if (this._wakeLock === lock) this._wakeLock = null;
            this._updateAwake();
          });
        } else {
          lock.release().catch(() => {});
        }
      } catch (e) {
        /* Abgelehnt, z. B. im Stromsparmodus. Nächster Versuch beim Antippen. */
      }
      this._lockPending = false;
    }
    this._updateAwake();
  }

  _toggleAwake() {
    this._awake = !this._awake;
    try {
      localStorage.setItem(`${this._key}:display`, this._awake ? "1" : "0");
    } catch (e) {
      /* Einstellung gilt dann nur bis zum Neuladen. */
    }
    this._syncWakeLock();
  }

  _updateAwake() {
    if (!this._el) return;
    const button = this._el.awake;
    const possible = !!navigator.wakeLock;
    button.disabled = !possible;
    button.setAttribute("aria-checked", String(!!this._awake && possible));
    button.classList.toggle("on", !!(this._awake && this._wakeLock));
  }

  // --- Anzeige ---

  _build() {
    this._shown = null;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>${STYLE}</style>
      <ha-card>
        <div class="bg"></div>
        <div class="head"><h2></h2><button class="awake" type="button" role="switch" aria-label="Display anlassen"><i></i>Display</button><div class="tools">${this._config.page ? `<button class="cancel" type="button">Abbrechen</button>
          <button class="menu" type="button" aria-label="Menü" aria-expanded="false"><i></i><i></i><i></i></button>
          <div class="items" hidden><button class="restart" type="button">${RESTART}<span class="reset-text"></span></button>
            <button class="intro" type="button">${PLAY}<span>Einführung ansehen</span></button>
            <button class="info" type="button">${INFO}<span>Anleitung &amp; Info</span></button>
            <button class="gear" type="button">${GEAR}<span>Einstellungen</span></button></div>` : `<button class="reset reset-text" type="button"></button>`}</div></div>
        <div class="time" role="timer"></div>
        <div class="status" aria-live="polite"></div>
        <div class="stage"><div class="rays"></div><i class="blast"></i><i class="blast"></i><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" pathLength="1"/></svg><button class="buzzer" type="button"><span class="label"></span></button>
          <div class="stand">${FRAME}<button class="gong" type="button" aria-label="Gong"><i></i><i></i><i></i>${EYE}${EYE}<span class="word" aria-hidden="true">BOOONG!</span>${STAR.repeat(8)}${MALLET}</button></div></div>
        <div class="players"></div>
        <div class="boom" popover="manual" aria-hidden="true"></div>
        <div class="version">Version ${VERSION}</div>
      </ha-card>`;
    const $ = (sel) => this.shadowRoot.querySelector(sel);
    this._el = {
      card: $("ha-card"), reset: $(".reset-text"), time: $(".time"), 
      label: $(".label"), ring: $(".ring circle"), bg: $(".bg"), boom: $(".boom"), status: $(".status"), buzzer: $(".buzzer"),
    };
    // Die Strahlen drehen sich, solange der Timer läuft.
    const rays = $(".rays");
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._spin = rays.animate && !calm
      ? rays.animate([{ transform: "scale(2) rotate(0deg)" }, { transform: "scale(2) rotate(360deg)" }],
        { duration: 60000, iterations: Infinity })
      : null;
    if (this._spin) this._spin.pause();
    $("h2").textContent = this._config.title;
    this._el.awake = $(".awake");
    this._el.awake.addEventListener("click", () => this._toggleAwake());
    this._el.card.addEventListener("click", (event) => {
      if (!this._el.awake.contains(event.target) && this._awake && !this._wakeLock) this._syncWakeLock();
    });
    $(".gong").addEventListener("click", () => {
      if (navigator.vibrate) navigator.vibrate(60);
      this._playSound("gong");
      this._shakeGong();
    });
    if (this._config.page) this._buildMenu($);
    else this._el.reset.addEventListener("click", () => this._askReset());
    this._el.buzzer.addEventListener("click", () => this._press());
    this._el.list = $(".players");
    this._renderPlayers();
  }

  _renderPlayers() {
    const list = this._el.list;
    list.replaceChildren();
    this._el.players = [];
    if (this._state.phase === "ready") {
      list.className = "edit";
      this._players.forEach((name, i) => list.append(this._nameRow(name, i)));
      const add = document.createElement("button");
      add.type = "button";
      add.className = "add";
      add.textContent = "+ Spieler hinzufügen";
      add.addEventListener("click", () => this._addPlayer());
      list.append(add);
      return;
    }
    list.className = "players";
    this._el.players = this._players.map((name, i) => {
      const box = document.createElement("div");
      const label = document.createElement("b");
      label.textContent = name;
      const row = document.createElement("div");
      row.className = "faces";
      row.setAttribute("role", "img");
      const faces = Array.from({ length: LIVES }, () => {
        const face = document.createElement("span");
        face.className = "face";
        face.innerHTML = SILENCED + LAUGHING;
        row.append(face);
        return face;
      });
      const button = document.createElement("button");
      button.type = "button";
      button.className = "strike";
      button.innerHTML = `${MUTE}${LOCK}`;
      button.addEventListener("click", () => this._tapPlayer(i));
      const stamp = document.createElement("div");
      stamp.className = "stamp";
      stamp.textContent = "Raus";
      box.append(label, row, button, stamp);
      box.insertAdjacentHTML("beforeend", CROWN);
      list.append(box);
      return { box, row, faces, button, name };
    });
  }

  // Leben gestrichen: kleiner Smiley verstummt, dazu die große Animation.
  _loseLife(index) {
    const player = this._el.players[index];
    const { box, faces, name } = player;
    const left = this._state.lives[index];
    if (box.animate && !this._calm()) {
      box.animate([0, -7, 7, -5, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 450 });
      faces[left].querySelector(".empty").animate(
        [{ transform: "scale(0) rotate(-90deg)" }, { transform: "scale(1.35)", offset: 0.6 }, { transform: "scale(1)" }],
        { duration: 600, easing: "ease-out" });
      if (!left) this._flipOut(player);
    }
    this._boom(left ? `${name} verliert ein Leben!` : `${name} ist raus!`);
  }

  // Ausgeschieden: Sobald die große Animation ausblendet, dreht sich die Karte auf die Rückseite.
  _flipOut(player) {
    player.flipping = true; // Bis zur halben Drehung bleibt die Vorderseite zu sehen.
    const turn = (angle, lift) => `perspective(700px) rotateY(${angle}deg) scale(${lift})`;
    const first = player.box.animate([{ transform: turn(0, 1) }, { transform: turn(90, 1.12) }], { delay: 2300, duration: 300, easing: "ease-in" });
    first.onfinish = () => {
      player.flipping = false;
      this._update();
      player.box.animate([{ transform: turn(-90, 1.12) }, { transform: turn(14, 1.05), offset: 0.6 }, { transform: turn(-6, 1), offset: 0.82 }, { transform: turn(0, 1) }], { duration: 650, easing: "ease-out" });
    };
  }

  _calm() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  _hideBoom() {
    clearTimeout(this._boomTimer);
    const boom = this._el && this._el.boom;
    if (!boom) return;
    if (boom.matches(".show") && boom.hidePopover) try { boom.hidePopover(); } catch (e) { /* war schon zu */ }
    boom.classList.remove("show");
    boom.replaceChildren();
  }

  // Siegerehrung: Gekrönter Smiley, dazu schießt Konfetti aus den Ecken und regnet herunter.
  _celebrate() {
    const winners = this._players.filter((_, i) => this._hasWon(i));
    if (!winners.length || !this._el || !this.isConnected) return;
    this._hideBoom();
    const boom = this._el.boom;
    if (!boom.animate) return;
    const calm = this._calm();
    const total = 5000;
    const list = winners.length > 1 ? `${winners.slice(0, -1).join(", ")} und ${winners[winners.length - 1]}` : winners[0];
    let text = `${list} ${winners.length > 1 ? "gewinnen!" : "gewinnt!"}`;
    if (winners.length > 3) text = winners.length === this._players.length ? "Alle gewinnen!" : `${winners.length} haben gewonnen!`;
    const big = document.createElement("div");
    big.className = "big";
    big.innerHTML = LAUGHING;
    const label = document.createElement("p");
    label.textContent = text;
    boom.append(big, label);
    boom.insertAdjacentHTML("beforeend", CROWN);
    const crown = boom.lastElementChild;
    boom.classList.add("show");
    if (boom.showPopover) try { boom.showPopover(); } catch (e) { /* dann per z-index */ }
    this._boomTimer = setTimeout(() => this._hideBoom(), total);
    boom.animate([{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: total, fill: "both" });
    if (calm) return;

    big.animate([{ transform: "scale(0) rotate(-160deg)" }, { transform: "scale(1.15) rotate(8deg)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 550, easing: "ease-out", fill: "backwards" });
    big.animate([{ transform: "rotate(-6deg)" }, { transform: "translateY(-5%) rotate(6deg)" }], { duration: 300, delay: 1100, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    // Die Krone fällt von oben auf den Kopf und federt nach.
    crown.animate([
      { transform: "translateY(-90vh) rotate(-50deg)", easing: "ease-in" }, { transform: "translateY(12%) scale(1.15, .8)", offset: 0.55 },
      { transform: "translateY(-14%) rotate(5deg)", offset: 0.75 }, { transform: "none" }], { duration: 650, delay: 450, fill: "backwards" });
    crown.animate([{ transform: "rotate(-6deg)" }, { transform: "translateY(-10%) rotate(6deg)" }], { duration: 300, delay: 1100, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    label.animate([{ transform: "scale(0)" }, { transform: "scale(1.2)", offset: 0.6 }, { transform: "scale(1)" }], { duration: 420, delay: 850, easing: "ease-out", fill: "backwards" });

    const colors = ["#f2cf63", "#ff5a66", "#35d0ba", "#ffffff", "#5cc8ff", "#ff9bd2"];
    const width = window.innerWidth;
    const height = window.innerHeight;
    const random = (from, to) => from + Math.random() * (to - from);
    const flake = (i) => {
      const el = document.createElement("div");
      el.className = "flake";
      el.style.background = colors[i % colors.length];
      if (i % 4 === 0) el.style.borderRadius = "50%";
      boom.append(el);
      return el;
    };
    // Zwei Salven aus den unteren Ecken
    for (let i = 0; i < 60; i++) {
      const left = i % 2 === 0;
      const x = left ? -20 : width + 20;
      const peak = random(0.08, 0.95) * width;
      const top = random(0.02, 0.5) * height;
      const land = peak + (left ? 1 : -1) * random(0, 90);
      const turn = random(500, 1100);
      flake(i).animate([
        { opacity: 1, transform: `translate(${x}px, ${height}px) scale(1.3)`, easing: "cubic-bezier(.1,.7,.4,1)" },
        { opacity: 1, transform: `translate(${peak}px, ${top}px) rotate(${turn}deg)`, offset: 0.35, easing: "cubic-bezier(.5,0,.9,.6)" },
        { opacity: 1, transform: `translate(${land}px, ${height + 30}px) rotate(${turn * 2}deg)` },
      ], { duration: random(2300, 3200), delay: (i < 30 ? 600 : 1500) + random(0, 160) });
    }
    // Dazu Konfettiregen von oben
    for (let i = 0; i < 50; i++) {
      const x = random(0, width);
      const sway = random(-70, 70);
      flake(i).animate([
        { opacity: 1, transform: `translate(${x}px, -30px)` },
        { opacity: 1, transform: `translate(${x + sway}px, ${height * 0.5}px) rotate(${random(200, 500)}deg) rotateX(400deg)`, offset: 0.5 },
        { opacity: 1, transform: `translate(${x - sway * 0.4}px, ${height + 30}px) rotate(${random(500, 900)}deg) rotateX(900deg)` },
      ], { duration: random(1900, 2900), delay: random(900, 2300) });
    }
  }

  // Der Smiley springt groß ins Bild, lacht, platzt und fällt stumm herunter.
  _boom(text) {
    this._hideBoom();
    const boom = this._el.boom;
    if (!boom.animate) return;
    const add = (className, html = "") => {
      const el = document.createElement("div");
      el.className = className;
      el.innerHTML = html;
      boom.append(el);
      return el;
    };
    const calm = this._calm();
    const total = 2500;
    const burst = 1000;
    const wave = calm ? [] : [add("wave"), add("wave")];
    const big = add("big", SILENCED + LAUGHING);
    const label = document.createElement("p");
    label.textContent = text;
    boom.append(label);
    boom.classList.add("show");
    if (boom.showPopover) try { boom.showPopover(); } catch (e) { /* dann per z-index */ }
    this._boomTimer = setTimeout(() => this._hideBoom(), total);
    boom.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], { duration: total, fill: "both" });
    const [mute, laugh] = big.children;
    if (calm) {
      laugh.style.opacity = 0;
      return;
    }
    const at = (time) => time / total;
    big.animate([
      { transform: "scale(0) rotate(-200deg)", easing: "cubic-bezier(.2,.9,.3,1.3)" },
      { transform: "scale(1)", offset: at(380) },
      ...[1, 2, 3, 4, 5, 6].map((n) => ({
        transform: `translateY(${n % 2 ? -5 : 3}%) rotate(${n % 2 ? -8 : 8}deg) scale(${1 + n * 0.03})`, offset: at(380 + n * 90) })),
      { transform: "scale(1.45)", offset: at(burst), easing: "ease-out" },
      { transform: "scale(.92)", offset: at(burst + 160) },
      { transform: "scale(1)", offset: at(burst + 300) },
      { transform: "scale(1) rotate(-6deg)", offset: at(1750), easing: "cubic-bezier(.6,0,.9,.5)" },
      { transform: "translateY(110vh) rotate(80deg)" },
    ], { duration: total, fill: "both" });
    laugh.animate([{ opacity: 1 }, { opacity: 1, offset: at(burst) }, { opacity: 0, offset: at(burst + 40) }, { opacity: 0 }], { duration: total, fill: "both" });
    mute.animate([{ opacity: 0 }, { opacity: 0, offset: at(burst - 20) }, { opacity: 1, offset: at(burst) }, { opacity: 1 }], { duration: total, fill: "both" });
    wave.forEach((el, i) => el.animate([{ opacity: 1, transform: "scale(.7)" }, { opacity: 0, transform: "scale(2.8)" }],
      { duration: 800, delay: burst + i * 170, easing: "ease-out" }));
    const colors = ["#f2cf63", "#ff5a66", "#35d0ba", "#ffffff"];
    const reach = Math.max(window.innerWidth, window.innerHeight) * 0.5;
    for (let i = 0; i < 28; i++) {
      const bit = add("bit");
      bit.style.background = colors[i % colors.length];
      const angle = (i / 28) * 2 * Math.PI + Math.random() * 0.2;
      const far = reach * (0.55 + Math.random() * 0.45);
      const x = Math.cos(angle) * far;
      const y = Math.sin(angle) * far;
      bit.animate([
        { opacity: 1, transform: "translate(0, 0) scale(1.5)" },
        { opacity: 1, transform: `translate(${x * 0.8}px, ${y * 0.8}px) rotate(300deg)`, offset: 0.5 },
        { opacity: 0, transform: `translate(${x}px, ${y + 180}px) rotate(620deg) scale(.5)` },
      ], { duration: 1200, delay: burst, easing: "ease-out" });
    }
    label.animate([{ transform: "scale(0)" }, { transform: "scale(1.15)", offset: 0.6 }, { transform: "scale(1)" }],
      { duration: 380, delay: burst, easing: "ease-out", fill: "backwards" });
  }

  _nameRow(name, index) {
    const row = document.createElement("div");
    row.className = "row";
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 24;
    input.autocomplete = "off";
    input.placeholder = `Name ${index + 1}`;
    input.setAttribute("aria-label", `Name von Spieler ${index + 1}`);
    input.value = name;
    input.addEventListener("input", () => {
      this._state.names[index] = input.value;
      this._save();
    });
    input.addEventListener("keydown", (event) => {
      event.stopPropagation(); // Sonst reagieren Tastenkürzel von Home Assistant.
      if (event.key !== "Enter" || event.isComposing) return;
      const next = this._el.list.querySelectorAll("input")[index + 1];
      if (next) next.focus();
      else if (input.value.trim()) this._addPlayer();
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Spieler ${index + 1} entfernen`);
    remove.addEventListener("click", () => {
      this._state.names.splice(index, 1);
      this._state.lives.splice(index, 1);
      this._save();
      this._renderPlayers();
    });
    row.append(input, remove);
    return row;
  }

  _addPlayer() {
    this._state.names.push("");
    this._state.lives.push(LIVES);
    this._save();
    this._renderPlayers();
    const inputs = this._el.list.querySelectorAll("input");
    inputs[inputs.length - 1].focus();
  }

  // Nach Spielende: Wer die meisten Leben hat, gewinnt.
  _hasWon(index) {
    const { phase, lives } = this._state;
    return phase === "over" && lives[index] > 0 && lives[index] === Math.max(...lives);
  }

  _statusText() {
    const s = this._state;
    if (s.phase === "ready") return "Namen eintragen und Buzzer drücken. Dann gilt: nicht lachen!";
    if (s.phase === "countdown") return s.resuming ? "Gleich geht es weiter …" : "Macht euch bereit …";
    if (s.phase === "running") return "Jemand lacht? Buzzer drücken!";
    if (s.phase === "buzzed") {
      return this._players.length
        ? "Erwischt! Wer hat gelacht? Kleinen Buzzer drücken, dann den großen."
        : "Erwischt! Weiter geht es mit dem Buzzer.";
    }
    const winners = this._players.filter((_, i) => this._hasWon(i));
    const intro = s.remaining > 0 ? "Spiel vorbei!" : "Zeit abgelaufen!";
    if (!winners.length) return intro;
    return `${intro} ${winners.length > 1 ? "Es gewinnen" : "Es gewinnt"}: ${winners.join(", ")}`;
  }

  // Gong angeschlagen: Er leuchtet auf, schwingt aus und schickt Schallwellen los.
  _shakeGong() {
    const gong = this.shadowRoot.querySelector(".gong");
    if (!gong.animate) return;
    (this._gongMoves || []).forEach((move) => move.cancel());
    const moves = this._gongMoves = [gong.animate(
      [{ filter: "brightness(1.5)" }, { filter: "brightness(1)" }], { duration: 700, easing: "ease-out" })];
    if (this._calm()) return;
    const total = 1500;
    const run = (el, frames, options) => moves.push(el.animate(frames, { duration: total, ...options }));
    const word = gong.querySelector(".word");
    // Der Schlägel saust herunter und federt zurück.
    run(gong.querySelector(".mallet"), [
      { opacity: 1, transform: "rotate(48deg)", easing: "ease-in" }, { opacity: 1, transform: "rotate(-24deg)", offset: 0.07, easing: "ease-out" },
      { opacity: 1, transform: "rotate(34deg)", offset: 0.24 }, { opacity: 1, transform: "rotate(22deg)", offset: 0.38 }, { opacity: 0, transform: "rotate(60deg)", offset: 0.55 }, { opacity: 0 }]);
    // Der Gong wabbelt wie Pudding und pendelt an den Seilen.
    run(gong, [[1, 1, 0], [1, 1, 0], [0.8, 1.12, 13], [1.14, 0.9, -10], [0.9, 1.07, 8], [1.06, 0.95, -6], [0.97, 1.02, 4], [1.01, 0.99, -2], [1, 1, 0]]
      .map(([x, y, turn], i) => ({ transform: `scale(${x}, ${y}) rotate(${turn}deg)`, offset: [0, 0.06, 0.12, 0.24, 0.36, 0.48, 0.62, 0.78, 1][i] })));
    run(word, [0, -7, 7, -6, 6, -4, 3, 0].map((x, i) => ({ opacity: i % 7 ? 1 : 0, transform: `translateX(${x}px) rotate(${x}deg) scale(${i ? 1 : 0.3})` })));
    gong.querySelectorAll(".eye").forEach((eye, i) => run(eye, [
      { opacity: 0, transform: "scale(0)" }, { opacity: 0, transform: "scale(0)", offset: 0.07 }, { opacity: 1, transform: "scale(1.35) rotate(90deg)", offset: 0.17 },
      { opacity: 1, transform: `scale(1) rotate(${i ? -900 : 900}deg)`, offset: 0.9 }, { opacity: 0, transform: `scale(0) rotate(${i ? -1000 : 1000}deg)` }]));
    gong.querySelectorAll(".star").forEach((star, i) => {
      const angle = (i / 8) * 2 * Math.PI + 0.3;
      const x = Math.cos(angle) * 150;
      const y = Math.sin(angle) * 125;
      run(star, [{ opacity: 1, transform: "scale(.3)" }, { opacity: 1, transform: `translate(${x * 0.8}px, ${y * 0.8}px) rotate(200deg) scale(1.2)`, offset: 0.5 },
        { opacity: 0, transform: `translate(${x}px, ${y + 30}px) rotate(420deg) scale(.4)` }], { duration: 1000, delay: 100, easing: "ease-out" });
    });
    gong.querySelectorAll("i").forEach((wave, i) => run(wave,
      [{ opacity: 0.9, transform: "scale(1)" }, { opacity: 0, transform: "scale(2)" }], { duration: 1000, delay: 100 + i * 200, easing: "ease-out" }));
  }

  // --- Klappanzeige ---

  _showTime(text) {
    if (this._shown === text) return;
    this._shown = text;
    const time = this._el.time;
    time.setAttribute("aria-label", text);
    if (!this._digits || this._digits.length !== text.length || !time.contains(this._digits[0])) {
      time.classList.toggle("long", text.length > 5);
      time.replaceChildren(...(this._digits = [...text].map((char) => this._makeDigit(char))));
    } else {
      this._digits.forEach((digit, i) => this._flip(digit, text[i]));
    }
  }

  _makeDigit(char) {
    const el = document.createElement("div");
    el.setAttribute("aria-hidden", "true");
    el.char = char;
    if (char === ":") {
      el.className = "colon";
      el.textContent = char;
      return el;
    }
    el.className = "digit";
    // Reihenfolge: feste Hälften oben/unten, dann das Blatt (Vorderseite oben, Rückseite unten)
    el.halves = ["up", "down", "up leaf", "down leaf"].map((name) => {
      const half = document.createElement("div");
      half.className = `half ${name}`;
      const span = document.createElement("span");
      span.textContent = char;
      half.append(span);
      el.append(half);
      return half;
    });
    return el;
  }

  _flip(el, char) {
    if (el.char === char) return;
    const old = el.char;
    el.char = char;
    const [up, down, front, back] = el.halves;
    const set = (half, value) => { half.firstChild.textContent = value; };
    (el.moves || []).forEach((move) => move.cancel());
    if (!front.animate || this._calm()) return el.halves.forEach((half) => set(half, char));
    set(up, char);
    set(down, old);
    set(front, old);
    set(back, char);
    const time = { duration: 460 };
    el.moves = [
      front.animate([{ visibility: "visible", transform: "rotateX(0)", easing: "ease-in" }, { visibility: "visible", transform: "rotateX(-90deg)", offset: 0.5 },
        { visibility: "hidden", transform: "rotateX(-90deg)", offset: 0.5 }, { visibility: "hidden", transform: "rotateX(-90deg)" }], time),
      back.animate([{ visibility: "hidden", transform: "rotateX(90deg)" }, { visibility: "hidden", transform: "rotateX(90deg)", offset: 0.5 },
        { visibility: "visible", transform: "rotateX(90deg)", offset: 0.5, easing: "ease-out" }, { visibility: "visible", transform: "rotateX(-14deg)", offset: 0.86 }, { visibility: "visible", transform: "rotateX(0)" }], time),
    ];
    el.moves[1].onfinish = () => set(down, char);
  }

  // --- Späße der Uhr ---

  // Kommt im laufenden Spiel in zufälligen Abständen, in der letzten Minute öfter.
  _maybeGag(left) {
    if (this._state.phase !== "running") {
      this._gagAt = 0;
      return this._stopGag();
    }
    const now = Date.now();
    const pause = left <= 60000 ? 3000 + Math.random() * 4000 : 6000 + Math.random() * 14000;
    if (!this._gagAt) this._gagAt = now + pause;
    if (now < this._gagAt) return;
    this._gagAt = now + pause;
    // Nie zweimal hintereinander derselbe Spaß.
    const names = ["shake", "jelly", "wave", "spin", "tipsy", "jump", "giggle"].filter((name) => name !== this._lastGag);
    this._gag(names[Math.floor(Math.random() * names.length)]);
  }

  _stopGag() {
    (this._gagMoves || []).forEach((move) => move.cancel());
    this._gagMoves = [];
    if (this._el) this._el.time.querySelectorAll(".ha").forEach((el) => el.remove());
  }

  _gag(name) {
    this._stopGag();
    const time = this._el.time;
    if (!time.animate || this._calm()) return;
    this._lastGag = name;
    const run = (el, frames, options) => this._gagMoves.push(el.animate(frames, options));
    const digits = this._digits;
    if (name === "shake") {
      // Rasselt wie ein Wecker
      const frames = Array.from({ length: 25 }, (_, i) => ({ transform: i % 24 ? `translate(${i % 2 ? -5 : 5}px, ${i % 3 - 1}px) rotate(${i % 2 ? -1.5 : 1.5}deg)` : "none" }));
      run(time, frames, { duration: 1100 });
    } else if (name === "jelly") {
      run(time, [[1, 1], [1.14, 0.72], [0.88, 1.2], [1.08, 0.88], [0.95, 1.07], [1.02, 0.98], [1, 1]].map(([x, y]) => ({ transform: `scale(${x}, ${y})` })), { duration: 1200, easing: "ease-in-out" });
    } else if (name === "wave") {
      // La Ola: eine Ziffer nach der anderen hüpft
      digits.forEach((el, i) => run(el, [{ transform: "none" }, { transform: "translateY(-.22em) rotate(-6deg)", offset: 0.35 }, { transform: "translateY(.05em) scaleY(.9)", offset: 0.7 }, { transform: "none" }],
        { duration: 600, delay: i * 130, iterations: 2, easing: "ease-in-out" }));
    } else if (name === "spin") {
      // Eine Ziffer dreht durch
      const list = digits.filter((el) => el.halves);
      run(list[Math.floor(Math.random() * list.length)], [{ transform: "none", easing: "ease-in" }, { transform: "rotate(-25deg)", offset: 0.18, easing: "ease-in-out" },
        { transform: "rotate(750deg) scale(1.1)", offset: 0.8 }, { transform: "rotate(720deg)" }], { duration: 1500 });
    } else if (name === "tipsy") {
      // Beschwipst: jede Ziffer kippt in eine andere Richtung und fängt sich wieder
      digits.forEach((el, i) => {
        const tilt = (i % 2 ? 1 : -1) * (10 + Math.random() * 8);
        run(el, [0, tilt, -tilt * 0.7, tilt * 0.8, -tilt * 0.3, 0].map((turn) => ({ transform: `rotate(${turn}deg)` })), { duration: 2200, easing: "ease-in-out" });
      });
    } else if (name === "jump") {
      // Holt Schwung, springt mit Salto und landet platt
      run(time, [{ transform: "none" }, { transform: "scale(1.1, .75) translateY(10%)", offset: 0.2, easing: "ease-out" }, { transform: "translateY(-28%) rotateX(180deg)", offset: 0.45, easing: "ease-in" },
        { transform: "translateY(0) rotateX(360deg)", offset: 0.68 }, { transform: "scale(1.12, .8) rotateX(360deg)", offset: 0.78 }, { transform: "scale(.97, 1.06) rotateX(360deg)", offset: 0.9 }, { transform: "rotateX(360deg)" }], { duration: 1500 });
    } else {
      // Die Uhr lacht selbst, dazu steigen Lacher auf
      digits.forEach((el, i) => run(el, [{ transform: "none" }, { transform: "translateY(-.09em) rotate(5deg)" }, { transform: "none" }, { transform: "translateY(-.09em) rotate(-5deg)" }, { transform: "none" }],
        { duration: 380, delay: i * 40, iterations: 5 }));
      for (let i = 0; i < 6; i++) {
        const ha = document.createElement("span");
        ha.className = "ha";
        ha.textContent = i % 2 ? "ha" : "hi";
        ha.setAttribute("aria-hidden", "true");
        ha.style.left = `${8 + i * 15}%`;
        time.append(ha);
        run(ha, [{ opacity: 0, transform: "translateY(60%) scale(.4)" }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.6 }, { opacity: 0, transform: `translateY(-120%) rotate(${i % 2 ? 20 : -20}deg) scale(1.3)` }],
          { duration: 1100, delay: (i * 370) % 1000, easing: "ease-out" });
      }
    }
  }

  // Rot blinken (flash_seconds) in langsamen Pulsen, damit es kein Flackern wird.
  _flashRed() {
    if (this._flash) this._flash.cancel();
    const card = this._el.bg;
    const seconds = Number(this._config.flash_seconds ?? 4);
    if (!card.animate || !(seconds > 0)) return;
    const pulses = Math.max(1, Math.round(seconds / 0.75));
    const red = "#c8102e";
    const base = getComputedStyle(card).backgroundColor;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._flash = calm
      ? card.animate([{ backgroundColor: red }, { backgroundColor: red }], { duration: seconds * 1000 })
      : card.animate([{ backgroundColor: base }, { backgroundColor: red, offset: 0.25 },
        { backgroundColor: red, offset: 0.6 }, { backgroundColor: base }], { duration: (seconds * 1000) / pulses, iterations: pulses });
  }

  _setText(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }

  _update() {
    if (!this._el) return;
    const s = this._state;
    if (this._flash && s.phase !== "buzzed") {
      this._flash.cancel();
      this._flash = null;
    }
    const left = this._remaining();
    const seconds = Math.ceil(left / 1000);
    const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
    const ss = String(seconds % 60).padStart(2, "0");
    this._showTime(`${mm}:${ss}`);
    this._maybeGag(left);
    if (this._spin) {
      const speed = left <= 60000 ? 3 : 1; // letzte Minute schneller
      if (this._spin.playbackRate !== speed) this._spin.playbackRate = speed;
      if (s.phase === "running" && this._spin.playState !== "running") this._spin.play();
      if (s.phase !== "running" && this._spin.playState === "running") this._spin.pause();
    }
    this._el.card.className = `${this._config.page ? "page " : ""}${s.phase}${left <= 60000 && s.phase !== "ready" ? " last" : ""}`;
    this._setText(this._el.status, this._statusText());
    this._setText(this._el.reset, this._config.page ? (this._confirming ? "Wirklich neu starten?" : "Neues Spiel") : this._confirming ? "Wirklich?" : s.phase === "countdown" ? "Abbrechen" : "Neu");
    if (this._el.restart) this._el.restart.disabled = ["ready", "countdown"].includes(s.phase);
    this._setText(this._el.label, { ready: "START", countdown: s.startAt ? String(this._countdownLeft()) : "", running: Date.now() < (this._goUntil || 0) ? "LOS!" : "GELACHT!", buzzed: "WEITER", over: "NEUES SPIEL" }[s.phase]);
    this._el.players.forEach(({ box, row, faces, button, name, flipping }, i) => {
      const n = s.lives[i];
      const won = this._hasWon(i);
      box.className = `player${won ? " winner" : n || flipping ? (s.phase === "over" && n ? " beaten" : "") : " out"}`;
      this._setText(box.querySelector(".stamp"), won ? "Sieg!" : "Raus");
      faces.forEach((face, k) => face.classList.toggle("lost", k >= n));
      row.setAttribute("aria-label", n === 1 ? "1 Leben" : `${n} Leben`);
      const locked = s.phase !== "buzzed";
      button.disabled = n === 0 || locked;
      const text = !n ? "Raus" : locked ? "Gesperrt" : "Leben streichen";
      button.title = text;
      button.setAttribute("aria-label", `${name}: ${text}`);
    });
  }
}

if (!customElements.get("lachstopp-card")) customElements.define("lachstopp-card", LachstoppCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "lachstopp-card",
  name: "Lachstopp",
  description: "20-Minuten-Timer mit Buzzer und Leben-Zähler",
});
