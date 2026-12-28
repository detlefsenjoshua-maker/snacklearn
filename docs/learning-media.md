# Lernmedien

## Schritt 7a – lokale Schemata und Vorlesestimme

Diese Vorstufe verwendet keine KI-, Bild- oder Media-API. Sie erzeugt keine fotorealistischen Illustrationen und keine natürlichen Cloud-Stimmen.

### Beschriftete Lernschemata

`UnitDiagram` rendert lokale SVG-Lernschemata mit sichtbarer Bildunterschrift und einem zugänglichen Namen aus Schematyp, Einheitentitel und Erklärung:

- **Lernkreislauf:** Verstehen, aktives Abrufen und verteiltes Wiederholen.
- **Materialfluss:** Bedarfsplanung, Bestellung, Wareneingang und Verbrauch.
- **Marketing-Mix:** Product, Price, Place und Promotion mit deutschen Erläuterungen.
- **Break-even:** Fixkosten, Gesamtkosten, Erlöse, Verlust-/Gewinnbereich und die rechnerisch geprüfte Gewinnschwelle.

Die Auswahl erfolgt im manuellen Formular oder automatisch anhand von Titel und Inhalt. Eine explizite Auswahl hat Vorrang. `UnitDiagramKind` ist optional und wird sowohl im Kurs-Provider-Vertrag als auch im versionierten JSON-State validiert; ältere Einheiten ohne Schema bleiben gültig. Die dekorativen SVG-Inhalte sind für Screenreader ausgeblendet, während die umschließende Figure eine verständliche Bezeichnung und Bildunterschrift erhält.

### Vorlesestimme

`NarrationControl` nutzt die Web Speech API des Browsers ausschließlich nach einem ausdrücklichen Klick:

- Titel, Beschreibung und Inhalt werden zu Sprechtext normalisiert und in Abschnitte von höchstens 4.000 Zeichen zerlegt.
- Start, Pause, Weiter und Stopp sowie drei Geschwindigkeiten sind verfügbar.
- Deutsche Stimmen werden bevorzugt; lokale Stimmen haben Vorrang vor entfernten Stimmen.
- Die Oberfläche zeigt den Stimmennamen und kennzeichnet `lokal` beziehungsweise `online`. Ohne deutsche Stimme wird der Systemstandard verwendet.
- Nicht unterstützte Browser erhalten einen sichtbaren Hinweis; der vollständige Text bleibt lesbar.
- Beim Schließen der Einheit oder Verlassen der Komponente wird die Wiedergabe abgebrochen.

Die Anwendung selbst überträgt keinen Vorlesetext an einen Media-Dienst. Browser oder Betriebssystem können je nach installierter Stimme dennoch eine Online-Synthese verwenden; dies wird in der Oberfläche sichtbar gemacht. Offline-Verfügbarkeit hängt daher von der jeweiligen Systemstimme ab.

## Verifikation und Grenzen

- Vier Medientests prüfen Schema-Erkennung, text-erhaltendes Chunking, Stimmenpriorität und die mathematische Break-even-Gewinnschwelle.
- Ein State-Codec-Test prüft gültige und ungültige Schema-Metadaten; Kursvertragstests decken dieselben Metadaten ab.
- Gesamtstand: **25 erfolgreiche Tests**, dazu erfolgreiche Lint- und Produktions-Builds.
- Ein temporärer Server-Render-Test prüft Diagramm- und Narrations-Markup einschließlich zugänglichem Namen und deaktiviertem Startbutton vor der Client-Initialisierung.
- Eine hörbare Wiedergabe, echte Screenreader-Navigation und browserabhängiges Pausieren wurden in der Sandbox nicht als E2E-Test ausgeführt. Diese Punkte bleiben vor einer Beta auf echten Browsern und Geräten zu prüfen.

Schritt 7b mit verbesserter Quizführung, Denkfehler-Feedback und Snack Hop ist separat geführt.
