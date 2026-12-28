# Qualitätssicherung

## Automatisierter Stand

Der aktuelle Stand umfasst **121 Tests** mit `npm run test`:

- State-Codec, Legacy-Migration und relationale Profilvalidierung
- Dokumentvalidierung, Text-/PPTX-/DOCX-Verarbeitung, lokale PDF-WASM-Decoder, profilbezogene Dokumentenspeicher, Bereinigung verwaister Dokumente und validierte Vollbackups mit Originalbytes und Volltexten
- Validierte Storage-Events, tabübergreifender Datenvergleich und Dokument-Konflikterkennung
- Kursvertrag, deterministischer Fake-Provider, atomare Materialisierung und validierte manuelle Quizfragen
- Lokale Mistral-Vorbereitung mit 21-Dokumente-Grenze, Einwilligungen, Loopback-/Origin-Schutz, Kosten- und Nutzungsprüfung, Rate-Limit und No-Store
- Private Kurspakete mit strikter Formatvalidierung, deterministischen IDs, Dateizuordnung, datenminimiertem Export und atomaren Konfliktabbrüchen
- Lernfortschritt, aktive Zeit, sekündlich aktualisierte Fälligkeit, Snack Hop, Klausurplanung und Lernmedien
- Lernverwaltung mit Suche, Korrekturvalidierung, Duplikatgrenzen, abhängigen Löschungen und eindeutigen Lernplan-Quellen
- Tarif-Features, Verfügbarkeit und Limits
- Manifest, Service-Worker-Verhalten, App-Shell und statische Barrierefreiheitsverträge
- Security-Header sowie statische Profil-, Upload- und manuelle Workflow-Verträge

Die Profil-/UI-Vertragstests lesen Quelltexte und prüfen definierte Release-Eigenschaften. Sie ersetzen keine Browser-Interaktionstests. Die mit `MODULE_TYPELESS_PACKAGE_JSON` ausgegebenen Node-Hinweise sind Warnungen und lassen die Tests nicht fehlschlagen.

## Standardprüfungen

```bash
npm run test
npx tsc --noEmit
npm run lint
npm run build
npm audit --audit-level=high
git diff --check
```

Beim aktuellen Stand waren alle diese Prüfungen erfolgreich; `npm audit` meldete **0 bekannte Schwachstellen** einschließlich Entwicklungsabhängigkeiten. Ein Audit prüft bekannte Pakatschwachstellen zu einem bestimmten Zeitpunkt, nicht den eigenen Code oder die Konfiguration.

Zusätzlich wurden während der Entwicklung temporäre, nicht versionierte `tsx`-Integrationsskripte gegen den echten Zustand-Store und den JSON-Import ausgeführt. Sie bestätigten Profilwechsel, getrennte Lernstände und Dokumente, Upload-Sperren, Löschung sowie die Wiederverknüpfung aktiver und inaktiver Namespaces. Diese Skripte sind nicht Teil von `npm run test`.

## Lokale KI-Vorbereitung – echter Browser-Test im Demo-Modus

Auf Port 3184 bestand ein produktiver Chromium-Lauf mit `SNACKLEARN_AI_MOCK=true` acht Prüfpunkte ausschließlich mit 21 synthetischen Dokumenten und ohne echte Mistral-Aufrufe: Konfiguration und Volltext laden, ausdrückliche Einwilligung, bearbeitbarer Demo-Entwurf, Verschieben/Validieren/atomares Speichern, Reload mit unveränderten Datei-Metadaten, Abbruch ohne POST, fehlender Volltext ohne POST, Rate-Limit und Cross-Origin-Schutz sowie 640-Pixel-Darstellung ohne Overflow. Es gab keine Seiten- oder Konsolenfehler. Separate Aufrufe bestätigten 503 ohne lokale Freigabe und 403 bei externem Host. Der echte Provider-Test mit gemessenen Kosten bleibt offen. Details stehen in [`docs/ai-generation.md`](ai-generation.md).

## Kurspaket-Import – echter Browser-Test

Auf Port 3182 bestand ein produktiver Chromium-Lauf sieben Prüfpunkte ausschließlich mit synthetischen Kursdaten und ohne Seiten- oder Konsolenfehler: atomarer Import mit Dateientscheidungen, Reload-Persistenz, Nutzbarkeit importierter Einheiten/Quizfragen/Karten, Wiederholungskonflikt ohne Datenänderung, Ablehnung eingebetteter Dokumentdaten vor der Bestätigung, Dialogabbruch ohne Datenänderung sowie 640-Pixel-Darstellung ohne Overflow. Es wurden keine ISA-Inhalte oder abgeleiteten ISA-Lerninhalte verwendet. Details stehen in [`docs/course-package.md`](course-package.md).

## Kurspaket-Export – echter Browser-Test

