# Snacklearn – Arbeitsschritte

Die Häkchen werden erst gesetzt, wenn der jeweilige Schritt implementiert und geprüft ist. Der aktuelle Stand ist ein lokaler Frontend-Prototyp; produktive Infrastruktur und externe KI-Dienste sind separat auszuweisen.

## Roadmap: Snacklearn voll funktionsfähig

**Ziel:** eine zuverlässig täglich nutzbare Lernwebsite auf macOS – mit eigenen ISA-Inhalten, sicherer Dokumentenverarbeitung, Offline-Nutzung und Backups. Die Grundversion muss ohne KI vollständig funktionieren; Pricing und Enterprise bleiben außen vor.

**Abgeschlossene Basis:** manueller Kernworkflow, eigene Dokumente, Vollbackup/Wiederherstellung, Tab-Konflikte, Offline-Verarbeitung sowie Chromium-/WebKit-Vorprüfungen.

- [x] **1. Upload zuverlässig machen** – nicht erlaubte Endungen, leere und zu große Dateien werden vor Zustand und IndexedDB mit sichtbarer Warnung abgelehnt und nicht aufgelistet; alte reine Ablehnungsmetadaten werden entfernt. Gültige Dateien aus gemischten Stapeln bleiben nutzbar, echte Verarbeitungsfehler erlaubter Formate bleiben sichtbar. 91 Tests, Typecheck, Lint, Build, Audit sowie Chromium-/WebKit-Ablehnungstests erfolgreich; gültiger Blob-Speichertest für echtes Safari bleibt in Schritt 2.
- [ ] **2. Mac-Alltag ohne Terminal-Hürde** – `start-macos.command` ist implementiert und hat den Loopback-Test für Build/Start, erneutes Öffnen ohne zweiten Build und sauberes Stoppen bestanden; 92 Tests, Typecheck, Lint, Build und Audit sind erfolgreich. Offen bleiben der tatsächliche zsh-Doppelklick sowie Safari-/Chrome-Installation, Offline-Start, hörbares Audio, Tastatur, Darstellung und Backup-Erinnerung auf dem echten Mac. Erledigt, wenn `docs/macos-testing.md` erfolgreich ausgefüllt ist.
- [ ] **3. ISA-Kurs inhaltlich aufbauen** – Fach „International Standards of Auditing“ anlegen, die 21 ausgewählten Unterlagen zuordnen, OCR und Inhalte fachlich prüfen und einen zusammenhängenden manuellen Lernpfad mit Einheiten, Quiz und Wiederholungen erstellen.
  - [x] **3a. Sichere private Kurspakete** – validierte JSON-Kurse unter **Fächer** importieren und ausgewählte Fächer lokal exportieren; Konfliktabbruch ohne Datenänderung, optionale Quizfragen/Karten, gemeldete Dateizuordnung und Export ohne Originaldateien, Volltexte oder Lernfortschritt. 112 Tests sowie zwölf synthetische Chromium-Prüfpunkte erfolgreich; keine ISA-Inhalte verwendet oder veröffentlicht.
  - [ ] **3b. Private ISA-Inhalte und Fachreview** – Entsprechend der Nutzerentscheidung bleiben Originaldateien, Textauszüge und abgeleitete ISA-Lerninhalte aus dem öffentlichen Repository ausgeschlossen. Die Auswahl von bis zu 21 Dokumenten, Volltextprüfung, ausdrückliche Übertragungsbestätigung und bearbeitbare Vorschau sind in 5a vorbereitet. Offen: tatsächliche private ISA-Inhalte manuell oder nach separat freigegebenem Live-Test erstellen, alle 21 ausgewählten Dateien zuordnen sowie OCR, Inhalte, Quiz und Lernpfad fachlich prüfen.
- [x] **4. Lernverwaltung vervollständigen** – Einheiten, Fragen, Karten und Dateien sind über **Lernen → Verwalten** beziehungsweise den Upload-Bereich such-, filter-, korrigier- und löschbar; Duplikate werden gemeldet und verknüpfte Fächer vor dem Löschen geschützt. Lernzeit und manuelle Termine bleiben erhalten, eindeutig verknüpfte Plantermine werden beim Löschen bereinigt. 100 Tests, Typecheck, Lint, Build, Audit und 19 Chromium-Prüfpunkte erfolgreich. Generierte Pläne sind Momentaufnahmen und werden nach Korrekturen bei Bedarf neu erstellt.
- [ ] **5. Optionale KI-Generierung mit Kontrolle** – serverseitige Provider-Anbindung, Dokument- und Dauer-Auswahl, Entwurf mit Vorschau und Bearbeitung vor dem Speichern, Kosten-/Nutzungslimits, Datenschutz und manueller Fallback. Erledigt erst nach echtem Provider-Test mit gemessenen Kosten; für die Grundversion optional.
  - [x] **5a. Lokale Mistral-Vorbereitung** – bis zu 21 Dokumente, Volltextprüfung, doppelte Einwilligung, Loopback-/Origin-Schutz, serverseitiger Adapter, Token-/Anfragen-/optionale USD-Limits und bearbeitbare Vorschau mit atomarem Speichern. 121 Tests, acht synthetische Chromium-Prüfpunkte sowie 503/403-Schutztests erfolgreich; keine echten API-Aufrufe oder KI-Kosten.
  - [ ] **5b. Echter Provider-Test und Freigabe** – API-Schlüssel, exaktes Modell und aktuelle Preise nach ausdrücklicher Freigabe lokal konfigurieren; kleinen synthetischen Live-Test mit gemessener Token-Nutzung und USD-Kosten durchführen sowie Datenschutz, Verträge und fachliche Qualität prüfen. Erst danach separat über private ISA-Volltexte entscheiden.
- [x] **6. Betriebsart und Freundeszugang entscheiden** – Nutzerentscheidung in dieser Sitzung: **lokale Installation** mit Klick-Starter und optional vorbereiteter Mistral-Anbindung. Kein produktives Hosting, keine produktive Supabase-Instanz und keine zentralen Freundeskonten. Private Kurspakete können manuell ausgetauscht werden; Vollbackups mit Originaldateien und Volltexten bleiben sensible Daten. Ein späterer Hosting-Wunsch erfordert eine neue Entscheidung und separate Freigaben.
- [ ] **7. Release-Qualität und geschlossene Beta** – echte Geräte-, VoiceOver-/Tastatur-, Security-, Datenschutz-, Performance-, Update- und Wiederherstellungstests sowie Fehlermonitoring. Danach geschlossene Freundes-Beta; erst nach behobenen kritischen Befunden und ausdrücklicher Freigabe veröffentlichen.

## Bisheriger Projektverlauf

Historisch offene Punkte sind durch die aktuelle Roadmap oben ersetzt und keine zusätzlichen Arbeitspakete.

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
