# Dokumentenverarbeitung

## Schritt 5a – implementiert

- Drag & Drop und Dateiauswahl über `react-dropzone`.
- Validierung der Dateiendung gegen eine Whitelist (PDF, PPTX, DOCX, TXT, MD, PNG, JPG, JPEG und WEBP), leerer Dateien und einer Größe von maximal 15 MB. Ein MIME-Typ allein öffnet keine Datei mit nicht erlaubter Endung. Ungültige Dateien werden vor Zustand und IndexedDB mit einem sichtbaren `role="alert"` abgelehnt und nicht in der Upload-Liste gespeichert; gültige Dateien aus gemischten Stapeln werden weiter verarbeitet.
- PDF-Textextraktion mit `pdfjs-dist` im Legacy-Build. Die Bibliothek und der Worker werden erst bei der Verarbeitung geladen; Turbopack emittiert den Worker als statisches Asset.
- Die PDF-Standardfonts liegen einschließlich ihrer Lizenzdateien unter `public/standard_fonts/`.
- Die pdf.js-WASM-Decoder für JBIG2, JPX und weitere PDF-Bildformate liegen einschließlich Lizenzen unter `public/pdfjs/wasm/` und werden über `wasmUrl` auch im OCR-Fallback geladen. Dadurch rendern JBIG2-Scans nicht mehr als leere Seiten.
- TXT- und Markdown-Dateien werden direkt als Text gelesen.
- Extrahierter Text, Seitenzahl, Verarbeitungsstatus und Fehlermeldungen werden in der Dateiliste angezeigt. Eine Textvorschau ist aufklappbar.
- Jeder Upload erhält sofort eine eigene ID; parallele Verarbeitungen überschreiben sich nicht mehr.

## Schritt 5b – implementiert

- PPTX-Dateien werden mit JSZip gelesen; Folien werden numerisch sortiert und mit `Folie N` überschrieben.
- Der XML-Parser liest ausschließlich `a:t`-Textelemente und deaktiviert externe Entity-Auflösung.
- Standard- und numerische XML-Entities werden sicher dekodiert.
- Das alte binäre PPT-Format wird mit einem klaren Hinweis auf das PPTX-Format abgelehnt.
- Leere Präsentationen und Präsentationen ohne extrahierbaren Text erzeugen einen Fehlerstatus.
- Numerische Textwerte und Satzzeichen bleiben durch `parseTagValue: false` und `trimValues: false` erhalten, beispielsweise `12.` statt der Zahl `12`.

## DOCX – implementiert

- DOCX-Dateien werden mit JSZip gelesen; `word/document.xml` wird mit dem vorhandenen XML-Parser verarbeitet.
- Absätze, Text-Runs, Zeilenumbrüche und Tabellenzellen werden in Dokumentreihenfolge ausgegeben. Fehlende Hauptdokumente und Dokumente ohne Text erzeugen einen sichtbaren Fehlerstatus.
- `parseTagValue: false` verhindert die Umwandlung von Text wie `12.` in eine Zahl; `trimValues: false` erhält Leerzeichen zwischen aufeinanderfolgenden Runs.

## Schritt 5c – implementiert

- Bilder werden mit Tesseract.js und deutschen `best_int`-Sprachdaten lokal per OCR verarbeitet.
- Worker, LSTM-Core-Varianten und Sprachdaten liegen einschließlich Lizenzen unter `public/tesseract/`; zur Laufzeit ist kein OCR-CDN erforderlich.
- PDFs ohne Textlayer werden seitenweise auf eine Canvas gerendert und durch dieselbe OCR-Pipeline verarbeitet. Die Ausgabe enthält `Seite N`-Markierungen.
- Der Fallback wird nur bei `EmptyPdfTextError` ausgelöst; andere PDF-Fehler bleiben Fehler.
- Bild- und PDF-OCR wurden mit lokal erzeugten Testdateien geprüft, einschließlich `HALLO BWL 2026` aus einem bildbasierten PDF.

## Schritt 5d – dauerhafte lokale Dokumentenablage