Auf Port 3183 bestand ein zweiter produktiver Chromium-Lauf fünf Prüfpunkte ausschließlich mit synthetischen Daten und ohne Seiten- oder Konsolenfehler: manueller Export ohne Originaldateien, Volltexte, Lernzeit, Quizversuche oder Wiederholungsplanung; Import der Datei in ein leeres Profil; inhaltsgleicher Re-Export mit stabilen Schlüsseln; Abbruch bei mehreren Quizfragen ohne Download sowie 640-Pixel-Darstellung ohne Overflow.

## Lernverwaltung – echter Browser-Test

Auf Port 3181 bestand ein produktiver Chromium-Lauf 19 Prüfpunkte ohne Seiten- oder Konsolenfehler: Suche sowie Fach-, Typ- und Duplikatfilter; Korrekturen an Einheiten, Fragen und Karten; Validierungsfehler; Reload-Persistenz; einzelne und kaskadierende Löschungen; Erhalt gemessener Lernzeit und manueller Kalendertermine; gezielte Löschung verknüpfter Plantermine; Datei-Upload, IndexedDB, Dateifilter, Umbenennung und Fachwechsel; Ablehnung geänderter Dateiendungen; inhaltsgleicher Original-Download; Datei- und Fachlöschschutz; Tagesziel, Kalender und 640-Pixel-Darstellung ohne dokumentweiten Overflow. Details stehen in [`docs/learning-management.md`](learning-management.md).

## Echter Chromium-E2E-Lauf

Ein temporär unter `/tmp` installiertes Playwright mit Chromium führte einen produktiven Build auf `127.0.0.1:3165` mit synthetischen Daten aus. Erfolgreich waren:

- Ablehnung einer unvollständigen manuellen Quizfrage und anschließendes Anlegen von Einheit, Frage und Karte
- Dauerwechsel, Break-even-Diagramm und PDF-Download
- Snack Hop mit Quiz und Wiederholung, Kartenbewertung und Quizabschluss
- TXT-Upload, Volltextanzeige und inhaltsgleicher Original-Download
- Klausur anlegen, Lernplan vorschlagen und speichern
- Einheit abschließen, Persistenz nach Reload und Tastatursteuerung der Lern-Tabs

Der Lauf meldete keine `pageerror`- oder Konsolenfehler. Er deckte zwei echte Fehler auf, die anschließend behoben wurden: manuelle Quizfragen fehlten vollständig, und `useNow` ließ frisch fällige Karten bis zum Reload unsichtbar. Außerdem wurde das von Chromium beanstandete `browsing-topics`-Permission entfernt. Es wurden keine eigenen Nutzerunterlagen, weitere Browser-Engines, hörbare Audioausgabe oder physische Geräte getestet.

Ein zweiter Chromium-Lauf auf Port 3166 prüfte Vollbackups über zwei getrennte Browserprofile: Export mit aktivem und inaktivem Kindprofil, Import in ein leeres Profil, Volltext über die Preview-Grenze hinaus, inhaltsgleiche Original-Downloads, Legacy-Import und Ablehnung eines korrupten Backups vor der Bestätigung. Details stehen in `docs/full-backup.md`.

Die Schritt-4-Läufe auf den Ports 3170 bis 3172 prüften zwei Tabs desselben Browserprofils, inerten Hauptinhalt und Upload-Sperre bei Konflikten, die Wiederherstellung des eigenen Konfliktstands nach einem Reload, explizites Laden/Behalten ohne stilles Last-Write-Wins sowie die Sperre von „Behalten“ bei Dokument-Konflikten. Weitere Läufe bestätigten die tatsächliche IndexedDB-Bereinigung nach Import und Profillöschung, Exporte ohne transiente Store-Felder sowie Offline-Reload, manuelle Einheit, TXT-Upload und Vollbackup mit Originalbytes. `/api/*` blieb aus allen Caches ausgeschlossen. Alle drei Läufe endeten ohne Seitenfehler; die Konflikt- und Bereinigungsläufe meldeten auch keine Konsolenfehler.

Ein temporärer `tsx`-Store-Test bestätigte zusätzlich, dass das Melden eines Konflikts nicht selbst localStorage überschreibt, transiente Felder nicht persistiert werden, Mutationen während Konflikten und Profillöschung blockiert sind und Dokumente nach einem Löschkonflikt wiederhergestellt werden.

## Eigene ISA-Unterlagen – abgeschlossene Dokumentenprüfung

