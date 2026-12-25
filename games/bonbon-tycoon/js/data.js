// Bonbon Tycoon – alle Inhalte und Zahlen des Spiels.
// Bits: welche Spuren eine Maschine am Bonbon hinterlässt (für Sammelalbum und Aufträge)
export const MASCH = {
  farbe:    { n: 'Farbtopf', bit: 1, ab: 1, farbe: '#ff4d6d', text: 'Macht jedes Bonbon um einen festen Betrag wertvoller.', tipp: 'Gehört nach vorne, damit alle anderen Maschinen den Betrag vervielfachen.' },
  schoko:   { n: 'Schokobrunnen', bit: 2, ab: 1, farbe: '#8a4b2a', text: 'Vervielfacht den Wert.', tipp: 'Wirkt überall gleich gut, am besten aber nach dem Farbtopf.' },
  streusel: { n: 'Streuselturm', bit: 4, ab: 3, farbe: '#ffb400', text: 'Vervielfacht den Wert. Je mehr Maschinen vor ihm laufen, desto stärker.', tipp: 'Gehört weit nach hinten.' },
  helfer:   { n: 'Lehrling', bit: 0, ab: 4, farbe: '#2f8fe8', text: 'Macht die Maschinen links und rechts von ihm stärker.', tipp: 'Stell ihn zwischen deine zwei besten Maschinen.' },
  zwilling: { n: 'Zwillingspresse', bit: 16, ab: 5, farbe: '#7a5cff', text: 'Macht aus einem Bonbon mehrere.', tipp: 'Damit schaffst du auch Aufträge schneller.' },
  brause:   { n: 'Brausebad', bit: 8, ab: 6, farbe: '#18b5c9', text: 'Vervielfacht den Wert. Je mehr Maschinen nach ihm kommen, desto stärker.', tipp: 'Gehört nach vorne, aber noch hinter den Farbtopf.' },
  glueck:   { n: 'Glücksrad', bit: 32, ab: 7, farbe: '#19a974', text: 'Jedes achte Bonbon wird zum Goldbonbon und ist ein Vielfaches wert.', tipp: 'Schwankt stark, lohnt sich auf Dauer aber sehr.' },
  wickel:   { n: 'Wickelmaschine', bit: 64, ab: 8, farbe: '#ff7a1a', text: 'Vervielfacht den Wert für jede verschiedene Zutat auf dem Bonbon.', tipp: 'Arbeitet nur als letzte Maschine. Danach darf keine mehr kommen.' }
};
export const TYPEN = Object.keys(MASCH);
export const START_PLAETZE = 4, MAX_PLAETZE = 16;

// Wirkung einer Maschine der Stufe l
export const W = {
  farbe: l => 2 * Math.pow(1.7, l - 1),
  schoko: l => .3 + .2 * l,
  streusel: l => .03 * l + .04,          // je Maschine davor
  brause: l => .03 * l + .04,            // je Maschine danach
  helfer: l => .2 + .03 * l,
  zwilling: l => .3 + .15 * l,
  glueck: l => 4 + 1.2 * l,
  wickel: l => .08 + .045 * l               // je Zutat
};
export const GLUECK = 1 / 8;

export const AUSBAU = {
  zucker: { n: 'Besserer Zucker', max: 200, c: l => 25 * Math.pow(1.8, l), t: 'Alle Bonbons sind 20 % mehr wert.' },
  tempo:  { n: 'Schnelleres Band', max: 15, c: l => 150 * Math.pow(3.7, l), t: 'Mehr Bonbons pro Sekunde.' },
  platz:  { n: 'Längeres Band', max: MAX_PLAETZE - START_PLAETZE, c: l => 200 * Math.pow(7, l), t: 'Ein Platz mehr für Maschinen.' },
  kiste:  { n: 'Bessere Kisten', max: 30, c: l => 1500 * Math.pow(32, l), t: 'Neue Maschinen kommen eine Stufe höher an, schwächere steigen mit auf.' },
  lager:  { n: 'Größeres Lager', max: 6, c: l => 600 * Math.pow(9, l), t: 'Ein Lagerplatz mehr.' },
  arm:    { n: 'Roboterarm', max: 5, c: l => 2500 * Math.pow(30, l), t: 'Verbindet gleiche Stufen im Lager von allein.' }
};
export const LAGER0 = 6;
export const KISTE = { c0: 12, k: 1.12 };

