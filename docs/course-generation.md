# Kurserstellung

## Status: Schritt 6a ohne Live-API

Schritt 6 ist **nicht abgeschlossen**. Die aktuelle Vorstufe definiert und testet den Fachvertrag für eine spätere KI-Anbindung. Es finden keine Netzwerkaufrufe statt, es sind keine API-Schlüssel konfiguriert und der deterministische Fake-Provider ist keine echte Kurserstellung.

## Vertrag und Validierung

`src/lib/course-generation.ts` enthält:

- `CourseGenerationRequest` mit Fach-ID, Thema, Dauer **5 oder 10 Minuten** und 1–20 Quelldokumenten.
- `GeneratedCourseDraft` mit Lerneinheiten, Quizfragen und Wiederholungskarten. Draft-Schlüssel verbinden die Entitäten, ohne bereits Datenbank-IDs zu erzeugen.
- `CourseGenerationProvider` mit Provider-ID, `isLive`-Kennzeichnung und einer asynchronen `generateCourse`-Methode.
- `generateValidatedCourse`, das die Anfrage normalisiert, das unbekannte Provider-Ergebnis validiert und die Provider-Metadaten zurückgibt.
- `materializeCourse`, das validierte Drafts in die vorhandenen Store-Typen überführt.

Die Validierung begrenzt unter anderem 500.000 Quelltextzeichen pro Anfrage, 24 Lerneinheiten sowie 96 Quizfragen und Wiederholungskarten. Sie weist leere Pflichttexte, doppelte Einheiten- und Dokumentenschlüssel, unbekannte Querverweise, doppelte IDs sowie ungültige Antwortoptionen zurück. Jede Quizfrage benötigt genau drei verschiedene falsche Antworten; die richtige Antwort darf nicht darunter doppelt vorkommen.

## Deterministischer Fake-Provider

`src/lib/course-generation-fake.ts` ist ausschließlich für Tests und lokale Entwicklung vorgesehen. Er wird nicht vom Store oder einer Oberfläche importiert. Der Provider:

- arbeitet ohne Netzwerk und ohne Zufall,
- zerlegt den Quelltext deterministisch an Wortgrenzen,
- erzeugt je nach Textmenge und 5-/10-Minuten-Vorgabe unterschiedlich viele Lektionen, höchstens zwölf,
- erzeugt pro Lektion eine Demo-Quizfrage und eine Wiederholungskarte,
- kennzeichnet seine Inhalte und Metadaten ausdrücklich als Fake ohne fachliche Prüfung.

Die tatsächliche fachliche Qualität, Didaktik und BWL-Korrektheit eines echten Providers bleiben in Schritt 6b und Schritt 11 zu bewerten.

## Atomare Store-Übernahme

`materializeCourse` erzeugt echte, global eindeutige IDs und löst alle Draft-Schlüssel auf. Einheiten erhalten Fach, Dauer, Erstellungsdatum und `completed: false`. Wiederholungskarten starten mit SM-2-Standardwerten (`easeFactor: 2.5`, `interval: 0`, `repetitions: 0`) und sind mit der tatsächlich erzeugten Einheit verknüpft.

`addGeneratedCourse` im Zustand-Store übernimmt Einheiten, Quizfragen und Karten gemeinsam in einem State-Update. Das manuelle Formular in `AddUnitForm` verwendet denselben Weg. Dadurch verweist seine Wiederholungskarte nun auf die tatsächlich angelegte Einheit statt auf eine unabhängige Zufalls-ID.

## Schritt 6b – weiter offen

- Auswahl eines echten Providers sowie Klärung von Kosten, Datenschutz und API-Freigabe.
- Serverseitige Route oder Server Action mit Authentifizierung, Autorisierung, Rate-Limiting und serverseitigen Secrets. Niemals ein Secret über eine `NEXT_PUBLIC_`-Variable in den Browser liefern.
- Fach- und Dokumenten-IDs serverseitig gegen den angemeldeten Benutzer prüfen; vom Client übermittelte IDs allein sind kein Eigentumsnachweis.
- Volltexte aus IndexedDB erst nach ausdrücklicher Benutzeraktion an den Server übertragen und die Datenübertragung verständlich anzeigen.
- Oberfläche für Thema, Quelldokumente und 5-/10-Minuten-Auswahl **vor** der finalen Generierung.
- Ergebnisvorschau und ausdrückliche Bestätigung vor dem Speichern sowie Fehler-, Lade- und Abbruchzustände.
- Integrationstests mit einem echten Provider und anschließende fachliche BWL-Evaluierung.

## Verifikation

Die sechs Tests in `tests/course-generation.test.mjs` decken Anfragevalidierung und Limits, deterministische Fake-Ergebnisse mit dauerabhängiger Lektionszahl, ungültige Provider-Ausgaben, ID-/Querverweis-Konsistenz und den manuellen Formularfall ab. Zusammen mit den bisherigen Tests beträgt der Stand 20 erfolgreiche Tests.