- Der produktive Chromium-Lauf auf Port 3174 verarbeitet alle **24 eigenen Dateien** (12 PPTX, 8 PDF, 4 DOCX; zusammen 16,51 MiB) gemeinsam in **73 Sekunden**. Alle 24 erreichen `ready`; insgesamt werden **463.572 Zeichen** extrahiert. SHA-256-Hashes sämtlicher Originaldateien, Reload-Persistenz und alle 24 Dokumente im Vollbackup werden abgeglichen.
- Der Lauf deckte zwei reale Verarbeitungsfehler auf: JBIG2-Scans wurden ohne die pdf.js-WASM-Decoder leer gerendert, und DOCX wurde nicht akzeptiert. Außerdem korrigieren die XML-Änderungen verlorene Satzzeichen und Leerzeichen in Office-Text-Runs.
- Ein zweiter Lauf auf Port 3175 stellt alle 24 Dokumente in einem leeren Browserprofil mit identischen Hashes und Volltexten wieder her. DOCX-Original und TXT-Download, OCR-Volltext, eine manuell aus `Risk assessment exercise.docx` erstellte Einheit mit Quiz und Karte, ein Quiz mit 100 %, Abschluss, Reload-Persistenz und ein abschließendes Vollbackup sind erfolgreich.
- Tesseract meldet beim 36-seitigen KPR-Scan zwei Warnungen zu winzigen Zeilen. Der Scan liefert dennoch 48.356 Zeichen; OCR-Ergebnisse bleiben vor fachlicher Verwendung zu prüfen.
- Der Kursumfang ist durch die Nutzerentscheidung geklärt: Die zwei Microeconomics-Prüfungs-PDFs gehören nicht zum ISA-Kurs; von den zwei textidentischen „new audit report“-PPTX-Dateien ist die 2023-Version maßgeblich. Damit sind **21 der 24 Dateien** für den Kurs vorgesehen. Die Originaldateien bleiben unverändert; das vollständige Fachreview bleibt in Roadmap 3 offen.

## Upload-Ablehnung – echter Browser-Test

Auf Port 3178 wurden alte Ablehnungsmetadaten, reine ungültige Stapel und gemischte Stapel mit TXT, JS, leerer PDF, übergroßer PDF und alter PPT in Chromium und WebKit geprüft. Ungültige Dateien erzeugten einen sichtbaren `Upload verweigert`-Hinweis, aber weder Listeneinträge noch IndexedDB-Dokumente; alte reine Ablehnungsmetadaten wurden entfernt. Chromium speicherte und lud zusätzlich die gültige TXT-Datei sowie den Reload-Zustand fehlerfrei. Ein Verarbeitungsfehler einer erlaubten PDF blieb sichtbar. WebKit bestand die Ablehnungs- und Reload-Prüfungen, zeigte aber bereits bei einem direkten, nicht app-spezifischen Blob-Test seine Linux-IndexedDB-Grenze; der gültige Blobspeichertest bleibt deshalb für echtes Safari auf dem Mac offen.

## macOS-Vorprüfung – Roadmap 2

Auf Port 3177 durchliefen Chromium 161 und WebKit 27.2 mit Cache `snacklearn-v5` ohne Seiten- oder Konsolenfehler die Online-App-Shell, plattformabhängige Installationshinweise, Skip-Link und Lern-Tab-Tastatur, die Breiten 1280/800/640 ohne dokumentweiten Overflow sowie Offline-Reload mit persistenter manueller Einheit und API-Bypass. Der Chrome-Prompt wurde synthetisch ausgelöst. Echte macOS-Installation, hörbare Sprachausgabe und physische Darstellung bleiben im auszufüllenden [`docs/macos-testing.md`](macos-testing.md) offen; WebKit unter Linux ist kein Safari-Nachweis auf einem Mac.

## HTTP-Smoke-Tests

Der Produktionsbuild wurde ausschließlich auf Loopback (Ports 3162 und 3163) gestartet, beispielsweise:

```bash
npm run start -- -H 127.0.0.1 -p 3162
```

Geprüft wurden `/`, `/lernen`, `/faecher`, `/kalender`, `/upload`, `/einstellungen`, `/login`, `/manifest.json` und `/sw.js` mit HTTP 200 sowie `/api/state` ohne Konfiguration mit erwartetem HTTP 503. Die Antworten enthielten die dokumentierten Security-Header; `/api/state` lieferte `Cache-Control: no-store, max-age=0`.

## Nicht durch diese Tests abgedeckt

- weitere Browser-Engines, hörbare Sprachausgabe und Screenreader
- vollständiger WCAG-Audit und Tastaturtest mit echten Nutzenden
- Offline-Installation und Visibility-Verhalten auf realen Android-/iOS-Geräten
- produktives Supabase, echte KI-Anbieter, Zahlungen und Enterprise-SSO
- signiertes Android-Release und Store-Veröffentlichung
- Lasttests, Penetrationstests, formale Bedrohungsanalyse durch Externe und BWL-Fachreview

Diese Punkte dürfen nicht allein aufgrund grüner Unit-Tests, Lint oder Build als erledigt gelten. Die externen Restpunkte stehen in `TODO.md`; Prüfverfahren und Freigabefelder sind in `docs/bwl-evaluation.md` und `docs/beta-launch.md` vorbereitet.
