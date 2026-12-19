// Liste aller Spiele auf der Webseite.
// Neues Spiel: Ordner unter games/ anlegen (mit index.html und cover.jpg, 800×450)
// und hier einen Eintrag ergänzen. Das neueste Spiel nach oben.
window.SPIELE = [
  {
    id: 'pc-imperium',
    titel: 'PC Imperium',
    kurz: 'Bau dein eigenes PC-Imperium in 3D!',
    text: 'Lauf mit deiner Figur durch die Stadt, kauf bei Kai im Laden immer bessere PC-Teile und bau sie in deine Gaming-PCs ein. Jeder PC verdient Geld – damit kaufst du neue Schreibtische, RGB-Licht und am Ende ein goldenes Studio. Mit 8 süßen Skins für deine Figur.',
    steuerung: 'Handy: Finger auf den Bildschirm legen und ziehen zum Laufen, kurz tippen zum Hinlaufen, Pfeil-Knopf zum Springen. PC: nur W A S D zum Laufen, Leertaste zum Springen, E zum Benutzen. Nicht sicher, was jetzt? Folge dem gelben Pfeil.',
    kategorien: ['Tycoon', '3D'],
    farbe: '#3d7bff',
    quer: true, // auf dem Handy nur quer spielen
    ordner: 'games/pc-imperium/',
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
    bild: 'games/blobby-tycoon/cover.jpg',
    datum: '2026-12-19',
    neu: true
  }
];
