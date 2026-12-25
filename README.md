# Zockerzone – Spiele-Webseite

Eigene Spiele-Webseite mit kostenlosen Browser-Spielen. Startseite: `index.html`, Spielseite: `spielen.html?spiel=<id>`.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Startseite: großes Spiel oben, Suche, Kategorien, Favoriten, „Weiterspielen“ |
| `spielen.html` | Spielt ein Spiel im Rahmen, mit Vollbild, Neu laden, Favorit und „Mehr Spiele“ |
| `assets/portal.css`, `assets/portal.js` | Aussehen und gemeinsamer Code |
| `games/spiele.js` | **Liste aller Spiele** |
| `games/<id>/` | Ein Ordner pro Spiel mit `index.html` und `cover.jpg` |

## Neues Spiel hinzufügen

1. Ordner `games/<id>/` anlegen, darin `index.html` (das Spiel) und `cover.jpg` (Vorschaubild, 800 × 450).
2. In `games/spiele.js` einen Eintrag oben in die Liste schreiben (Titel, kurzer Satz, Beschreibung, Steuerung, Kategorien, Farbe).
3. Fertig – das Spiel erscheint automatisch auf der Startseite.

**Vollbild:** Jedes Spiel hat einen eigenen Vollbild-Knopf. Läuft das Spiel auf der Webseite (im Rahmen), schickt der Knopf `parent.postMessage({zz:'vollbild', an:true/false}, '*')`. Die Spielseite macht dann echtes Vollbild oder (auf dem iPhone) füllt den ganzen Bildschirm und antwortet mit `{zz:'vollbild-status', an}`. Vorlage: die Funktion `vollbild()` in `games/blobby-tycoon/index.html`. Auf dem Handy startet die Spielseite das Spiel mit einem großen „Spielen“-Knopf gleich im Vollbild. Spiele mit `quer: true` in `games/spiele.js` werden dabei auf Querformat gesperrt (`screen.orientation.lock`, klappt auf Android); hält man das Handy hochkant, zeigt das Spiel „Dreh dein Handy“. Im Querformat füllt die Spielfläche den ganzen Bildschirm, auch um die Notch herum (`viewport-fit=cover` + `safe-area-inset`). Auf dem iPhone gibt es echtes Vollbild nur, wenn man die Seite zum Home-Bildschirm hinzufügt.

Zum lokalen Testen einen kleinen Webserver im Hauptordner starten (z. B. `python3 -m http.server`) und `http://localhost:8000` öffnen.

## Spiele

| Spiel | Ordner | Genre |
|---|---|---|
| PC Imperium | `games/pc-imperium/` | 3D-Tycoon (Roblox-Stil) |
| Blobby Tycoon | `games/blobby-tycoon/` | Klicker / Idle-Tycoon |

Ein Spiel darf mehrere Dateien haben (`index.html` + `js/`). PC Imperium nutzt three.js 0.160 als ES-Modul von jsDelivr (Import-Map in `index.html`). Zum lokalen Testen braucht es einen kleinen Webserver (z. B. `python3 -m http.server`), weil Browser Module nicht direkt aus Dateien laden.

## PC Imperium – Spielprinzip

- **Steuerung:** Finger (oder Maus) gedrückt halten und ziehen = Joystick zum freien Laufen. Kurz tippen oder klicken = die Figur läuft allein hin und findet den Weg. Ein Tipp auf Kai, einen PC oder die goldene Statue öffnet nach dem Hinlaufen das Menü. Am PC läuft man nur mit W A S D (kein Klicken zum Hinlaufen, kein Ziehen), Leertaste springt, E benutzt, Zoomen per Mausrad oder +/−; auf dem Handy Sprung-Knopf und Zoomen mit zwei Fingern.
- **Übersicht:** Ein Tipp auf die Aufgabe („Los“) lässt die Figur direkt zum nächsten sinnvollen Ziel laufen. Ist das Ziel nicht im Bild, zeigt ein gelber Pfeil am Rand dorthin. Schilder über PCs erscheinen nur in der Nähe – außer beim PC, für den neue Teile im Rucksack warten.
- **Laden:** Bei Verkäufer Kai gibt es 5 Teile-Arten (Grafikkarte, Prozessor, RAM, Speicher, Gehäuse) in 8 Seltenheiten von Gewöhnlich bis Quanten.
- **PCs:** Jeder Schreibtisch kommt mit einem fertigen Start-PC. Mit „Einbauen“ kommen neue Teile hinein, und das alte Teil wird automatisch für die Hälfte verkauft. Bessere Teile sieht man im 3D-Modell: Glasfenster, RGB-Lüfter, leuchtende Grafikkarten und bis zu 3 Monitore.
- **Geld** kommt automatisch, und Münzen fliegen aus den PCs. Grüne Kauf-Felder schalten bis zu 8 Schreibtische und 4 Studio-Upgrades frei (RGB-Licht, Klimaanlage, Leuchtschild, Gold-Studio).
- **Aufgaben** mit gelbem Zielpfeil führen durch das Spiel.
- **Neustart** an der goldenen Statue: Jeder Stern bringt dauerhaft +25 %.
- **Grafik:** Bloom-Leuchten, weiche Schatten, Ambient Occlusion (auf Hoch), Farbkorrektur mit Vignette, Umgebungsreflexionen und ein Himmel mit Sonne. Die Qualität passt sich automatisch an, wenn es ruckelt; im Hilfe-Menü kann man sie selbst auf Niedrig, Mittel oder Hoch stellen.
- **Geldanzeige:** eine Karte oben links mit Münze, Kontostand, Geld pro Sekunde und Rang; die Aufgabe steht direkt darunter in gleicher Breite. Der Kontostand zählt weich hoch, Einnahmen und Ausgaben (Kaufen, Verkaufen, Belohnungen) erscheinen kurz als grünes „+“ oder rotes „−“ im Kärtchen. Meldungen erscheinen nie über dieser Karte.
- **Skins:** Über den T-Shirt-Knopf oben wählt man seinen Look: 8 Skins im Chibi-Stil (Gamer, Kätzchen, Teddy, Neon, Häschen, Ninja, Sonnenschein, Gold-Boss). Drei sind gratis, die anderen kosten Geld oder einen Imperium-Stern. Antippen zeigt den Skin sofort an der eigenen Figur; die kleinen Bilder werden live mit der 3D-Grafik gezeichnet.
- **Welt:** Platz und Wege sind eine einzige Pflasterfläche (in einem Canvas gezeichnet, weichgezeichnet und wieder scharf gemacht), dadurch gehen alle Wege mit runden Übergängen ineinander über; dazu eine Steinkante am Rand, runde Säulen und weiche Abdeckungen an den Häusern, runde Schaufenster am Laden, Büsche mit Blüten, Schmetterlinge, weiche Grasbüschel und ein Rasen ohne sichtbare Kacheln.
- **Ton** (`js/audio.js`): alles live erzeugt, mit Hall – weiche Glocken statt Piepen, Schritte je nach Boden (Gras, Stein, Holz, Fliesen), Türglocke beim Laden, Plätschern am Brunnen, Vogelzwitschern draußen und leise Hintergrundmusik, die immer zur Tonart passt.
- Speichert automatisch im Browser. Für bis zu 2 Stunden Abwesenheit gibt es die Hälfte der Einnahmen.
