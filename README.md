# Spiele-Sammlung

Browser-Spiele für die eigene Spiele-Webseite. Jedes Spiel liegt in einem eigenen Ordner unter `games/` und ist eine einzelne HTML-Datei ohne Abhängigkeiten (außer Google Fonts), damit es überall eingebunden werden kann (direkt oder per `<iframe>`).

## Spiele

| Spiel | Ordner | Genre |
|---|---|---|
| PC Imperium | `games/pc-imperium/` | 3D-Tycoon (Roblox-Stil) |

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
