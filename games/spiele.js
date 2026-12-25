// Liste aller Spiele auf der Webseite.
// Neues Spiel: Ordner unter games/ anlegen (mit index.html und cover.jpg, 800×450)
// und hier einen Eintrag ergänzen. Das neueste Spiel nach oben.
// speicher: der localStorage-Schlüssel des Spiels, damit der Spielstand ins Konto kommt.
// Im Spiel gehört assets/zz.js in den <head> (siehe dort), das bringt Einstellungen und Anmeldung mit.
window.SPIELE = [
  {
    id: 'bonbon-tycoon',
    titel: 'Bonbon Tycoon',
    kurz: 'Verbinde verrückte Maschinen und bau die beste Bonbonfabrik!',
    text: 'Farbtopf, Schokobrunnen, Glücksrad: Stell deine Maschinen ans Fließband und finde die beste Reihenfolge, denn sie entscheidet, wie viel ein Bonbon wert ist. Verbinde zwei gleiche Stufen zu einer besseren Maschine, entdecke 40 Bonbons fürs Album, erfülle Aufträge und fang Geschenk-Ballons. Danach ziehst du mit deiner Fabrik durch sechs Städte mit eigenen Regeln. Deine Fabrik verdient auch weiter, wenn du nicht da bist.',
    steuerung: 'Maschinen mit dem Finger oder der Maus ziehen: ans Band, an einen anderen Platz oder auf eine Maschine mit derselben Zahl. Kurz antippen zeigt, was sie macht. Tippe auf die Zuckermaschine für extra Bonbons. Am PC geht das auch mit der Leertaste, und K kauft eine Kiste.',
    kategorien: ['Tycoon', 'Idle'],
    farbe: '#c2214a',
    ordner: 'games/bonbon-tycoon/',
    speicher: 'bonbon_tycoon_v1',
    bild: 'games/bonbon-tycoon/cover.jpg',
    datum: '2026-12-25',
    neu: true
  },
  {
    id: 'tiefsee-tycoon',
    titel: 'Tiefsee Tycoon',
    kurz: 'Bau mit Krabben und Kraken ein Schatz-Imperium unter Wasser!',
    text: 'Krabben, Kraken und Schildkröten sammeln Schätze, dein gelbes U-Boot holt sie nach oben und die Pelikane verkaufen sie. Baue immer tiefere Stationen, stell Kapitäne mit eigenen Fähigkeiten ein, fange 48 Fischarten für dein Aquarium, tauche nach Fundstücken und sammle Erfolge. Danach segelst du in die nächste von acht Buchten. Deine Crew verdient auch weiter, wenn du nicht da bist.',
    steuerung: 'Tippen oder klicken. Ziehen oder Mausrad zum Hoch- und Runterfahren. Ausbau-Knopf gedrückt halten kauft viele Stufen. Tippe auf ein Bullauge, um die Fähigkeit des Kapitäns zu starten.',
    kategorien: ['Tycoon', 'Idle'],
    farbe: '#0f86a3',
    ordner: 'games/tiefsee-tycoon/',
    speicher: 'tiefsee_tycoon_v1',
    bild: 'games/tiefsee-tycoon/cover.jpg',
    datum: '2026-12-24',
    neu: true
  },
  {
    id: 'pc-imperium',
    titel: 'PC Imperium',
    kurz: 'Bau dein eigenes PC-Imperium in 3D!',
    text: 'Lauf mit deiner Figur durch die Stadt, kauf bei Kai im Laden immer bessere PC-Teile und bau sie in deine Gaming-PCs ein. Jeder PC verdient Geld – damit kaufst du neue Schreibtische, RGB-Licht und am Ende ein goldenes Studio. Stell Mitarbeiter ein, erfüll Kundenaufträge, fang Pakete vom Himmel, sammle Erfolge und lass am Ende deine eigene PC-Rakete starten! Jeden Tag warten ein Geschenk und drei neue Aufgaben auf dich.',
    steuerung: 'Handy: Finger auf den Bildschirm legen und ziehen zum Laufen, kurz tippen zum Hinlaufen, Pfeil-Knopf zum Springen. PC: nur W A S D zum Laufen, Leertaste zum Springen, E zum Benutzen. Nicht sicher, was jetzt? Folge dem gelben Pfeil.',
    kategorien: ['Tycoon', '3D'],
    farbe: '#3d7bff',
    quer: true, // auf dem Handy nur quer spielen
    ordner: 'games/pc-imperium/',
    speicher: 'pcimperium3d_v2',
    bild: 'games/pc-imperium/cover.jpg',
    datum: '2026-12-19',
    neu: true
  },
  {
    id: 'blobby-tycoon',
    titel: 'Blobby Tycoon',
    kurz: 'Tippe auf Blobby und bau ein Glibber-Imperium!',
    text: 'Tippe auf Blobby für Münzen, starte Stationen vom Limo-Stand bis zur Multiversum-Holding und stell Manager ein. Schnapp dir seltene Blobbis vom Fließband, öffne Eier und sammle alle Arten im Blobbidex.',
    steuerung: 'Tippen oder klicken. Alles geht mit einem Finger.',
    kategorien: ['Klicker', 'Tycoon'],
    farbe: '#ff4f9a',
    ordner: 'games/blobby-tycoon/',
    speicher: 'blobby-tycoon-v1',
    bild: 'games/blobby-tycoon/cover.jpg',
    datum: '2026-12-19',
    neu: true
  }
];
