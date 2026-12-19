# Spiele-Sammlung

Browser-Spiele für die eigene Spiele-Webseite. Jedes Spiel liegt in einem eigenen Ordner unter `games/` und ist eine einzelne HTML-Datei ohne Abhängigkeiten (außer Google Fonts), damit es überall eingebunden werden kann (direkt oder per `<iframe>`).

## Spiele

| Spiel | Ordner | Genre |
|---|---|---|
| PC Imperium | `games/pc-imperium/` | Tycoon / Idle-Clicker |

## PC Imperium – Spielprinzip

- **Klicken:** Selbst PCs zusammenbauen und verkaufen (Startgeld).
- **Fließbänder:** 8 Stufen – Office-PC, Gaming-PC, Streaming-PC, Workstation, Server-Rack, KI-Rechenzentrum, Supercomputer, Quantencomputer. Jedes Band produziert automatisch.
- **Ausbauen:** Jede Stufe erhöht die Produktion; bei Stufe 10, 25, 50, 100 … gibt es Turbo (doppelt so schnell).
- **Upgrades:** Einmalkäufe, die einzelne Bänder, alle Bänder oder Klicks vervielfachen.
- **Mein PC:** Das eigene Setup vom alten Laptop bis zur Quanten-Battlestation – jede Stufe verdoppelt alle Einnahmen.
- **Goldener PC:** Taucht zufällig auf – Klick gibt PC-Hype (x7 für 30 s) oder einen Großauftrag.
- **Neustart:** Imperium verkaufen, dafür Imperium-Sterne (+10 % pro Stern, dauerhaft).
- **Erfolge:** 18 Erfolge, je +2 % Einnahmen.
- Spielstand wird automatisch im Browser gespeichert (localStorage), Offline-Einnahmen bis 2 Stunden (50 %).
