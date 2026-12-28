# Kurserstellung

## Status

Der providerunabhängige Vertrag ist implementiert. **Schritt 5a** ergänzt eine lokale Mistral-Route, Dokumentenauswahl, Einwilligungen, Limits und eine bearbeitbare Vorschau. **Schritt 5b** bleibt für einen echten Provider-Test mit gemessenen Kosten offen. Es fanden keine echten Mistral-Aufrufe statt. Details und Konfiguration stehen in [`docs/ai-generation.md`](ai-generation.md).

## Vertrag und Validierung

`src/lib/course-generation.ts` enthält:

- `CourseGenerationRequest` mit Fach-ID, Thema, Dauer **5 oder 10 Minuten** und 1–21 Quelldokumenten. Die Grenze von 21 entspricht dem ausgewählten ISA-Kursumfang.
- `GeneratedCourseDraft` mit Lerneinheiten, Quizfragen und Wiederholungskarten. Draft-Schlüssel verbinden die Entitäten, ohne bereits Datenbank-IDs zu erzeugen.
- `CourseGenerationProvider` mit Provider-ID, `isLive`-Kennzeichnung und asynchroner `generateCourse`-Methode.
- `generateValidatedCourse`, das die Anfrage normalisiert, das unbekannte Provider-Ergebnis validiert und Provider-Metadaten zurückgibt.
- `materializeCourse`, das validierte Drafts in die vorhandenen Store-Typen überführt.

Die Validierung begrenzt unter anderem 500.000 Quelltextzeichen pro Anfrage, 24 Lerneinheiten sowie 96 Quizfragen und Wiederholungskarten. Sie weist leere Pflichttexte, doppelte Einheiten- und Dokumentenschlüssel, unbekannte Querverweise, doppelte IDs sowie ungültige Antwortoptionen zurück. Jede Quizfrage benötigt genau drei verschiedene falsche Antworten; die richtige Antwort darf nicht darunter doppelt vorkommen.

## Deterministischer Demo-Provider

`src/lib/course-generation-fake.ts` arbeitet ohne Netzwerk und ohne Zufall. Er zerlegt Quelltext deterministisch an Wortgrenzen, erzeugt dauerabhängig höchstens zwölf Lektionen sowie Demo-Quizfragen und Wiederholungskarten und kennzeichnet seine Inhalte ausdrücklich als Fake ohne fachliche Prüfung.

Er wird ausschließlich bei ausdrücklich gesetztem `SNACKLEARN_AI_MOCK=true` in der lokalen Testroute verwendet. Dieser Modus ignoriert alle Live-Zugangsdaten und Preisvariablen. Die Oberfläche kennzeichnet jedes Demo-Ergebnis deutlich; der Provider wird nicht still als echte KI ausgegeben.

## Mistral-Adapter und lokale Route

`src/lib/mistral-course-provider.ts` ruft ausschließlich den offiziellen Mistral-Chat-Completions-Endpunkt auf, neutralisiert Dokumentnamen, behandelt Quelltexte als unvertrauenswürdige Daten und verlangt gemessene Nutzungsdaten. API-Schlüssel bleiben in Server-Umgebungsvariablen.

`src/app/api/ai/course/route.ts` ist nur mit `SNACKLEARN_LOCAL_AI=true`, Loopback-Host und passender Origin nutzbar. Sie erzwingt Datenschutz- und Kostenbestätigung, Request-Größenlimits, No-Store und ein lokales Rate-Limit. Optionale USD-Preise und ein Kostenlimit werden serverseitig ausgewertet. Ohne lokale Freigabe antwortet sie mit 503; ein externer Host wird mit 403 abgelehnt.

## Bearbeitbare Vorschau und atomare Store-Übernahme

Die Oberfläche lädt Volltexte erst nach dem Prüfschritt aus IndexedDB und bestätigt vor der Generierung Dokumentenzahl, Zeichenzahl, Datenübertragung und mögliche Kosten. Der Entwurf kann vor dem Speichern bearbeitet, verschoben, ergänzt und verworfen werden.

`materializeCourse` erzeugt globale IDs und löst alle Draft-Schlüssel auf. Einheiten erhalten Fach, Dauer, Erstellungsdatum und `completed: false`. Wiederholungskarten starten mit SM-2-Standardwerten und werden mit der tatsächlichen Einheit verknüpft. `addGeneratedCourse` prüft Zielfach und Verarbeitungs-/Konfliktstatus und übernimmt Einheiten, Quizfragen und Karten gemeinsam in einem State-Update.

## Offener Schritt 5b

- Lokale Secret- und Modellkonfiguration nach ausdrücklicher Freigabe
- Kleiner synthetischer Live-Test mit gemessener Token-Nutzung und USD-Kosten
- Prüfung aktueller Preise, Kontingent-, Datenschutz- und Vertragsbedingungen
- Fachliche Evaluierung des Live-Ergebnisses
- Erst danach separate Entscheidung über private ISA-Volltexte und das fachliche Review in Schritt 3b

Für Hosting sind zusätzlich Authentifizierung, serverseitige Ressourcen-Eigentumsprüfung und ein dauerhafter verteilter Rate-Limit-Speicher erforderlich. Die lokale Route darf nicht unverändert öffentlich bereitgestellt werden.

## Verifikation

Der Gesamtstand umfasst **121 Tests**. Dazu gehören Anfragevalidierung und 21-Dokumente-Grenze, deterministische Demo-Ergebnisse, ungültige Provider-Ausgaben, ID-/Querverweis-Konsistenz, Mistral-Nutzungs- und Kostenprüfung, Rate-Limit sowie statische Sicherheitsverträge. Acht produktive Chromium-Prüfpunkte auf Port 3184 decken den vollständigen Demo-Workflow ab; separate Aufrufe prüfen 503 ohne lokale Freigabe und 403 bei externem Host. Ein echter Provider-Test steht weiterhin aus.