export const STAEDTE = [
  { n: 'Kirschdorf', regel: 'Hier fängt alles an.', wand: '#bfe8d8', wand2: '#a9dcc9', himmel: '#ffe9c9', huegel: '#7cc7a0', akzent: '#e5263f', farbe: '#ff3d63', form: 'rund' },
  { n: 'Minzgipfel', regel: 'Das Brausebad wirkt hier doppelt so stark.', wand: '#c6e4f7', wand2: '#afd6ef', himmel: '#f1fbff', huegel: '#8fc0e0', akzent: '#0f7bb8', farbe: '#2fcfa3', form: 'kissen' },
  { n: 'Karamellküste', regel: 'Schokobrunnen wirken hier um die Hälfte stärker.', wand: '#ffe1b0', wand2: '#fbd294', himmel: '#bfeaf5', huegel: '#e2a24f', akzent: '#c4591a', farbe: '#ff9d2e', form: 'herz' },
  { n: 'Lakritzwald', regel: 'Gleiche Maschinen nebeneinander stören sich hier nicht.', wand: '#d9d0ee', wand2: '#c9bde5', himmel: '#ffd9e6', huegel: '#7d6bb3', akzent: '#5a3aa8', farbe: '#9b5cff', form: 'stern' },
  { n: 'Zuckerwatte-Wolken', regel: 'Das Band läuft hier um ein Drittel schneller.', wand: '#ffd3e4', wand2: '#fcc0d7', himmel: '#d8f1ff', huegel: '#ff9cc2', akzent: '#d42a75', farbe: '#ff6fb5', form: 'blume' },
  { n: 'Sternenstadt', regel: 'Das Glücksrad trifft hier doppelt so oft.', wand: '#b9c3ea', wand2: '#a7b2e0', himmel: '#31377f', huegel: '#5560b8', akzent: '#2b3aa5', farbe: '#3f8cff', form: 'stern' }
];
export const umzugAb = r => 2e9 * (r ? 1e4 : 1) * Math.pow(8e3, r);       // so viel muss in dieser Stadt verdient sein
export const sterneFuer = (v, r) => v < umzugAb(r) ? 0 : Math.floor(6 * (1 + r * .5) * Math.pow(v / umzugAb(r), .07));

export const TALENTE = {
  ruf:    { n: 'Guter Ruf', max: 50, c: l => 1 + Math.floor(l * .9), t: 'Alle Bonbons sind 50 % vom Grundwert mehr wert.' },
  start:  { n: 'Umzugskarton', max: 6, c: l => 2 + l * 2, t: 'Du startest in jeder Stadt mit einem Bandplatz mehr.' },
  kiste:  { n: 'Gute Lieferanten', max: 8, c: l => 3 + l * 3, t: 'Neue Maschinen kommen eine Stufe höher an, schwächere steigen mit auf.' },
  kauf:   { n: 'Einkäuferin Ella', max: 3, c: l => 3 + l * 4, t: 'Ella kauft von allein Kisten, solange genug Geld übrig bleibt.' },
  rabatt: { n: 'Mengenrabatt', max: 8, c: l => 2 + l * 2, t: 'Kisten kosten 12 % weniger.' },
  nacht:  { n: 'Nachtschicht', max: 5, c: l => 2 + l * 2, t: 'Wenn du weg bist, arbeitet die Fabrik 2 Stunden länger und 10 % fleißiger.' },
  ballon: { n: 'Freundlicher Wind', max: 4, c: l => 2 + l * 2, t: 'Geschenk-Ballons kommen öfter vorbei.' },
  gunst:  { n: 'Stammkunden', max: 5, c: l => 2 + l * 3, t: 'Jeder Auftrag bringt eine Kirsche mehr.' }
};

// Sammelalbum: Bits → Name
export const ALBUM = [
  [1, 'Fruchtdrops'], [2, 'Schokokugel'], [4, 'Streuselklecks'], [16, 'Zwillingszucker'], [8, 'Brausetaler'], [32, 'Glückspille'], [64, 'Wickelzucker'],
  [3, 'Schokofrucht'], [5, 'Konfettidrops'], [6, 'Schokostreusel'], [17, 'Fruchtpärchen'], [18, 'Doppelschoko'], [20, 'Streuselzwillinge'],
  [9, 'Prickelfrucht'], [10, 'Schokoknister'], [12, 'Bläschenregen'], [24, 'Blubberduo'], [33, 'Rubinglück'], [34, 'Goldpraline'], [36, 'Sternenstreu'], [40, 'Brauseglück'], [48, 'Glückspärchen'],
  [65, 'Fruchtbonbon'], [66, 'Praline im Kleid'], [68, 'Partybonbon'], [72, 'Zischpäckchen'], [80, 'Zwillingspäckchen'], [96, 'Glücksbote'],
  [7, 'Törtchentraum'], [11, 'Vulkanbeere'], [19, 'Beerenbande'], [67, 'Kinotüte'], [71, 'Jahrmarkt-Schatz'], [15, 'Knallfrosch'], [37, 'Regenbogenglück'],
  [79, 'Feuerwerk'], [55, 'Goldene Bande'], [95, 'Zuckerbäckers Stolz'], [63, 'Nacktes Wunder'], [127, 'Das Allerbeste']
].map(([m, n], i) => ({ m, n, i }));

