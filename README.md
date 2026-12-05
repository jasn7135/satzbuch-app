# Formline

Trainings-, Ernährungs- und Supplement-Tagebuch als Progressive Web App. Plan pro Wochentag, Sätze mit Werten vom letzten Mal, Mahlzeiten mit Makros, Supplements und Wasser zum Abhaken, Statistik mit Prognosen. Läuft komplett im Browser, offline, ohne Konto und ohne Server.

## Funktionen

- **Training:** Wochenplan, über 200 Übungen mit Muskelkarte, eigene Übungen, Sätze mit Vorbelegung, Bestleistungen, Kraftprognose.
- **Ernährung:** Einträge mit Kalorien und Makros, eigene Lebensmittel, Essensplan pro Wochentag, Richtwerte aus Profil und Verlauf.
- **Supplements & Vitamine:** Einträge mit Kategorie, Dosis und Einheit, Uhrzeiten und Wochentagen. Tägliche Checkliste, Serien pro Supplement, Kalender der letzten zwölf Wochen, Vorrat mit Warnung, Vorlagen, optionaler Abgleich mit den EFSA-Höchstmengen (nur als Hinweis).
- **Wasser:** Tagesmenge mit Schnelltasten und frei wählbarem Tagesziel.
- **Statistik und Körper:** Gewichtsverlauf, Körperfett-Schätzung, Prognosen.
- **Daten:** Sicherung als JSON, Satz-Export als CSV, Wiederherstellen, alles löschen.
- **Darstellung:** monochrom in Schwarz, Weiß und Grau, hell, dunkel oder wie das System. Berücksichtigt erhöhten Kontrast, reduzierte Transparenz und reduzierte Bewegung.

Formline gibt keine medizinischen Empfehlungen und keine Dosierungsratschläge.

## Starten

Die App braucht keinen Build-Schritt. Jeder statische Webserver reicht, zum Beispiel:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Dann `http://127.0.0.1:8080/` öffnen. Der Service Worker cacht alle Dateien, danach läuft die App auch offline. Auf dem iPhone über „Zum Home-Bildschirm“ installieren.

## Entwickeln

Für Tests und Linter wird Node.js (ab Version 22) gebraucht. Die App selbst hat keine Laufzeit-Abhängigkeiten.

```sh
npm install        # ESLint und TypeScript, fest gepinnte Versionen
npm run lint       # ESLint
npm run typecheck  # TypeScript prüft die Dateien mit // @ts-check
npm test           # Node-Testrunner, tests/*.test.js
npm run check      # alles drei
```

Neue Dateien unter `src/`, `styles/` oder `assets/` müssen in `APP_FILES` in `sw.js` eingetragen werden. Ein Test prüft das. Bei jeder Version `src/config/version.js`, `package.json` und `CACHE_NAME` in `sw.js` gemeinsam erhöhen und `CHANGELOG.md` ergänzen.

## Daten und Datenschutz

Alle Daten liegen in `localStorage` des Browsers auf dem Gerät. Es gibt keine Netzwerkanfragen außer zum eigenen Origin. Schriften sind selbst gehostet. Details zu Speicherung, Migration und offenen Punkten stehen in den lokalen Projektdokumenten unter `project-docs/`.

## Lizenzen

Schriften: Big Shoulders, Schibsted Grotesk und JetBrains Mono unter der SIL Open Font License 1.1 (`assets/fonts/OFL-*.txt`).
