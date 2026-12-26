# Lerntracking und adaptive Steuerung

## Schritt 8a – aktive Lernzeit

Neue Sessions enthalten optional `durationSeconds` und `source` (`manual`, `unit`, `quiz` oder `snack-hop`). Alte Sessions ohne diese Felder bleiben gültig und werden für Auswertungen aus `durationMinutes` umgerechnet.

- `useActivePeriod` misst sichtbare aktive Zeit. Bei `visibilitychange` auf `hidden` wird die aktuelle Periode pausiert; beim Zurückkehren beginnt eine neue Periode ohne Doppelzählung.
- `UnitStudyTimer` startet und stoppt die Lesezeit einer Einheit nur auf ausdrücklichen Klick. Gespeichert wird erst beim Stoppen.
- Das Quiz misst jede Frage von ihrer Anzeige bis zur Antwort. `recordQuizAttempt` speichert Versuch und – bei messbarer Zeit – eine Sekundensession atomar.
- Snack Hop behält den sichtbaren Countdown als Zeitgrenze, speichert beim Ende aber nur die aktive Zeit und genau eine Session mit der Quelle `snack-hop`.
- `completeUnit` erzeugt keine Session mehr. Das bloße Abhaken würde sonst die volle Einheitendauer vortäuschen.
- `DailyGoal` addiert alte und neue Sessions über `sessionDurationSeconds` und zeigt Minuten mit höchstens einer Nachkommastelle.

Nicht beantwortete Fragen und ein nicht gestoppter Unit-Timer werden nicht nachträglich als Lernzeit geschätzt.

## Quizversuche und adaptive Wiederholungen

`QuizAttempt` speichert Frage, Einheit, Fach, Antwortzeitpunkt, gewählte Antwort, Richtigkeit und aktive Antwortsekunden. Das Feld `quizAttempts` ist im AppState optional, damit alte JSON-Exporte importierbar bleiben; der Store ergänzt beim Import eine leere Liste.

Bei jeder Quizantwort aktualisiert `recordQuizAttempt` außerdem alle Karten der zugehörigen Einheit:

- richtige Antwort: SM-2-Bewertung `good`,
- falsche Antwort: SM-2-Bewertung `again`.

Dadurch beeinflussen tatsächliche Quizfehler die nächsten Wiederholintervalle, statt nur die Selbstbewertung im Kartenmodus.

## Automatischer Fachfortschritt

`learning-progress.ts` berechnet automatische Fächer auf der Skala 1–10 in 0,5er-Schritten:

- 50 % Anteil abgeschlossener Einheiten,
- 30 % richtige Quizantworten,
- 20 % Kartenstärke aus Wiederholungen und easeFactor.

Fehlende Quiz- oder Kartendaten werden neutral mit 0,5 bewertet. Fächer ohne Einheiten bleiben bei 1. `progressMode: "manual"` erhält eine manuelle Einstellung; Plus/Minus schaltet auf manuell um. Über die Fächerkarte kann der automatische Modus wieder aktiviert werden.

## Verifikation und Grenzen

- Gesamtstand: **37 erfolgreiche Tests** für Fortschrittsformel, manuelle Übersteuerung, Session-Umrechnung, aktive Perioden, Countdown und rückwärtskompatible State-Validierung.
- Store-Integration: `completeUnit` erzeugt keine Session; Quizversuch, Sekundensession und SM-2-Update werden gemeinsam persistiert; manuelle Fortschritte bleiben erhalten; Legacy-Import ergänzt `quizAttempts: []`.
- Lint und Produktions-Build sind erfolgreich.
- Die Visibility-API und tatsächliche Timer in Vordergrund-/Hintergrund-Tabs sind vor der Beta zusätzlich auf echten Browsern und Mobilgeräten zu prüfen. Die reine Periodenlogik ist deterministisch getestet.

Schritt 8b ergänzt den klausurbezogenen Termineplan.
