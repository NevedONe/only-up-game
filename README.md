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

## Kampfspiel: BLUT & STAHL 3D

Das Offline-3D-Fighting-Game liegt in `kampfspiel/index.html` und ist über GitHub Pages unter `/kampfspiel/` spielbar. Three.js und das riggte Charaktermodell werden über jsDelivr geladen; für das Spiel wird daher eine Internetverbindung benötigt. Enthalten sind eine Third-Person-Kamera, riggte Mensch- und Goblin-Varianten, drei Arenen, Waffenwechsel per `1`–`4` (Schwert, Axt, Speer, Fäuste), Combo-Kämpfe, Ultimate-Cutscenes sowie Heiltränke und Energiekristalle auf dem Boden (`E` zum Aufnehmen).

Steuerung: WASD Bewegung, Leertaste Sprung, Shift Blocken, J/K leichte/schwere Angriffe, L Spezial, U Ultimate und Esc Pause.

### Modell-Attribution

Das Charaktermodell ist **Cesium Man**, © 2017 Cesium, lizenziert unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Quelle: [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan). Das Modell wird mit eigenen Materialien dargestellt; das ursprüngliche Textur-Logo wird nicht verwendet.

## Lokal spielen

Öffne `index.html` in einem Desktop-Browser. Falls der Browser ES-Module beim direkten Öffnen der Datei blockiert, veröffentliche das Projekt auf GitHub Pages oder starte einen lokalen Webserver.

## Auf GitHub Pages veröffentlichen

1. Lade alle Projektdateien in das Hauptverzeichnis eines GitHub-Repositories hoch.
2. Öffne im Repository **Settings → Pages**.
3. Wähle bei **Build and deployment** die Option **Deploy from a branch**.
4. Wähle den Branch `main` und den Ordner `/(root)`, dann **Save**.
5. Öffne nach dem Deployment die angezeigte Pages-Adresse.

Die Spielwelt enthält 150 prozedural erzeugte Plattformen über fünf Bereiche, optionale kletterbare Dschungelbäume, Wasserfälle, bewegliche und einstürzende Plattformen, Lava, Feuerbälle, Münzen, Checkpoints und Shops. Landschaft und Charakter bestehen aus Three.js-Grundformen; es werden keine externen 3D-Modelle oder kostenpflichtigen Assets geladen. Die Spieldauer hängt vom Spieltempo ab und ist nicht auf exakt 60 Minuten festgelegt.
