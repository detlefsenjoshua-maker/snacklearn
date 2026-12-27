# Snacklearn – Arbeitsschritte

Die Häkchen werden erst gesetzt, wenn der jeweilige Schritt implementiert und geprüft ist. Der aktuelle Stand ist ein lokaler Frontend-Prototyp; produktive Infrastruktur und externe KI-Dienste sind separat auszuweisen.

## Aktuelle Roadmap: persönlicher Einzelplatz und optionale Freundesrunde

- [x] **1. Persönliche Oberfläche entrümpeln** – Tarifanzeige ausgeblendet und Upload-/Lerntexte auf manuellen Workflow ohne KI umgestellt; 63 Tests, Typecheck, Lint, Build und Loopback-/Chunk-Smoke erfolgreich.
- [x] **2a. Automatisierten Kernworkflow im Browser prüfen** – manuelle Quizfragen ergänzt, eingefrorene Fälligkeitszeit behoben und mit echtem Chromium erfolgreich getestet; 68 Tests, Typecheck, Lint, Build und E2E ohne Seiten-/Konsolenfehler. Eigene Unterlagen wurden in 2b nachgeholt.
- [x] **2b. Kernworkflow mit eigenen Unterlagen prüfen** – alle 24 eigenen Dateien (12 PPTX, 8 PDF, 4 DOCX) in 73 Sekunden verarbeitet; 463.572 Zeichen, Original-Hashes, Reload, Vollbackup/Wiederherstellung, manueller Lernworkflow und Offline-DOCX/JBIG2-OCR erfolgreich. JBIG2-Rendering, DOCX und Office-XML-Textverluste behoben; 86 Tests, Typecheck, Lint, Build und Audit erfolgreich. Kursumfang entschieden: 21 Dateien maßgeblich; zwei Microeconomics-PDFs und die doppelte 2022-PPTX ausgenommen, Originaldateien unverändert. Vollständiges Fachreview bleibt in Schritt 6 offen.
- [x] **3. Vollständige Sicherung und Wiederherstellung** – Vollbackup Version 2 mit allen Profilen, Originalbytes und Volltexten, validiertem Import und Legacy-Kompatibilität; 74 Tests sowie Zwei-Browser-Export-/Import-Test erfolgreich. Bereinigung verwaister Altdateien folgt in Schritt 4.
- [x] **4. Datenverlustrisiken beheben** – explizite Tab-Konflikte mit Reload-Sicherung und Dokument-Sperre, Mutations-/Profillöschschutz, Import-Cleanup sowie Offline-Nachweis; 81 Tests, Typecheck, Lint, Build, Audit und Chromium-Läufe auf den Ports 3170–3172 erfolgreich. Eigene Geräte bleiben in Schritt 5 offen.
- [ ] **5. Eigene Geräte und PWA testen** – macOS ausgewählt; plattformneutraler Installationshinweis und Safari-Weg „Zum Dock hinzufügen“ ergänzt. 88 Tests sowie Chromium-/WebKit-Vorprüfungen für Installationshinweise, Tastatur, Layout und Offline erfolgreich. Das echte Mac-Protokoll in `docs/macos-testing.md` mit Installation, Offline-Start, hörbarem Audio, Tastatur und Darstellung bleibt auszufüllen.
- [ ] **6. Eigene BWL-Inhalte stichprobenartig prüfen** – Inhalte und automatisch zugeordnete Lernschemata fachlich kontrollieren.
- [ ] **7. Vertriebsweg für Freunde entscheiden** – jeweilige lokale Installation oder gemeinsame gehostete Instanz.
- [ ] **8. Nur bei gemeinsamem Hosting: kostenlose Freundes-Accounts absichern** – produktives Supabase/Auth/RLS, Einladungen, Löschung, Export, Datenschutz, Rate Limits und Backups.
- [ ] **9. Geschlossene Beta mit Freunden** – Feedback auswerten und kritische Probleme beheben.
- [ ] **10. Nur bei Bedarf später** – echte KI-Anbindung, Android-Release und öffentlicher Launch.

Pricing und Enterprise sind in dieser Roadmap nicht mehr enthalten. Die vorhandene Account-Oberfläche bleibt unverändert; produktive Backend-Arbeit ist nur für eine gemeinsame gehostete Freundesnutzung erforderlich.

