# Lernverwaltung

## Suchen, filtern und Duplikate

Unter **Lernen → Verwalten** lassen sich Lerneinheiten, Quizfragen und Wiederholungskarten gemeinsam durchsuchen. Fach-, Inhaltstyp- und Duplikatfilter lassen sich kombinieren und zurücksetzen. Der Upload-Bereich bietet entsprechende Suche, Fachfilter und Duplikatfilter für Dateien.

Die Suche normalisiert Unicode, Großschreibung und Leerzeichen. Duplikate werden nur gemeldet und nie automatisch gelöscht:

- Einheiten: normalisierter Titel innerhalb desselben Fachs
- Quizfragen: normalisierter Fragetext innerhalb derselben Einheit
- Wiederholungskarten: normalisierte Kartenfrage innerhalb derselben Einheit
- Dateien: normalisierter Dateiname und identische Bytegröße

## Korrigieren

Einheiten können in Fach, Titel, Kurzbeschreibung, Inhalt, Dauer und Lernschema geändert werden. Beim Fachwechsel werden zugehörige Karten und Quizversuche ebenfalls dem neuen Fach zugeordnet. Quizfragen validieren Frage, richtige Antwort, Erklärung und genau drei eindeutige Falschantworten. Kartenfragen und -antworten sind ebenfalls bearbeitbar.

Dateien können umbenannt und einem anderen Fach zugeordnet werden. Die Dateiendung muss erhalten bleiben; Originalbytes und Volltext werden nicht verändert. Der Original-Download verwendet den aktuellen Dateinamen.

## Löschen und Abhängigkeiten

- **Einheit:** zugehörige Fragen, Karten und Quizversuche werden mit entfernt. Eindeutig verknüpfte generierte Lernplantermine der Einheit und ihrer Karten werden ebenfalls entfernt.
- **Quizfrage:** zugehörige Quizversuche werden entfernt.
- **Wiederholungskarte:** eindeutig verknüpfte generierte Lernplantermine werden entfernt.
- **Datei:** Metadaten, Original und Volltext werden aus dem profilbezogenen Dokumentenspeicher entfernt.
- **Fach:** das Löschen wird blockiert, solange Einheiten, Karten, Dateien oder Termine damit verknüpft sind.

Gemessene Lernzeit und manuelle Kalendertermine bleiben bei Inhaltslöschungen erhalten. Der automatische Fachfortschritt wird nach den Änderungen neu berechnet; manuell übersteuerter Fortschritt bleibt manuell.

## Lernplan-Momentaufnahmen

Neue generierte Lernplantermine erhalten optional `unitId` oder `reviewCardId`; beide Felder sind im JSON-State validiert. Beim Löschen werden diese IDs ausgewertet. Für ältere Planeinträge ohne Quellen-ID gilt eine konservative Legacy-Zuordnung nur bei gleicher `planId`, gleichem Fach und exakt passendem Aufgabentitel. Ähnliche manuelle Termine ohne `planId` werden nie mitgelöscht.

Korrekturen überschreiben bestehende Plantermine nicht automatisch. Die Verwaltung weist deshalb darauf hin, generierte Lernpläne nach Korrekturen bei Bedarf neu zu erstellen. Beim Speichern eines neuen Plans ersetzt dieser die vorherigen Termine derselben `planId` atomar.

## Verifikation

Der Stand umfasst **100 Tests**, darunter Suche und Normalisierung, Korrekturvalidierung, Duplikatgrenzen, abhängige Löschungen, Legacy-Planzuordnung, Quellen-IDs im State-Codec und Planengine. Typecheck, Lint und Produktions-Build sind erfolgreich.

Ein produktiver Chromium-Lauf auf `127.0.0.1:3181` bestand 19 Prüfpunkte: Listen und Duplikate, Filter, Einheiten-/Fragen-/Kartenkorrekturen, Validierungsfehler, Reload-Persistenz, einzelne und kaskadierende Löschungen, Erhalt von Lernzeit und manuellen Terminen, gezielte Planterminlöschung, Datei-Upload und IndexedDB, Dateifilter, Umbenennung und Fachwechsel, Ablehnung geänderter Dateiendungen, inhaltsgleicher Original-Download, Datei- und Fachlöschschutz, Tagesziel, Kalender sowie 640-Pixel-Darstellung ohne dokumentweiten Overflow. Es gab keine Seiten- oder Konsolenfehler. Echte Safari-/Geräteprüfungen bleiben separat in Roadmap 2 offen.