export const LOOKS = [
  { id: 'braun', n: 'Schoko', c: 0, a: '#5a3327', b: '#7b4a37' }, { id: 'rot', n: 'Zuckerstange', c: 12, a: '#d92b45', b: '#fff2ee' },
  { id: 'blau', n: 'Blaubeere', c: 18, a: '#3447a8', b: '#5870da' }, { id: 'regen', n: 'Regenbogen', c: 40, a: 'regen', b: '#fff' }, { id: 'gold', n: 'Blattgold', c: 75, a: '#c98a00', b: '#ffd75a' }
];

const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
export const ZIELE = [
  ['Kauf eine Kiste', S => [S.stat.kisten, 1], 1],
  ['Zieh eine Maschine aus dem Lager ans Band', S => [S.band.filter(Boolean).length, 2], 1],
  ['Verbinde zwei Maschinen mit gleicher Zahl', S => [S.stat.verb, 1], 2],
  ['Tippe 10-mal auf die Zuckermaschine', S => [S.stat.tipp, 10], 2],
  ['Kauf besseren Zucker', S => [S.up.zucker, 2], 2],
  ['Bau eine Maschine der Stufe 3', S => [S.best, 3], 3],
  ['Mach das Band länger', S => [S.up.platz, 1], 3],
  ['Erfülle einen Auftrag', S => [S.stat.auftrag, 1], 3],
  ['Entdecke 4 Bonbons fürs Album', S => [Object.keys(S.album).length, 4], 3],
  ['Bau eine Maschine der Stufe 5', S => [S.best, 5], 4],
  ['Hab 7 Maschinen am Band', S => [S.band.filter(Boolean).length, 7], 4],
  ['Kauf den Roboterarm', S => [S.up.arm, 1], 4],
  ['Entdecke 10 Bonbons', S => [Object.keys(S.album).length, 10], 5],
  ['Bau eine Maschine der Stufe 7', S => [S.best, 7], 5],
  ['Erfülle 6 Aufträge', S => [S.stat.auftrag, 6], 5],
  ['Schalte alle 8 Maschinen frei', S => [S.best, 8], 6],
  ['Zieh in die nächste Stadt um', S => [S.runde, 1], 10],
  ['Lern ein Talent', S => [sum(S.tal), 1], 5],
  ['Entdecke 20 Bonbons', S => [Object.keys(S.album).length, 20], 8],
  ['Hab 12 Maschinen am Band', S => [S.band.filter(Boolean).length, 12], 8],
  ['Bau eine Maschine der Stufe 12', S => [S.best, 12], 10],
  ['Erreiche die dritte Stadt', S => [S.runde, 2], 12],
  ['Entdecke 32 Bonbons', S => [Object.keys(S.album).length, 32], 15],
  ['Erreiche die Sternenstadt', S => [S.runde, 5], 25],
  ['Entdecke alle 40 Bonbons', S => [Object.keys(S.album).length, 40], 40]
];
export const ERFOLGE = [
  ['Süßer Anfang', 'Verkaufe 100 Bonbons', S => S.stat.bonbons, 100], ['Naschkatze', 'Verkaufe 5.000 Bonbons', S => S.stat.bonbons, 5000], ['Zuckerschock', 'Verkaufe 50.000 Bonbons', S => S.stat.bonbons, 50000],
  ['Bastler', 'Verbinde 25 Maschinen', S => S.stat.verb, 25], ['Mechanikerin', 'Verbinde 300 Maschinen', S => S.stat.verb, 300], ['Erfindergeist', 'Verbinde 2.000 Maschinen', S => S.stat.verb, 2000],
  ['Kistenweise', 'Kaufe 100 Kisten', S => S.stat.kisten, 100], ['Lagerhalle', 'Kaufe 1.500 Kisten', S => S.stat.kisten, 1500],
  ['Goldfinger', 'Verkaufe 50 Goldbonbons', S => S.stat.gold, 50], ['Midas', 'Verkaufe 2.000 Goldbonbons', S => S.stat.gold, 2000],
  ['Lieferant', 'Erfülle 10 Aufträge', S => S.stat.auftrag, 10], ['Hoflieferant', 'Erfülle 60 Aufträge', S => S.stat.auftrag, 60],
  ['Ballonfänger', 'Fange 10 Ballons', S => S.stat.ballon, 10], ['Luftpost', 'Fange 75 Ballons', S => S.stat.ballon, 75],
  ['Flinke Finger', 'Tippe 500-mal auf die Zuckermaschine', S => S.stat.tipp, 500],
  ['Millionär', 'Verdiene insgesamt 1 Mio', S => S.total, 1e6], ['Milliardärin', 'Verdiene insgesamt 1 Mrd', S => S.total, 1e9], ['Bonbon-Baron', 'Verdiene insgesamt 1 Brd', S => S.total, 1e15],
  ['Umzugsprofi', 'Zieh 3-mal um', S => S.runde, 3], ['Weltreise', 'Zieh 8-mal um', S => S.runde, 8]
];
