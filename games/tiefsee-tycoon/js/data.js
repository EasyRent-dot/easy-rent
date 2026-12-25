// Tiefsee Tycoon – alle Zahlen und Texte des Spiels.

// Stationen von oben nach unten: Name, Schatz, Farbe, Arbeiter-Art (siehe art.js)
const S_ = [
  ['Muschelbank', 'Muscheln', '#ffb3a1', 0],
  ['Korallengarten', 'Korallen', '#ff6f7d', 1],
  ['Perlengrotte', 'Perlmutt', '#f3e6ff', 2],
  ['Bernsteinriff', 'Bernstein', '#ffb02e', 3],
  ['Leuchtalgen', 'Leuchtalgen', '#7dff9a', 4],
  ['Silberwrack', 'Silbermünzen', '#d5e3ee', 0],
  ['Türkisader', 'Türkise', '#35e0d0', 1],
  ['Goldgaleone', 'Goldbarren', '#ffd23f', 2],
  ['Amethysthöhle', 'Amethyste', '#c07bff', 3],
  ['Heiße Quellen', 'Feueropale', '#ff7a3d', 4],
  ['Saphirspalte', 'Saphire', '#4d8dff', 0],
  ['Rubinschlund', 'Rubine', '#ff3d5e', 1],
  ['Sternenstaub', 'Sternenstaub', '#fff3a8', 2],
  ['Drachenhort', 'Dracheneier', '#5dffb8', 3],
  ['Herz der See', 'Meeresherzen', '#ff8ae2', 4]
];
export const STATIONS = S_.map(([n, res, col, kind], i) => ({
  n, res, col, kind,
  open: i ? 90 * Math.pow(15, i - 1) * (1 + i * .12) : 0,   // Baukosten
  cost: i ? 14 * Math.pow(14.4, i - 1) * (1 + i * .1) : 4,   // erste Ausbaustufe
  load: 3 * Math.pow(8.6, i),                                 // Ladung pro Arbeitsgang auf Stufe 1
  hire: i ? 150 * Math.pow(15, i - 1) * (1 + i * .12) : 25    // Kapitän
}));
export const GROW = 1.13;                                      // Kostenanstieg pro Stufe
export const X2 = [25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 600, 700, 800, 900, 1000];
export const WORKERS = [10, 40, 80];                           // hier kommt je ein Arbeiter dazu
export const CARRIERS = [10, 30, 60, 100];
export const T_WORK = 4, T_CARRY = 4.5, T_FLOOR = .5, T_LOAD = .4, T_DOCK = .9;

export const LIFT = { cap: 14, up: 1.17, cost: 12, grow: 1.215, hire: 70 };
export const SHIP = { cap: 7, up: 1.17, cost: 9, grow: 1.215, hire: 45 };

// Buchten: Reihenfolge der Reisen, danach geht es endlos im Kreis weiter
export const BAYS = [
  { n: 'Korallenbucht', sky: ['#59c8f2', '#d6f6ff'], sun: '#fff3b8', top: '#1fb6c9', mid: '#0c6d94', deep: '#062a4d', rock: '#0a4a66', plant: '#ff7f8f', plant2: '#ffb25e' },
  { n: 'Kelpwald', sky: ['#7fd0b8', '#f1f7cf'], sun: '#fffbd0', top: '#36b58c', mid: '#0f6b62', deep: '#05302f', rock: '#0b4c47', plant: '#8fd14f', plant2: '#d9c23c' },
  { n: 'Eismeer', sky: ['#8fb8ee', '#f6e9f7'], sun: '#ffffff', top: '#7fd3ec', mid: '#2f7fb8', deep: '#0d2f63', rock: '#1f5c8e', plant: '#d8f6ff', plant2: '#a9c8ff' },
  { n: 'Vulkangraben', sky: ['#6b3350', '#ffb27a'], sun: '#ffe08a', top: '#a34a5c', mid: '#5b2347', deep: '#1d0c28', rock: '#421a37', plant: '#ff8a4c', plant2: '#ffcf5a' },
  { n: 'Versunkene Stadt', sky: ['#3b3a86', '#f0a6c9'], sun: '#ffe9f3', top: '#5a63c9', mid: '#30348c', deep: '#110f3d', rock: '#262a72', plant: '#7ef0dc', plant2: '#f5d48a' },
  { n: 'Mondlagune', sky: ['#1d2b64', '#8fa8e8'], sun: '#f4f1ff', top: '#3f6fc0', mid: '#1f3f86', deep: '#081538', rock: '#1b346e', plant: '#9ee8ff', plant2: '#d6b3ff' },
  { n: 'Zuckerriff', sky: ['#ff9fce', '#fff0d9'], sun: '#fffdf0', top: '#f58fc0', mid: '#a04f9e', deep: '#3c1a56', rock: '#7c3b86', plant: '#ff6fae', plant2: '#8fe6d2' },
  { n: 'Sternentiefe', sky: ['#120b3a', '#5a3fa8'], sun: '#ffd9ff', top: '#3a2a86', mid: '#1c1552', deep: '#05031c', rock: '#241a5e', plant: '#ffe27a', plant2: '#7affd8' }
];
export const bayStations = n => Math.min(15, 8 + 2 * n);
const GOALS = [1.5e13, 2e17, 2.5e20, 1.5e23, 5e24, 4e25, 1.5e26, 5e26];
export const bayGoal = n => GOALS[n] || GOALS[7] * Math.pow(2, n - 7);

