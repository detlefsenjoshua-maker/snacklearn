# Private Kurspakete importieren und exportieren

## Zweck und Datenschutz

**Fächer → Kurspaket importieren** ergänzt ein JSON-Kurspaket im aktiven Lernprofil. **Fächer → Kurspaket exportieren** erstellt aus einem ausgewählten Fach eine neue private JSON-Datei. Beide Funktionen ersetzen kein Vollbackup und sind von der Vollbackup-Wiederherstellung unter **Einstellungen** getrennt.

Das Format enthält ausschließlich Fachmetadaten, Lerneinheiten, optionale Quizfragen, optionale Wiederholungskarten und Dateinamen für die Fachzuordnung. Originaldateien, Base64-Daten und Dokument-Volltexte sind nicht vorgesehen; unbekannte Felder werden strikt abgelehnt. Kurspakete sind nicht verschlüsselt und sollten wie andere private Lerndaten behandelt werden.

Für das öffentliche Repository wurden keine ISA-Originaldateien, ISA-Textauszüge oder abgeleiteten ISA-Lerninhalte committet. Die folgende Dokumentation verwendet ausschließlich ein synthetisches Beispiel.

## Format

- `format`: fest `snacklearn-course`
- `version`: fest `1`
- `subject`: `key`, `name`, `shortName` und `color`
- `fileNames`: optional, höchstens 100 eindeutige Dateinamen vorheriger Uploads
- `units`: 1 bis 50 Lerneinheiten mit eindeutigem `key`, `title`, `description`, `content` und `duration` (`5` oder `10`)
- Pro Einheit optional `diagram`, `question` und `reviewCard`
- Maximal 2 MB JSON und insgesamt 500.000 Inhaltszeichen

Schlüssel dürfen Buchstaben, Ziffern, Punkt, Bindestrich und Unterstrich enthalten. Eine Quizfrage benötigt `question`, `correctAnswer`, genau drei eindeutige `wrongAnswers` und `explanation`; `misconception` ist optional. Eine Karte benötigt `front` und `back`.

```json
{
  "format": "snacklearn-course",
  "version": 1,
  "subject": {
    "key": "beispielkurs",
    "name": "Synthetischer Beispielkurs",
    "shortName": "DEMO",
    "color": "cyan"
  },
  "fileNames": ["beispiel.txt"],
  "units": [
    {
      "key": "einfuehrung",
      "title": "Synthetische Einleitung",
      "description": "Nur ein Formatbeispiel",
      "content": "Dieser Inhalt dient ausschließlich der technischen Importprüfung.",
      "duration": 5,
      "question": {
        "question": "Ist dies ein synthetisches Beispiel?",
        "correctAnswer": "Ja",
        "wrongAnswers": ["Nein", "Vielleicht", "Unbekannt"],
        "explanation": "Die Dokumentation enthält keine echten Kursinhalte."
      },
      "reviewCard": {
        "front": "Welchen Zweck hat das Beispiel?",
        "back": "Es prüft ausschließlich das Importformat."
      }
    }
  ]
}
```

## Exportverhalten

- Die Fachauswahl exportiert nur Einheiten des ausgewählten Fachs sowie deren Quizfragen und Wiederholungskarten. Aufsteigend sortiert werden Erstellungszeitpunkt und ID; Dateinamen werden alphabetisch und ohne Duplikate übernommen.
- Exportiert werden Fachmetadaten, Titel, Beschreibungen, Inhalte, Dauer, optionale Lernschemata, Quizfragen, Kartenfragen/-antworten und die Dateinamen des Fachs.
- Nicht exportiert werden Originaldateien, Dokument-Volltexte, Base64-Daten, Abschlussstatus, Fachfortschritt, Lernzeit, Quizversuche, Kalender, SM-2-Werte und nächste Wiederholungstermine. Der Export verändert den Store nicht.
- Importierte Fach- und Einheitenschlüssel bleiben beim erneuten Export erhalten. Bei manuell erstellten Inhalten dienen ihre technischen IDs als gültige Schlüssel. Ein Export → Import → Export-Rundlauf bleibt dadurch inhaltsgleich.
- Der Export validiert das Ergebnis vor dem Download mit demselben Parser wie der Import. Leere Fächer, mehr als eine Quizfrage oder Karte pro Einheit, nicht unterstützte Bildverknüpfungen und Formatgrenzverletzungen brechen ohne Download ab, statt Inhalte still zu verlieren.

## Importverhalten

- Vor dem Import zeigt ein Dialog Fach und Einheitenzahl. Ein Abbruch verändert nichts.
- Fachname, Fach-ID, Einheitentitel und deterministische Inhalts-IDs werden vor dem Schreiben auf Konflikte geprüft. Bei einem Konflikt wird das gesamte Paket abgelehnt; ein teilweiser Import findet nicht statt.
- Neue Inhalte erhalten stabile IDs nach dem Schema `course-v1`. Ein erneuter Import desselben Kurses wird daher als Konflikt gemeldet, statt Duplikate zu erzeugen.
- Vorhandene Uploads werden nur über ihren normalisierten Dateinamen gefunden. Bisher keinem Fach zugeordnete Dateien werden verknüpft. Fehlende Namen sowie Dateien mit einer bereits anderen Fachzuordnung werden im Ergebnis gemeldet und nicht still überschrieben.
- Importierte Einheiten, Quizfragen und Karten sind anschließend in Lernen, Quiz, Wiederholung, Snack Hop, Lernverwaltung, Fortschritt und Klausurplanung wie manuell erstellte Inhalte nutzbar.
- Der Import ist während Dateiverarbeitung, Profiländerung oder einem ungelösten Tab-Konflikt gesperrt.

Ein erfolgreicher technischer Import ist **keine fachliche Freigabe**. OCR-, Inhalts- und Quizprüfung bleiben mit den tatsächlichen privaten Unterlagen erforderlich.

## Verifikation

Der Gesamtstand umfasst **121 Tests**, darunter Formatvalidierung, verbotene Dokumentdaten, Größenlimits, eindeutige Schlüssel und Antworten, deterministische Verknüpfungen, Dateientscheidungen, Export-/Import-Rundläufe und konfliktfreie Abbrüche ohne Mutation.

Ein produktiver Chromium-Lauf auf `127.0.0.1:3182` bestand sieben Prüfpunkte mit ausschließlich synthetischen Daten: Import und Dateientscheidungen, Reload-Persistenz, Nutzbarkeit in Lernen/Quiz/Wiederholung, Wiederholungskonflikt ohne Datenänderung, Ablehnung eingebetteter Dokumentdaten vor der Bestätigung, abgebrochener Dialog ohne Datenänderung sowie 640-Pixel-Darstellung ohne Overflow. Es gab keine Seiten- oder Konsolenfehler.

Ein zweiter Lauf auf `127.0.0.1:3183` bestand fünf weitere Prüfpunkte: manueller Export mit Datenminimierung, Import der heruntergeladenen Datei in ein leeres Profil, inhaltsgleicher Re-Export mit stabilen Schlüsseln, Abbruch bei mehreren Quizfragen ohne Download sowie 640-Pixel-Darstellung ohne Overflow. Auch hier gab es keine Seiten- oder Konsolenfehler und keine ISA-Inhalte.
