# Klausurbezogener Lernplan

## Schritt 8b – Planengine

`buildExamPlan` erzeugt aus einem Klausurtermin mit Fach, offenen Einheiten, Wiederholungskarten, vorhandenen Terminen und dem Tagesziel einen überprüfbaren Plan:

- Nur offene Einheiten des ausgewählten Fachs und Karten, deren nächste Wiederholung spätestens am Klausurtag fällig ist.
- Abwechselnde Einheiten und Wiederholungen, damit Wiederholungen nicht erst am letzten Tag gebündelt werden.
- Planung in UTC-Tagesgrenzen, ausschließlich Montag bis Freitag und ausschließlich vor dem Klausurtermin.
- Bestehende Lerntermine reduzieren mit ihrer optionalen `durationMinutes` die freie Tageskapazität. Termine des eigenen bisherigen Plans werden bei einer Neugenerierung nicht doppelt gezählt.
- Einheiten werden nicht aufgeteilt. Passt die nächste Aufgabe nicht in den Rest des Tages, wandert sie auf den nächsten verfügbaren Tag.
- Nicht einplanbare Aufgaben bleiben als `unscheduledTasks` und `unscheduledMinutes` sowie sichtbare Warnung erhalten.
- Validierung für Fach, Datum, Tagesziel, maximal 200 Aufgaben und einen Horizont von höchstens 366 Tagen.

## Vorschau und atomare Übernahme

`ExamPlanGenerator` verändert den Store bei der Vorschau nicht. Erst **Plan speichern** ruft `replaceExamPlan` auf. Dabei werden alte Termine derselben `planId` entfernt und neue mit eindeutigen IDs eingefügt; fremde Termine bleiben unverändert. **Plan löschen** entfernt nach Rückfrage nur die generierten Termine dieser Klausur.

Kalendereinträge erhalten optional `durationMinutes`, `planId`, `unitId` und `reviewCardId`; diese Felder sind im JSON-State validiert. Neue Planeinträge verknüpfen über die Quellen-IDs ihre Einheit oder Karte. Beim Löschen werden nur eindeutig zugehörige generierte Termine entfernt; für ältere Einträge gilt eine enge Legacy-Zuordnung über Plan, Fach und Titel. Manuelle Lerntermine können im Formular eine Dauer erhalten und bleiben von dieser Bereinigung unberührt. Die Datumsauswahl verwendet lokale Kalenderdaten statt eines möglichen UTC-Tageswechsels durch `toISOString`.

Planeinträge sind Momentaufnahmen: Nach Korrekturen an Einheiten oder Karten werden sie nicht automatisch umgeschrieben, sondern bei Bedarf über **Plan vorschlagen** und **Plan speichern** neu erzeugt. Details stehen in [`docs/learning-management.md`](learning-management.md).

## Verifikation und Grenzen

- Gesamtstand: **43 erfolgreiche Tests**, darunter Kapazität, Restwarnungen, Wochenenden, vergangene Termine, reservierte Zeit, eigene Altpläne sowie Plan-Metadaten im State-Codec.
- Store-Integration: Ersetzen ohne Duplikate, Erhalt fremder Termine und Löschen nur des eigenen Plans einschließlich Persistenz.
- Lint und Produktions-Build sind erfolgreich.
- Der Algorithmus ist eine transparente Planungsgrundlage, keine Garantie für individuelle Lernwirksamkeit. Feiertage, persönliche Termine ohne Dauer und tatsächliche Pausen werden nicht automatisch erkannt und sollten in der Beta geprüft werden.
