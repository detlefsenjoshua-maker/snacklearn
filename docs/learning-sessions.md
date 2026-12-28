# Quiz und Snack Hop

## Schritt 7b – Quizqualität

`Quiz` führt eine vollständige Lernsitzung statt nur einer losen Fragensammlung:

- Fachfilter und reproduzierbar mischbare Fragen und Antwortoptionen.
- Deterministisches Shuffling ohne `Math.random()` während des Renderns und ohne Mutation der Store-Daten.
- Eindeutige Antwortoptionen; die richtige Antwort bleibt immer enthalten.
- Fortschrittsanzeige mit zugänglicher Progressbar, Sofortfeedback und Erklärung.
- Optionaler `misconception`-Hinweis für typische Denkfehler. Das Feld ist im Kursvertrag und JSON-State validiert; ältere Fragen ohne Hinweis bleiben gültig.
- Abschlussauswertung mit Prozentwert und einer Wiederholungsliste aller falsch beantworteten Fragen einschließlich eigener und richtiger Antwort.

## Schritt 7b – Snack Hop

`SnackHop` kombiniert Quizfragen und fällige Wiederholungskarten in einem kurzen Lernlauf:

- 5 oder 10 Minuten als echte Countdown-Grenze, mit höchstens 5 beziehungsweise 10 Aufgaben.
- Deterministisch mischbare, abwechselnde Quiz- und Wiederholungsitems, solange beide Arten verfügbar sind.
- Quiz-Sofortfeedback und Denkfehler-Hinweise.
- Karten umdrehen und mit `again`, `hard`, `good` oder `easy` bewerten; die Bewertung aktualisiert über den vorhandenen Store die SM-2-Planung.
- Fortschrittsanzeige, Countdown, automatisches Ende bei Zeitablauf und vorzeitiges Verlassen.
- Abschluss mit verstrichener Zeit, starken Antworten und XP: 10 XP pro abgeschlossener Aufgabe plus 5 XP pro starker Antwort.

XP und Quizantworten aus Snack Hop werden in Schritt 7b **nicht dauerhaft als Lernstatistik gespeichert**. Die SM-2-Bewertung einer Wiederholungskarte wird dagegen wie im normalen Wiederholungsmodus persistiert. Dauerhafte Lernzeit, Quizversuche und adaptive Auswertung sind Aufgabe von Schritt 8.

## Manueller Einzelplatz

`AddUnitForm` kann jetzt neben Inhalt und Wiederholungskarte optional genau eine Quizfrage anlegen. `buildManualCourseDraft` in `src/lib/manual-course.ts` verlangt bei begonnener Frage eine Frage, richtige Antwort, Erklärung und genau drei falsche Antworten pro Zeile. Doppelte Optionen oder die richtige Antwort unter den Falschantworten werden mit einer sichtbaren Fehlermeldung abgelehnt. Es findet keine KI-Generierung statt.

`useNow` aktualisiert seine External-Store-Subscription sekündlich und räumt das Intervall beim Unmount auf. Frisch fällige Wiederholungskarten erscheinen dadurch ohne Reload.

Ein temporärer echter Chromium-Lauf mit synthetischen Daten bestätigte manuelle Fragevalidierung, Snack Hop mit beiden Itemarten, Kartenbewertung, Quizabschluss und Tastatur-Tabs ohne Seiten- oder Konsolenfehler. Eigene Nutzerunterlagen und hörbare Audioausgabe sind davon getrennt.

## Verifikation und Grenzen

- Tests für deterministisches Mischen ohne Mutation, eindeutige Optionen, gemischte Hop-Folgen, verfügbare Itemlimits und XP-Grenzfälle.
- Zeittests für verstrichene Sekunden, Countdown kurz vor Ablauf, exakten Ablauf und überschrittene Zeit.
- State- und Kursvertragstests für Denkfehler-Metadaten.
- Historischer Gesamtstand bei Schritt 7b: **31 erfolgreiche Tests**, dazu erfolgreiche Lint- und Produktions-Builds. Der aktuelle Gesamtstand steht in `docs/quality-assurance.md`.
- Der synthetische Chromium-E2E-Lauf deckt inzwischen zentrale Interaktionen ab. Tatsächliches Countdown-Verhalten bei inaktiven Tabs, Screenreader, hörbares Feedback und eigene Unterlagen sind weiterhin auf echten Geräten beziehungsweise mit eigenen Dateien zu prüfen.