## Bisheriger Projektverlauf

- [x] **Schritt 1: Architektur festlegen** – Next.js-BFF, Repository-Adapter, Produktionsgrenzen und Migrationsweg dokumentieren.
- [x] **Schritt 2: Datenvertrag und Repository implementieren** – versionierter State-Codec sowie eine serverseitige Repository-Schnittstelle mit lokalem JSON-Adapter für die Entwicklung.
- [x] **Schritt 3: Lokale Datenmigration vorbereiten** – JSON-Export und validierten Import für den vorhandenen Zustand bereitstellen.
- [ ] **Schritt 4: Produktiv-Backend und Authentifizierung** – Datenbank, EU-Hosting, Benutzerkonten, Autorisierung und serverseitige Persistenz anbinden.
  - [x] **Schritt 4a: Supabase-Grundlagen** – RLS-Migration und benutzerbezogener Repository-Adapter implementiert und mit Mocks geprüft.
  - [x] **Schritt 4b: Lokale Auth-Grundlagen** – Browser-/Server-Clients, Login/Logout, Session-Proxy und geschützte State-API ohne Remote-Zugriff implementiert.
  - [ ] **Schritt 4c: Supabase-Projekt und produktive Auth** – EU-Projekt, entfernte Migration, Umgebungsvariablen, Integrationstests und produktive Seitenfreigabe.
- [x] **Schritt 5: Echte Dokumentenpipeline** – PDF-/Bild-/Folien-Upload, OCR, Textextraktion, Validierung und Verarbeitungsstatus.
  - [x] **Schritt 5a: Upload-Validierung und PDF-/Textextraktion** – echte lokale Verarbeitung, Fehlerstatus, Textvorschau und Speicherlimit implementiert und getestet.
  - [x] **Schritt 5b: PPTX-Textextraktion** – Folien in numerischer Reihenfolge, sichere XML-Entity-Dekodierung und Tests mit echten PPTX-Dateien.
  - [x] **Schritt 5c: Bild-OCR und Scan-Fallback** – lokale deutsche OCR, Canvas-Rendering und automatischer Fallback für PDFs ohne Textlayer mit echten Testdateien.
  - [x] **Schritt 5d: Dauerhafte Dokumentenablage** – IndexedDB für große Texte und Originaldateien, kurze localStorage-Vorschau, Import-Abgleich und sichtbarer Sitzungs-Fallback implementiert und getestet; serverseitiger Objekt-Speicher bleibt Teil von Schritt 4c.
- [ ] **Schritt 6: KI-Kurserstellung** – Themen und Unterlagen in variable viele Lektionen umwandeln; 5-/10-Minuten-Auswahl vor der finalen Generierung.
  - [x] **Schritt 6a: Provider-Vertrag ohne Live-API** – validierte Kursdaten, Provider-Schnittstelle, deterministischer Fake-Provider und atomare Übernahme in den Store implementiert und mit sechs Tests sowie Store-Integration geprüft; keine Netzwerkaufrufe.
  - [ ] **Schritt 6b: Echte Provider-Anbindung** – ausgewählten KI-Provider serverseitig anbinden, Zugangsdaten/Freigabe klären und reale Kursgenerierung mit 5-/10-Minuten-Auswahl testen.
- [x] **Schritt 7: Lernmedien und Quizqualität** – beschriftete Bilder, Vorlesestimme, Denkfehler-Quizze und Snack Hop.
  - [x] **Schritt 7a: Lokale Lernmedien** – barrierearme beschriftete SVG-Lernschemata und opt-in Browser-Vorlesestimme ohne KI- oder Media-API implementiert und mit 25 Tests, Render-Check und Build geprüft; hörbarer Browser-E2E-Test bleibt für die Beta offen.
  - [x] **Schritt 7b: Quizqualität und Snack Hop** – Fachfilter, deterministisches Mischen, Fehlerauswertung, Denkfehler-Hinweise sowie Snack Hop mit echtem Countdown, SM-2-Bewertung und Sitzungs-XP implementiert und mit 31 Tests geprüft; persistentes Lerntracking folgt in Schritt 8.
