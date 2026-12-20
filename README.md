# Der große Aufstieg

Ein browserbasiertes 3D-Only-Up-Spiel mit Three.js. Es benötigt keine Installation und kein Backend; Three.js wird beim Spielen von jsDelivr geladen. Für das Laden des Spiels ist daher eine Internetverbindung erforderlich.

## Projektdateien

- `index.html` – Spieloberfläche und Menüs
- `style.css` – Gestaltung für HUD, Menüs und Shop
- `js/main.js` – Spielschleife, Kamera und Zusammenspiel der Module
- `js/player.js` – Bewegung, Sprünge und Fähigkeiten
- `js/world.js` – Plattformen, fünf Themenbereiche, Shops und Gefahren
- `js/coins.js` – Münzen und Magnet-Effekt
- `js/checkpoints.js` – Checkpoints und Respawn
- `js/shop.js` – Fähigkeiten, Preise und Kaufregeln
- `js/ui.js` – HUD, Menüs, Einstellungen und Shop-Oberfläche
- `js/saveSystem.js` – lokaler Spielstand in `localStorage`

## Lokal spielen

Öffne `index.html` in einem Desktop-Browser. Falls der Browser ES-Module beim direkten Öffnen der Datei blockiert, veröffentliche das Projekt auf GitHub Pages oder starte einen lokalen Webserver.

## Auf GitHub Pages veröffentlichen

1. Lade alle Projektdateien in das Hauptverzeichnis eines GitHub-Repositories hoch.
2. Öffne im Repository **Settings → Pages**.
3. Wähle bei **Build and deployment** die Option **Deploy from a branch**.
4. Wähle den Branch `main` und den Ordner `/(root)`, dann **Save**.
5. Öffne nach dem Deployment die angezeigte Pages-Adresse.

Das Spiel ist eine spielbare Grundlage mit 75 Plattformen über fünf Bereiche. Die tatsächliche Spieldauer hängt vom Spieltempo ab; eine Laufzeit von exakt 60 Minuten ist noch nicht abgestimmt.
