# Spiele-Sammlung

Browser-Spiele für die eigene Spiele-Webseite. Jedes Spiel liegt in einem eigenen Ordner unter `games/` und ist eine einzelne HTML-Datei ohne Abhängigkeiten (außer Google Fonts), damit es überall eingebunden werden kann (direkt oder per `<iframe>`).

## Spiele

| Spiel | Ordner | Genre |
|---|---|---|
| PC Imperium | `games/pc-imperium/` | 3D-Tycoon (Roblox-Stil) |

Ein Spiel darf mehrere Dateien haben (`index.html` + `js/`). Externe Bibliothek: three.js (r128) von cdnjs.

## PC Imperium – Spielprinzip

- **3D-Welt mit Blockfigur:** Laufen (WASD/Pfeile), Springen (Leertaste), Rennen (Shift), Kamera mit der Maus drehen, Mausrad zoomt. Auf dem Handy: Joystick links, Kamera rechts, Knöpfe für Springen und Benutzen.
- **PC-Teile-Laden:** Bei Verkäufer Kai gibt es 8 Teile-Arten (Gehäuse, Mainboard, Prozessor, RAM, Grafikkarte, Speicher, Netzteil, Kühlung) in 8 Seltenheitsstufen von Gewöhnlich bis Quanten. Dazu ein Starter-Set, und übrige Teile kann man zurückverkaufen.
- **PC bauen:** An Schreibtischen baut man Teile ein und tauscht sie gegen bessere aus. Dabei zählen echte Regeln: Das Mainboard begrenzt die Teile-Stufe, das Netzteil braucht genug Watt, und ist die Kühlung zu schwach, halbiert sich die Leistung. Der PC steht in 3D auf dem Tisch, mit Glasfenster und RGB-Licht, sobald die Teile gut genug sind.
- **Geld:** Laufende PCs verdienen Geld, das man am grünen Geldsammler abholt. Alternativ verkauft man PCs oder liefert sie an Kunden von der Auftragstafel, was deutlich mehr bringt.
- **Tycoon-Kauffelder:** Auf grüne Felder stellen, um bis zu 8 Schreibtische und 6 Studio-Upgrades zu kaufen (RGB, Klimaanlage, Auto-Sammler, Glasfaser, Solardach, Leuchtreklame).
- **Aufgaben** führen durch das Spiel, ein gelber Pfeil zeigt das Ziel. 13 Aufgaben, 7 Ränge.
- **Neustart:** An der goldenen Säule gibt es Imperium-Sterne, jeder bringt dauerhaft +25 %.
- Speichert automatisch im Browser (localStorage). Für bis zu 2 Stunden Abwesenheit gibt es die Hälfte der Einnahmen.