- [x] **Schritt 8: Lernsteuerung automatisieren** – niveauabhängiger Fortschritt, echte Lernzeit, adaptive Wiederholungen und klausurbezogener Lernplan.
  - [x] **Schritt 8a: Lerntracking und adaptive Steuerung** – aktive Sekundenerfassung für Einheiten, Quiz und Snack Hop, Quizversuche, SM-2-Updates und automatischer Fachfortschritt mit manueller Übersteuerung implementiert und mit 37 Tests sowie Store-Integration geprüft.
  - [x] **Schritt 8b: Klausurbezogener Lernplan** – UTC-/werktagsbasierte Planung mit Tageskapazität, Restwarnungen, Vorschau und atomarer Planersetzung implementiert und mit 43 Tests sowie Store-Integration geprüft.
- [ ] **Schritt 9: UI/UX und Android** – Original-Abläufe, barrierearme Zustände, Offline-Nutzung und App-Veröffentlichung.
  - [x] **Schritt 9a: UI/UX und Barrierefreiheit** – Skip-Link, Routentitel, Fokus-/Reduced-Motion-Regeln, accessible Namen und tastaturbedienbare Lernmodus-Tabs implementiert und geprüft; vollständiger WCAG-Audit bleibt für die Beta offen.
  - [x] **Schritt 9b: Offline und PWA** – Service Worker mit API-Bypass, App-Shell-/Asset-Precaching, Offline-Fallback und -Anzeige sowie Browser-Installationsdialog implementiert und mit 49 Tests einschließlich VM-Verhaltenstests geprüft.
  - [ ] **Schritt 9c: Android-Release** – signiertes App-Paket, Release-Prüfung und Store-Veröffentlichung mit externen Konten, Schlüsseln und ausdrücklicher Freigabe.
- [ ] **Schritt 10: Tarife und Familie** – Personalisierung, Kinderprofile, Pro-Abo und gegebenenfalls Enterprise.
  - [x] **Schritt 10a: Lokale Profile und Personalisierung** – Erwachsenen- und Kinderprofile mit getrennten Lernständen, Zielen und Dokumenten-Namespaces, Legacy-kompatiblem Import, Upload-Sperre und Profilverwaltung implementiert; 51 Tests, Store-/Import-Integration, Lint, Build und Loopback-Smoke erfolgreich. Keine Zugriffskontrolle oder Kindersicherung.
  - [x] **Schritt 10b: Tarif- und Berechtigungsvertrag** – Free-/Pro-/Enterprise-Features, Verfügbarkeit und Limits als reiner Vertrag mit transparenter Übersicht implementiert; 56 Tests, Lint, Build und Loopback-Smoke erfolgreich. Kein Checkout, keine echte Freischaltung und keine produktive Autorisierung.
  - [ ] **Schritt 10c: Echte Abrechnung und Enterprise** – Zahlungsanbieter, Abos, Rechnungen, Webhooks, Steuer-/Vertragsprozesse und produktive Freigaben; extern blockiert.
- [ ] **Schritt 11: Qualität und Launch** – Tests, BWL-Fachevaluierung, Sicherheit, Datenschutz, Beta und Dokumentation.
  - [x] **Schritt 11a: Lokale Qualitäts- und Security-Grundlagen** – 63 Tests, relationale Profilimportprüfung, Security-Header, vollständige Loopback-Routenprüfung, Audit mit 0 Befunden sowie Qualitäts-, Threat-Model- und Datenflussdokumentation. Kein externer Security-Audit und keine echten Browser-/Gerätetests.
  - [ ] **Schritt 11b: Fachreview, Beta und Launch** – Prüfprotokolle in `docs/bwl-evaluation.md` und `docs/beta-launch.md` vorbereitet. BWL-Fachevaluierung, Barrierefreiheits-, Browser- und Gerätetests mit echten Nutzenden und Geräten, produktive Integrationen, Beta-Feedback und ausdrückliche Launch-Freigaben bleiben extern blockiert.

## Definition of Done für jeden Schritt

- Der Code ist auf dem bestehenden PR-Branch committed und gepusht.
- `npm run test`, `npm run lint` und `npm run build` sind erfolgreich, soweit für den Schritt relevant.
- Externe Dienste, Zugangsdaten oder Deployments werden nicht stillschweigend vorausgesetzt.
- Der Schritt ist in diesem Dokument abgehakt und im PR beschrieben.