// Fische: Name, Form, Farben, Seltenheit. Reihenfolge nicht ändern (Spielstand nutzt den Index).
export const FISH = [
  ['Putzerling', 'oval', '#4fc3ff', '#ffe14d', 0], ['Streifling', 'disc', '#ffcf3f', '#26456e', 0], ['Kugli', 'puff', '#ffb27a', '#fff0d8', 1], ['Mantelchen', 'ray', '#6f8dff', '#dfe7ff', 1], ['Glimmerqualle', 'jelly', '#ff8fd2', '#ffe0f4', 2], ['Goldener König', 'king', '#ffc928', '#fff4c2', 3],
  ['Tangling', 'oval', '#7ccf4a', '#f6ff9e', 0], ['Grünaal', 'eel', '#3fae6a', '#c9ffb0', 0], ['Blattfetz', 'disc', '#c9a83a', '#5d7d22', 1], ['Otterhai', 'shark', '#8c9a78', '#f0f4dc', 1], ['Tintelino', 'squid', '#e07bff', '#fbe0ff', 2], ['Smaragdrochen', 'ray', '#16c98d', '#c6ffe9', 3],
  ['Frostling', 'oval', '#cfeeff', '#6aa7ff', 0], ['Eisnadel', 'eel', '#8fd4ff', '#ffffff', 0], ['Schneekugler', 'puff', '#f4fbff', '#a9cdf5', 1], ['Narwalli', 'narwhal', '#8fa7d8', '#eef4ff', 1], ['Polarqualle', 'jelly', '#9be8ff', '#ffffff', 2], ['Kristallwal', 'whale', '#7ae0ff', '#f1fdff', 3],
  ['Glutling', 'oval', '#ff6a3d', '#ffd95a', 0], ['Lavaaal', 'eel', '#ff4d3d', '#ffb84d', 0], ['Aschenkugler', 'puff', '#7d6a78', '#ff9d6b', 1], ['Laternenmaul', 'angler', '#5c3a63', '#ffe66b', 1], ['Magmakrake', 'squid', '#ff5a5a', '#ffd3a8', 2], ['Phönixrochen', 'ray', '#ff8a1f', '#fff0a0', 3],
  ['Münzling', 'disc', '#f0c14a', '#8a5a1a', 0], ['Statuenfisch', 'oval', '#b9c4cf', '#eef3f7', 0], ['Geisteraal', 'eel', '#c9b8ff', '#ffffff', 1], ['Tempelwächter', 'shark', '#4bbfae', '#fbe5a0', 1], ['Orakelqualle', 'jelly', '#a98bff', '#7ef0dc', 2], ['Urzeitwal', 'whale', '#ff9ac6', '#fff0f7', 3],
  ['Mondschuppe', 'disc', '#cdd9ff', '#6b7fd1', 0], ['Silberaal', 'eel', '#aebfe8', '#ffffff', 0], ['Schlafkugler', 'puff', '#8f9be0', '#e8ecff', 1], ['Lampionmaul', 'angler', '#3b4a9c', '#fff6b0', 1], ['Traumqualle', 'jelly', '#c9a8ff', '#f4ecff', 2], ['Mondwal', 'whale', '#e9ecff', '#a8b8f5', 3],
  ['Bonbonfisch', 'oval', '#ff7fb8', '#fff2a8', 0], ['Lakritzaal', 'eel', '#4a3350', '#ff9fce', 0], ['Marshmallo', 'puff', '#fff4f8', '#ffc2dc', 1], ['Karamellrochen', 'ray', '#d98b45', '#ffe2b0', 1], ['Gelatino', 'squid', '#6fe0c4', '#e2fff6', 2], ['Zuckerkönig', 'king', '#ff9fd6', '#ffffff', 3],
  ['Sternschnupper', 'oval', '#ffe27a', '#fff8dc', 0], ['Kometenaal', 'eel', '#7affd8', '#ffffff', 0], ['Nebelhai', 'shark', '#6a5bd0', '#c9bfff', 1], ['Schwarzlochmaul', 'angler', '#1d1440', '#ff8ae2', 1], ['Galaxiequalle', 'jelly', '#8a6bff', '#ffb8f2', 2], ['Sternenwal', 'whale', '#ffd35c', '#fff6d8', 3]
].map(([n, form, c1, c2, r], i) => ({ n, form, c1, c2, r, bay: Math.floor(i / 6) }));
export const RAR = [
  { n: 'Gewöhnlich', col: '#47707d', w: 100, bonus: .03, taps: 1, pearls: 2 },
  { n: 'Selten', col: '#1c66c4', w: 40, bonus: .06, taps: 2, pearls: 4 },
  { n: 'Episch', col: '#a03be0', w: 14, bonus: .12, taps: 3, pearls: 8 },
  { n: 'Legendär', col: '#b35f00', w: 4, bonus: .3, taps: 5, pearls: 20 }
];
export const FISH_LV = [1, 3, 8, 20, 50];                      // so viele Fänge für Stufe 1–5

