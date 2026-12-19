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

Zum lokalen Testen einen kleinen Webserver im Hauptordner starten (z. B. `python3 -m http.server`) und `http://localhost:8000` öffnen.

## Spiele

| Spiel | Ordner | Genre |
|---|---|---|
| PC Imperium | `games/pc-imperium/` | 3D-Tycoon (Roblox-Stil) |
| Blobby Tycoon | `games/blobby-tycoon/` | Klicker / Idle-Tycoon |

Ein Spiel darf mehrere Dateien haben (`index.html` + `js/`). PC Imperium nutzt three.js 0.160 als ES-Modul von jsDelivr (Import-Map in `index.html`). Zum lokalen Testen braucht es einen kleinen Webserver (z. B. `python3 -m http.server`), weil Browser Module nicht direkt aus Dateien laden.

## PC Imperium – Spielprinzip

- **Steuerung:** Irgendwohin tippen oder klicken, dann läuft die Figur dorthin und findet selbst den Weg. Ein Tipp auf Kai, einen PC oder die goldene Statue lässt sie hinlaufen und das Menü öffnen. Am PC geht auch WASD, Zoomen per Mausrad, zwei Fingern oder +/−.
- **Laden:** Bei Verkäufer Kai gibt es 5 Teile-Arten (Grafikkarte, Prozessor, RAM, Speicher, Gehäuse) in 8 Seltenheiten von Gewöhnlich bis Quanten.
- **PCs:** Jeder Schreibtisch kommt mit einem fertigen Start-PC. Mit „Einbauen“ kommen neue Teile hinein, und das alte Teil wird automatisch für die Hälfte verkauft. Bessere Teile sieht man im 3D-Modell: Glasfenster, RGB-Lüfter, leuchtende Grafikkarten und bis zu 3 Monitore.
- **Geld** kommt automatisch, und Münzen fliegen aus den PCs. Grüne Kauf-Felder schalten bis zu 8 Schreibtische und 4 Studio-Upgrades frei (RGB-Licht, Klimaanlage, Leuchtschild, Gold-Studio).
- **Aufgaben** mit gelbem Zielpfeil führen durch das Spiel.
- **Neustart** an der goldenen Statue: Jeder Stern bringt dauerhaft +25 %.
- **Grafik:** Bloom-Leuchten, weiche Schatten, Umgebungsreflexionen und ein Himmel mit Sonne. Im Hilfe-Menü lässt sich die Qualität auf Niedrig, Mittel oder Hoch stellen.
- Speichert automatisch im Browser. Für bis zu 2 Stunden Abwesenheit gibt es die Hälfte der Einnahmen.
