# Datenschutz und Datenflüsse

Diese technische Datenflussdokumentation ist **keine rechtlich geprüfte Datenschutzerklärung**. Verantwortlicher, Rechtsgrundlagen, Kontaktwege, Aufbewahrungsfristen und erforderlichenfalls Datenschutz-Folgenabschätzung müssen vor einer öffentlichen Beta geklärt werden.

## Lokale Datenkategorien

| Datenkategorie | Beispiele | Aktueller Speicherort und Lebensdauer |
| --- | --- | --- |
| Profil- und Lernmetadaten | Profilnamen, Fächer, Einheiten, Quizantworten, Fortschritt, Termine, Lernzeiten und Ziele | Zustand/localStorage im jeweiligen Browser; bis zum Löschen durch die Anwendung oder das Leeren der Browserdaten |
| Originaldokumente | PDF, PPTX, DOCX, TXT, Markdown und Bilder | Bei Verfügbarkeit IndexedDB mit profilbezogenem Schlüssel; sonst nur flüchtiger Memory-Fallback für die Browsersitzung |
| Extrahierte Volltexte | OCR- und Parser-Ergebnisse | Zusammen mit dem Original in IndexedDB beziehungsweise flüchtig im Memory-Fallback |
| Textvorschauen | Höchstens 5.000 Zeichen bei neuen Uploads | In den Metadaten und daher auch im JSON-Export |
| JSON-Backups | Vollbackups mit allen Profilmetadaten, Originalbytes als Base64 und vollständigen Volltexten; ältere Metadaten-Backups nur mit Textvorschauen | Unverschlüsselte, vom Nutzenden heruntergeladene Datei; die Anwendung kann deren weitere Speicherung oder Weitergabe nicht kontrollieren |
| Auth-Session | Bei künftiger Supabase-Nutzung Session-Cookies und Benutzer-ID | Noch nicht produktiv konfiguriert; Cookie- und Aufbewahrungsprozess vor Aktivierung prüfen |
| KI-Anfrage und Entwurf | Ausgewähltes Thema, extrahierte Volltexte und generierte Kursinhalte | Volltexte zunächst nur flüchtig in Oberfläche und lokaler Route; generierte Inhalte nach ausdrücklichem Speichern im lokalen Kurszustand. Keine Dokument- oder Secret-Protokollierung |

Das Löschen einer Datei oder eines inaktiven Profils löscht die zugehörigen Dokumentdatensätze über ihren Profil-Namespace. Das Leeren der Browserdaten kann lokale Reste entfernen. Heruntergeladene Exporte und externe Kopien werden dadurch nicht gelöscht.

## Verarbeitungsflüsse

1. **Upload und OCR:** Die ausgewählte Datei wird im Browser mit PDF-/PPTX-/DOCX-Parsern beziehungsweise lokaler Tesseract-OCR verarbeitet. Worker-, Core- und deutsche Sprachdaten werden aus dem eigenen Angebot unter `public/tesseract/`, pdf.js-WASM-Decoder aus `public/pdfjs/wasm/` geladen. Es ist kein Dokument-Upload an einen eigenen Anwendungsserver implementiert.
2. **Lernen und Export:** Quiz, Wiederholungen, Lernpläne und PDF-Erzeugung verwenden den lokalen Zustand. Die PDF-Datei wird erst auf ausdrückliche Nutzeraktion erzeugt und heruntergeladen.
3. **Vorlesestimme:** Die Sprachausgabe ist opt-in und verwendet `speechSynthesis` des Browsers. Je nach Betriebssystem und gewählter Stimme kann die Verarbeitung lokal oder online durch den Browser-/Stimmanbieter erfolgen. Die Oberfläche kennzeichnet lokale und online Stimmen; vor Beta sind die tatsächlichen Anbieterflüsse auf Zielgeräten zu prüfen.
4. **Service Worker:** App-Shell und statische Next-Assets werden für Offline-Nutzung zwischengespeichert. `/api/*` wird ausdrücklich umgangen; State-Antworten werden nicht vom Service Worker zwischengespeichert.
5. **Supabase:** Browser-/Server-Clients, Login und State-API sind vorbereitet. Ohne Konfiguration findet kein produktiver Supabase-Zugriff statt. Bei späterer Aktivierung würden Auth-Daten und der validierte JSONB-Gesamtzustand an das dann konfigurierte Projekt übertragen; IndexedDB-Originale und vollständige Volltexte sind darin nicht enthalten. EU-Region, RLS, Verträge und tatsächliche Flüsse sind noch extern zu prüfen.
6. **KI-Vorbereitung und Zahlungen:** Eine lokale Mistral-Route ist implementiert, aber ohne `SNACKLEARN_LOCAL_AI=true` deaktiviert. Der ausdrücklich aktivierte Demo-Modus führt keine externen Aufrufe aus. Bei einer späteren Live-Konfiguration würden nur nach doppelter Bestätigung Thema und ausgewählte extrahierte Volltexte an Mistral übertragen; Originaldateien blieben lokal und Dokumentnamen würden neutralisiert. Es fand kein echter KI-API-Call statt und es entstanden keine KI-Kosten. Es gibt keinen Zahlungsanbieter-Call. Die ausgeblendete Tarifübersicht übermittelt keine Daten; im Anwendungscode ist keine Analytics- oder Tracking-Komponente integriert.
7. **Vollbackup:** Export und Import laufen lokal im Browser. Die unverschlüsselte JSON-Datei enthält Originalbytes und Volltexte und verlässt das Gerät nur durch eine ausdrückliche Download-/Importaktion der nutzenden Person. Details stehen in `docs/full-backup.md`.

Im statischen Source-Scan wurden keine Analytics-, Telemetry-, PostHog-, Sentry- oder Google-Tag-Manager-Integrationen gefunden. Hosting- und anbieterseitige Logs sind für ein späteres Deployment gesondert zu bewerten.

## Offene Datenschutzpunkte vor öffentlicher Beta

- Verantwortlichen und Kontakt sowie Zwecke und Rechtsgrundlagen je Verarbeitung und die erforderlichen Pflichtinformationen klären.
- Datenschutzerklärung, gegebenenfalls Impressum, Einwilligungs- und Cookie-Prozess rechtlich prüfen; dieses Repository ersetzt keine Rechtsberatung.
- Supabase-Region, Auftragsverarbeitung, Unterauftragnehmer, internationale Datenübermittlungen, Löschfristen und Backup-Zyklen vor Produktivnutzung festlegen.
- Tatsächliche Sprachanbieter und deren Verarbeitung von Lerntexten auf den Zielbrowsern dokumentieren; gegebenenfalls lokale Stimmen bevorzugen oder eine ausdrückliche Einwilligung einholen.
- KI- und Zahlungsanbieter erst nach separater Datenfluss-, Vertrags- und Sicherheitsprüfung aktivieren.
- Betroffenenrechte, Beschwerdeweg, Datenschutzkontakt und einen nachweisbaren Löschprozess für lokale und spätere Cloud-Daten implementieren beziehungsweise dokumentieren.
- Kinderprofile nicht als Kindersicherung oder altersgerechte Datenverarbeitung darstellen; eine etwaige Nutzung durch Kinder erfordert eine eigene rechtliche und technische Prüfung.

Es wurde keine datenschutzrechtliche Prüfung und keine produktive Datenübertragung an Supabase, einen KI-Anbieter, einen Stimmanbieter oder einen Zahlungsanbieter durchgeführt.