// Kapitäne
export const SKILLS = {
  tempo: { n: 'Volldampf', d: k => `${fmtX(k)} Tempo` },
  last: { n: 'Großer Fang', d: k => `${fmtX(k)} Ladung` },
  rabatt: { n: 'Rabatt', d: k => `Ausbau ${Math.round((1 - 1 / k) * 100)} % billiger` }
};
export const CAP_POW = [2, 2.5, 3.2, 4.5], CAP_W = [58, 28, 11, 3];
export const CAP_NAMES = ['Käpt’n Knirps', 'Bootsmann Bert', 'Admiral Anni', 'Steuerfrau Suse', 'Maat Manni', 'Kapitänin Kira', 'Lotse Lutz', 'Smutje Sami', 'Kommodore Klops', 'Navigatorin Nele', 'Matrose Momo', 'Leutnant Lotta'];
export const SKILL_T = 60, SKILL_CD = 300, REROLL = 5;
const fmtX = k => '×' + String(k).replace('.', ',');

// Forschung (Perlen, bleibt für immer)
export const RESEARCH = [
  { id: 'schere', n: 'Starke Scheren', d: 'Arbeiter tragen mehr', per: .25, max: 12, c: 4, u: '+25 % Ladung' },
  { id: 'flosse', n: 'Flinke Flossen', d: 'Arbeiter sind schneller', per: .1, max: 6, c: 8, u: '+10 % Tempo' },
  { id: 'bauch', n: 'Größerer Laderaum', d: 'Das U-Boot fasst mehr', per: .3, max: 12, c: 4, u: '+30 % Laderaum' },
  { id: 'prop', n: 'Turbo-Propeller', d: 'Das U-Boot taucht schneller', per: .15, max: 6, c: 8, u: '+15 % Tempo' },
  { id: 'kran', n: 'Kräftige Flügel', d: 'Pelikane tragen mehr', per: .3, max: 12, c: 4, u: '+30 % Ladung' },
  { id: 'handel', n: 'Handelsgeschick', d: 'Alles verkauft sich teurer', per: .2, max: 25, c: 6, u: '+20 % Einnahmen' },
  { id: 'spar', n: 'Sparfuchs', d: 'Alle Ausbauten kosten weniger', per: .04, max: 8, c: 10, u: '−4 % Kosten' },
  { id: 'schule', n: 'Kapitänsschule', d: 'Fähigkeiten wirken länger und laden schneller', per: .15, max: 5, c: 10, u: '+15 % Dauer, −10 % Ladezeit' },
  { id: 'auto', n: 'Eigeninitiative', d: 'Kapitäne nutzen Tempo und Fang von selbst', per: 1, max: 1, c: 70, u: 'Automatik' },
  { id: 'nacht', n: 'Nachtschicht', d: 'Länger verdienen, wenn du weg bist', per: 2, max: 6, c: 8, u: '+2 Stunden' },
  { id: 'koeder', n: 'Fischflüsterer', d: 'Fische kommen öfter vorbei', per: .25, max: 4, c: 8, u: '+25 % Fische' },
  { id: 'blase', n: 'Blasenmaschine', d: 'Schatzblasen steigen öfter auf', per: .25, max: 4, c: 8, u: '+25 % Blasen' },
  { id: 'start', n: 'Volle Reisekasse', d: 'Mehr Münzen beim Start in einer neuen Bucht', per: 1, max: 5, c: 12, u: 'mehr Startgeld' },
  { id: 'perle', n: 'Perlenblick', d: 'Bei jedem Tauchgang gibt es mehr Perlen', per: .15, max: 6, c: 14, u: '+15 % Perlen' },
  { id: 'stern', n: 'Sternenkunde', d: 'Seesterne bringen noch mehr Einnahmen', per: .02, max: 10, c: 20, u: '+2 % je Seestern' }
];
// Fundstücke aus den Tauchgängen. r: welcher Wert steigt (wie bei der Forschung), per: pro Stufe
export const RELICS = [
  { n: 'Alter Anker', r: 'bauch', per: .15, u: 'Laderaum' }, { n: 'Goldener Kompass', r: 'prop', per: .08, u: 'U-Boot-Tempo' },
  { n: 'Tonkrug', r: 'schere', per: .15, u: 'Ladung der Arbeiter' }, { n: 'Fernrohr', r: 'koeder', per: .1, u: 'Fische' },
  { n: 'Dreizack', r: 'handel', per: .12, u: 'Einnahmen' }, { n: 'Taucherglocke', r: 'perle', per: .1, u: 'Perlen beim Tauchen' },
  { n: 'Piratenkrone', r: 'handel', per: .2, u: 'Einnahmen' }, { n: 'Sanduhr', r: 'schule', per: .06, u: 'Dauer der Fähigkeiten' }
];
export const RELIC_LV = [1, 3, 6, 10, 16];
// Erfolge: fünf Stufen, jede bringt Perlen und dauerhaft +2 % Einnahmen
export const ACH = [
  { id: 'total', n: 'Schatzmeister', d: n => `Verdiene insgesamt ${n} Münzen`, t: [1e7, 1e13, 1e19, 1e24, 1e27] },
  { id: 'ups', n: 'Baumeister', d: n => `Kaufe ${n} Ausbaustufen`, t: [100, 1000, 5000, 15000, 40000] },
  { id: 'top', n: 'Hoch hinaus', d: n => `Bringe eine Station auf Stufe ${n}`, t: [50, 100, 150, 200, 250] },
  { id: 'fish', n: 'Fischfreund', d: n => `Fange ${n} Fische`, t: [10, 60, 250, 700, 1500] },
  { id: 'kinds', n: 'Sammler', d: n => `Entdecke ${n} Fischarten`, t: [4, 10, 20, 34, 48] },
  { id: 'bub', n: 'Blasenjäger', d: n => `Zerplatze ${n} Schatzblasen`, t: [5, 30, 120, 350, 800] },
  { id: 'dive', n: 'Tiefseetaucher', d: n => `Mache ${n} Tauchgänge`, t: [1, 10, 35, 90, 200] },
  { id: 'best', n: 'Perlenrekord', d: n => `Sammle ${n} Perlen in einem Tauchgang`, t: [15, 30, 45, 60, 75] },
  { id: 'relic', n: 'Schatzsucher', d: n => `Finde ${n} Fundstücke`, t: [1, 6, 20, 50, 100] },
  { id: 'skill', n: 'Kommandant', d: n => `Nutze ${n} Fähigkeiten`, t: [10, 100, 500, 1500, 4000] },
  { id: 'sail', n: 'Weltenbummler', d: n => `Reise in ${n} neue Buchten`, t: [1, 3, 5, 8, 12] }
];
export const ACH_P = [3, 6, 10, 16, 25], ACH_BONUS = .02;
export const resCost = (r, l) => Math.round(r.c * Math.pow(l + 1, 1.45));

