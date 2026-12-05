# Changelog

## 1.5.0 (2026-12-05)

### Neu
- Hinweis „Eine neue Version von Formline ist bereit“ mit „Neu laden“. Die App sucht beim Zurückkehren nach Updates, auch auf dem iPhone ohne Neustart.
- Wer ein Sheet mit angefangenen Eingaben wegwischt, daneben tippt oder Escape drückt, wird jetzt gefragt, ob die Änderungen verworfen werden sollen.
- Fehler beim Ernährungseintrag, bei eigenen Lebensmitteln, eigenen Übungen und im Onboarding erscheinen direkt am Feld, das Feld bekommt den Fokus.
- Die Schrift folgt der im Browser eingestellten Standardgröße. Bei normaler Größe sieht alles aus wie bisher.
- Am Ruhetag führt ein Knopf direkt zum nächsten geplanten Training.
- Wischen zum Löschen funktioniert auch mit Maus und Stift.

### Behoben
- Nach Mitternacht blieben Trainingstag und Ernährungsdatum auf dem Vortag, Sätze konnten beim falschen Wochentag landen. Jetzt folgt die App dem neuen Tag, sobald man sie wieder öffnet.
- Sätze über 1000 kg oder 1000 Wiederholungen wurden beim Speichern still verworfen. Jetzt erscheint ein Hinweis.
- Sicherungen mit mehr als 1000 Trainings oder über 5 MB ließen sich nicht wiederherstellen. Grenze ist jetzt nur noch die Dateigröße von 20 MB.
- Das Onboarding konnte ein vorhandenes Profil überschreiben (z. B. nach dem Import einer Sicherung ohne Namen). Gewichtsverlauf, Maße, Ziel und Foto bleiben jetzt erhalten.
- Schlug das Speichern fehl, zeigten einige Bereiche die Änderung trotzdem an, nach dem Neuladen war sie weg. Jetzt wird überall zurückgerollt und das Sheet bleibt offen.
- Nach einem Sprachwechsel erscheinen Übungen und Tage aus der Bibliothek und dem Beispielplan in der neuen Sprache. Selbst vergebene Namen bleiben unverändert.
- Kam bei einem Supplement eine Einnahmezeit dazu, galten alle vergangenen Tage als unvollständig und die Serie brach ab. Jetzt zählt für jeden Tag der Plan, der damals galt.
- Ab 5000 Ernährungseinträgen bzw. 400 Wiegungen fielen die ältesten still weg. Jetzt werden die ältesten Tage zu einer Tagessumme zusammengefasst, der Gewichtsverlauf fasst 4000 Einträge.
- Einträge ohne gültige ID wurden beim Laden mit der ID „undefined“ übernommen.

### Entwicklung
- TypeScript prüft die Datenmodelle (`npm run typecheck`, Teil von `npm run check`).

### Sicherheit
- Die Content Security Policy erlaubt keine Inline-Styles mehr.
- In einem fremden Frame startet die App nicht (Schutz vor Clickjacking).

## 1.4.0 (2026-12-02)

### Neu
- Formline gibt es jetzt auf Englisch, Deutsch und Niederländisch. Die Sprache wählst du im Profil unter „Sprache“, jede Sprache steht dort in ihrem eigenen Namen (English, Deutsch, Nederlands). Ohne eigene Wahl richtet sich die App nach der Browsersprache, sonst Englisch.
- Übungen, Muskeln, Geräte, Lebensmittel und Portionen sind übersetzt. Die Suche findet sie in allen drei Sprachen.
- Daten, Wochentage, Zahlen und Pluralformen folgen der gewählten Sprache, auch im CSV-Export und in den Dateinamen der Sicherung.

### Geändert
- Zahlen werden passend zur Sprache gelesen: Im Englischen ist das Komma das Tausendertrennzeichen („1,250“), im Deutschen und Niederländischen der Punkt („1.250“). Dezimalwerte mit Komma oder Punkt funktionieren weiterhin.
- Bereits eingegebene Plan- und Übungsnamen bleiben unverändert in der Sprache, in der sie angelegt wurden.

## 1.3.2 (2026-12-01)

### Behoben
- Schriften auf iPhone und iPad zu dünn bzw. Ziffern als Kästchen: Statt variabler Schriftdateien werden jetzt feste Schnitte für genau die genutzten Gewichte ausgeliefert (Big Shoulders 700/800, Schibsted Grotesk 400/600/700, JetBrains Mono 500/600/700). Keine künstlich erzeugten Fettungen mehr.

## 1.3.1 (2026-12-01)

### Behoben
- Profil-Button erscheint nur noch auf der Startseite. Das Profil hat auf dem Handy einen Zurück-Button zur Startseite.
- Kein Markieren von Text, kein Tipp-Highlight und kein Langdruck-Menü mehr außerhalb von Eingabefeldern.
- Scrollleisten ausgeblendet, Scrollen funktioniert unverändert.
- Gedrückt-Zustände erscheinen jetzt auch auf dem iPhone.
- Kleinigkeiten: Abstand vor Doppelpunkten in Trainingszeilen, Datumsabstand im Profil, Körpergewicht im Profil wie die anderen Werte, „Bearbeiten“ auf dem Desktop an der Inhaltsspalte ausgerichtet.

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