- Originaldatei und ungekürzter extrahierter Text werden in der IndexedDB-Datenbank `snacklearn-documents` im Object Store `documents` gespeichert. Das Speichern wird erst nach dem Transaktions-Commit als erfolgreich gemeldet. Seit Schritt 10a sind die Schlüssel profilbezogen: `local` behält den bisherigen rohen Datei-Schlüssel, andere Profile verwenden `<profil-id>:<datei-id>`. Details stehen in `docs/profiles.md`.
- Zustand/localStorage enthält nur noch die Dateimetadaten und eine Vorschau von höchstens 5.000 Zeichen. `textTruncated` kennzeichnet bei neuen Uploads diese gekürzte Vorschau, nicht einen Verlust im Dokumentenspeicher.
- `textStorage` unterscheidet `indexeddb`, `memory` und `localStorage`; `originalFileAvailable` kennzeichnet verfügbare Originaldateien. Volltext und Original können aus der Dateiliste geladen werden, der Volltext zusätzlich als TXT exportiert werden.
- Das Entfernen einer Datei löscht auch ihren Dokumentdatensatz. Wird eine Datei während der Verarbeitung entfernt, wird ein möglicherweise bereits gespeicherter Datensatz wieder gelöscht.
- Wenn IndexedDB nicht verfügbar ist, dient ein Arbeitsspeicher nur als sitzungsbezogener Fallback. Die Oberfläche warnt sichtbar; dieser Fallback ist nicht dauerhaft. Andere Speicherfehler erzeugen einen Fehlerstatus statt eines vorgetäuschten Erfolgs.
- Die bisherige Grenze von 100.000 Zeichen wurde aus der Verarbeitung entfernt. Ein Langtext-Test mit 135.999 Zeichen und ein IndexedDB-Test mit 190.000 Zeichen bestätigen die ungekürzte Ablage. Das Upload-Limit von 15 MB und das browserabhängige IndexedDB-Kontingent bleiben bestehen.

## Verifikation mit eigenen ISA-Dateien

- Alle 24 bereitgestellten Dateien (12 PPTX, 8 PDF, 4 DOCX) werden im produktiven Chromium-Lauf gemeinsam verarbeitet; Original-Hashes, Volltexte, Reload-Persistenz und Vollbackup werden abgeglichen.
- Der sechsseitige JBIG2-Isuzu-Scan liefert nach der WASM-Korrektur 9.756 OCR-Zeichen; der 36-seitige KPR-Scan liefert 48.356 Zeichen mit zwei Tesseract-Warnungen zu winzigen Zeilen.
- Die vier DOCX-Dateien werden mit ihren Absätzen, Tabellen, Run-Leerzeichen und numerischen Satzzeichen gelesen. Wiederherstellung, Original-/TXT-Download und ein manueller Lernworkflow mit einer eigenen DOCX-Unterlage sind erfolgreich.
- Der Kursumfang ist entschieden: Zwei Microeconomics-Prüfungs-PDFs und die ältere der zwei textidentischen „new audit report“-PPTX-Dateien sind nicht maßgeblich; die 2023-Version bleibt. Somit sind 21 Dateien für den ISA-Kurs vorgesehen, ohne die Originaldateien zu verändern. Das vollständige Fachreview bleibt offen.

## Export, Import und Cloud-Grenze

Das versionierte **Vollbackup Version 2** enthält alle Profilmetadaten, Originaldateien als Base64 und vollständige Volltexte. Der Import validiert Dokumentvollständigkeit, Namespaces, Bytegrößen und Metadaten vor der Bestätigung. Ältere Metadaten-Backups Version 1 bleiben importierbar; dabei werden vorhandene Dokumentdatensätze über ihre Profil- und Datei-IDs wieder verknüpft und fehlende als `localStorage`-Vorschau ohne Original gekennzeichnet. Der Supabase-JSONB-Gesamtzustand bleibt dagegen ohne IndexedDB-Blobs und vollständige Volltexte. Details und Grenzen stehen in `docs/full-backup.md`.

Ältere localStorage-Einträge ohne `textStorage` bleiben als Bestanddaten lesbar, werden aber nicht automatisch als vollständiger IndexedDB-Volltext ausgegeben. Für Originaldatei und vollen Text müssen sie erneut hochgeladen werden. Die geräteübergreifende Migration in einen serverseitigen Objekt-Speicher ist weiter offen.

OCR-Ergebnisse sind wie bei jeder automatischen Texterkennung fehleranfällig und müssen vor der KI-Weiterverarbeitung qualitativ geprüft werden.

## Noch nicht implementiert

- Virenprüfung und serverseitige Upload-Validierung.
- Automatische Generierung von Lerneinheiten, Quizfragen und Wiederholungskarten aus dem Text.
- Serverseitiger Objekt-Speicher und Cloud-Synchronisation.

Dateien mit nicht erlaubten Formaten, leere Dateien und Überschreitungen des Größenlimits werden nicht als Upload angenommen. Reine Ablehnungsmetadaten aus früheren Versionen werden beim Öffnen der Upload-Seite entfernt. Verarbeitungsfehler bei grundsätzlich erlaubten Formaten, beispielsweise ein defektes PDF, bleiben dagegen als sichtbarer Fehlerstatus erhalten.