// Ziele der Reihe nach. Danach erzeugt das Spiel endlos neue.
export const QUESTS = [
  { t: 'work', n: 1, d: 'Tippe auf die Muschelbank, damit die Krabbe arbeitet', p: 1 },
  { t: 'trip', n: 1, d: 'Tippe auf das U-Boot, damit es die Muscheln abholt', p: 1 },
  { t: 'sold', n: 1, d: 'Tippe auf den Pelikan, damit er verkauft', p: 1 },
  { t: 'lvl', i: 0, n: 5, p: 2 },
  { t: 'cap', i: 0, p: 2 },
  { t: 'cap', i: 'ship', p: 2 }, { t: 'cap', i: 'lift', p: 2 },
  { t: 'open', i: 1, p: 3 }, { t: 'lvl', i: 0, n: 10, p: 2 }, { t: 'lift', n: 8, p: 2 }, { t: 'ship', n: 8, p: 2 },
  { t: 'fish', n: 1, p: 3 }, { t: 'cap', i: 1, p: 2 }, { t: 'res', n: 1, p: 3 }, { t: 'open', i: 2, p: 3 }, { t: 'skill', n: 1, p: 2 },
  { t: 'lvl', i: 1, n: 25, p: 3 }, { t: 'cap', i: 2, p: 2 }, { t: 'bub', n: 3, p: 3 }, { t: 'open', i: 3, p: 4 }, { t: 'dive', n: 1, p: 3 },
  { t: 'kinds', n: 3, p: 5 }, { t: 'lvl', i: 2, n: 25, p: 3 }, { t: 'open', i: 4, p: 5 }, { t: 'lift', n: 40, p: 3 }, { t: 'ship', n: 40, p: 3 },
  { t: 'open', i: 5, p: 5 }, { t: 'fish', n: 15, p: 5 }, { t: 'lvl', i: 4, n: 25, p: 4 }, { t: 'open', i: 6, p: 6 }, { t: 'open', i: 7, p: 6 }, { t: 'sail', n: 1, p: 15 },
  { t: 'open', i: 4, p: 5 }, { t: 'kinds', n: 8, p: 8 }, { t: 'open', i: 8, p: 6 }, { t: 'open', i: 9, p: 8 }, { t: 'sail', n: 2, p: 20 },
  { t: 'open', i: 11, p: 10 }, { t: 'kinds', n: 14, p: 12 }, { t: 'sail', n: 3, p: 25 }, { t: 'open', i: 13, p: 12 }, { t: 'sail', n: 4, p: 30 }, { t: 'open', i: 14, p: 15 }, { t: 'kinds', n: 24, p: 25 }, { t: 'sail', n: 5, p: 40 },
  { t: 'relic', n: 12, p: 20 }, { t: 'kinds', n: 32, p: 30 }, { t: 'sail', n: 6, p: 45 }, { t: 'lvl', i: 0, n: 220, p: 25 }, { t: 'kinds', n: 38, p: 35 }, { t: 'sail', n: 7, p: 50 },
  { t: 'relic', n: 40, p: 40 }, { t: 'kinds', n: 44, p: 40 }, { t: 'sail', n: 8, p: 60 }, { t: 'kinds', n: 48, p: 60 }
];
export const DAILY = [
  { k: 'fish', n: 6, d: 'Fange 6 Fische' }, { k: 'bub', n: 4, d: 'Zerplatze 4 Schatzblasen' }, { k: 'ups', n: 60, d: 'Kaufe 60 Ausbaustufen' },
  { k: 'skill', n: 6, d: 'Nutze 6 Kapitäns-Fähigkeiten' }, { k: 'dive', n: 2, d: 'Mache 2 Tauchgänge' }, { k: 'res', n: 1, d: 'Erforsche 1 Verbesserung' }
];
export const GIFT = [4, 5, 6, 8, 10, 12, 20];
