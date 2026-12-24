# LUXTIME watch and offline arcade

## Phone watch studio

The Android app opens directly into the edge-to-edge LUXTIME watch studio. The live phone clock shows local time and date. The full-screen carousel has 29 designs: five built-in faces, four independent Rolex-inspired style concepts (diver, GMT, classic date, and racing chronograph), and the 20 original concept renders extracted from the supplied PDF. The concept gallery is bundled into the APK, so it does not need a network connection.

The drawn watch has a layered perspective view that responds to drag input. Users can toggle lume, show a second time-zone hand, and run or reset the chronograph. The Android app can schedule a local reminder notification. The PDF renderings are display art and stay as images in the gallery. Rolex is a style reference only; this project is not affiliated with Rolex and does not use its logo.

## Offline arcade

The target arcade uses local HTML5 canvas and touch controls. It has waves, a score, a pause control, and three shields. It does not download content or send game data to a server. The Android Java bridge calls a small C++ function for hit scoring; the game keeps a JavaScript fallback for browsers.

## Dashboard integration

The Alpha Powerful Bot dashboard shows a live analog clock and selected watch name, with direct links to the bundled watch studio and arcade. The Python dashboard server serves the watch assets from `/luxtime/`; the PWA service worker caches those files and all 20 concept images after installation.

The project stack for this feature is Java for the Android host and phone reminders, C++ for native arcade scoring, Python for the local dashboard, and HTML/CSS/JavaScript for the watch interface and game. The phone app has no broker order sender or EA control command. The EA source restrictions allow only local study and fully offline Strategy Tester work.
