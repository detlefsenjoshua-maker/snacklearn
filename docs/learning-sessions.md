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

## Verifikation und Grenzen

- Tests für deterministisches Mischen ohne Mutation, eindeutige Optionen, gemischte Hop-Folgen, verfügbare Itemlimits und XP-Grenzfälle.
- Zeittests für verstrichene Sekunden, Countdown kurz vor Ablauf, exakten Ablauf und überschrittene Zeit.
- State- und Kursvertragstests für Denkfehler-Metadaten.
- Gesamtstand: **31 erfolgreiche Tests**, dazu erfolgreiche Lint- und Produktions-Builds.
- Interaktive Browser-Abläufe, tatsächliches Countdown-Verhalten bei inaktiven Tabs, Screenreader und hörbares Feedback sind vor der Beta auf echten Geräten zu prüfen. Die reine Zeitlogik ist getestet, ein vollständiger Browser-E2E-Test steht noch aus.
