# Changelog

## 1.3.0 (2026-12-01)

### Geändert
- Monochromes Farbschema nach Apples Gestaltungsprinzipien: neutrale Grauskala mit zehn Stufen, Akzent Schwarz bzw. Weiß, gedämpftes Rot nur für Fehler und Löschen. Orange und alle anderen bunten Farben entfernt, Layout, Schriften und Formen unverändert.
- Eigene Varianten für erhöhten Kontrast und reduzierte Transparenz.
- Tab-Leiste und Nav-Leiste aus Glas, Inhalte bleiben massiv.
- Animationen mit Federkurven (smooth, snappy, bouncy), einheitliches Drück-Feedback, Überblendungen bei reduzierter Bewegung.
- Größere Trefferflächen für Chips, Textbuttons und Abhak-Knöpfe.
- Supplement-Tageskarte als helle Karte.

### Neu
- Supplement-Kategorien mit eigenen Icons statt Farben.
- Wochentrend im Supplement-Verlauf: Anteil der letzten sieben Tage und Vergleich zur Vorwoche.
- Supplements auf dem Handy per Wischen löschen, mit Rückgängig.

## 1.2.0 (2026-12-01)

### Neu
- Bereich „Supplements & Vitamine“: Einträge mit Kategorie, Marke, Dosis und Einheit, mehreren Einnahmezeitpunkten und Wochentagen, Notiz.
- Tägliche Checkliste zum Abhaken, Serien pro Supplement und gesamt, Kalender der letzten zwölf Wochen.
- Vorrat mit Packungsgröße und Restbestand, Hinweis wenn er höchstens noch eine Woche reicht.
- Vorlagen für häufige Supplements (ohne Dosisvorschlag).
- Optionaler Abgleich mit den tolerierbaren Höchstmengen der EFSA (Version 11, August 2025), nur als Hinweis.
- Wassertracker mit selbst gewähltem Tagesziel.
- Startseite zeigt Supplements und Wasser von heute.
- Darstellung wählbar: System, Hell oder Dunkel.

### Geändert
- Neues Design „Kreide & Signal“ mit eigenen Schriften, Farbsystem, Körnung, Seitenleiste auf dem Desktop und neuer Startseite.
- Orchestrierte Einstiegsanimationen, Animationen nur noch über transform und opacity.
- Sicherungen enthalten Supplements und Wasser (Format 2). Sicherungen im Format 1 bleiben lesbar.
- Gespeicherte Daten tragen eine Schema-Version und werden beim Laden migriert.

### Behoben
- „Alle Daten löschen“ entfernt auch beiseitegelegte Kopien beschädigter Daten.
- Schlägt das Speichern fehl, zeigt die App keine Daten mehr an, die nach einem Neustart fehlen würden.
- Dialoge bekommen beim Öffnen den Fokus und geben ihn beim Schließen zurück.
- Fokus ist überall sichtbar, Texte in Tab-Leiste und Diagrammen erfüllen WCAG-AA-Kontrast.
- Fehlermeldungen beim Wiegen, bei Tageszielen und im Profil stehen direkt am Feld statt in einem Toast.
- Daten aus einer neueren App-Version werden nicht mehr überschrieben.

## 1.1.0

- Essensplan und eigene Lebensmittel.

## 1.0.1

- Antippen nach erneutem Öffnen auf iOS repariert.
