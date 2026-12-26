# Dokumentenverarbeitung

## Schritt 5a – implementiert

- Drag & Drop und Dateiauswahl über `react-dropzone`.
- Validierung von Dateiendung/MIME-Typ, leeren Dateien und einer Größe von maximal 15 MB.
- PDF-Textextraktion mit `pdfjs-dist` im Legacy-Build. Die Bibliothek und der Worker werden erst bei der Verarbeitung geladen; Turbopack emittiert den Worker als statisches Asset.
- Die PDF-Standardfonts liegen einschließlich ihrer Lizenzdateien unter `public/standard_fonts/`.
- TXT- und Markdown-Dateien werden direkt als Text gelesen.
- Extrahierter Text, Seitenzahl, Verarbeitungsstatus und Fehlermeldungen werden in der Dateiliste angezeigt. Eine Textvorschau ist aufklappbar.
- Jeder Upload erhält sofort eine eigene ID; parallele Verarbeitungen überschreiben sich nicht mehr.

## Schritt 5b – implementiert

- PPTX-Dateien werden mit JSZip gelesen; Folien werden numerisch sortiert und mit `Folie N` überschrieben.
- Der XML-Parser liest ausschließlich `a:t`-Textelemente und deaktiviert externe Entity-Auflösung.
- Standard- und numerische XML-Entities werden sicher dekodiert.
- Das alte binäre PPT-Format wird mit einem klaren Hinweis auf das PPTX-Format abgelehnt.
- Leere Präsentationen und Präsentationen ohne extrahierbaren Text erzeugen einen Fehlerstatus.

## Schritt 5c – implementiert

- Bilder werden mit Tesseract.js und deutschen `best_int`-Sprachdaten lokal per OCR verarbeitet.
- Worker, LSTM-Core-Varianten und Sprachdaten liegen einschließlich Lizenzen unter `public/tesseract/`; zur Laufzeit ist kein OCR-CDN erforderlich.
- PDFs ohne Textlayer werden seitenweise auf eine Canvas gerendert und durch dieselbe OCR-Pipeline verarbeitet. Die Ausgabe enthält `Seite N`-Markierungen.
- Der Fallback wird nur bei `EmptyPdfTextError` ausgelöst; andere PDF-Fehler bleiben Fehler.
- Bild- und PDF-OCR wurden mit lokal erzeugten Testdateien geprüft, einschließlich `HALLO BWL 2026` aus einem bildbasierten PDF.

## Speichergrenze

Der extrahierte Text wird derzeit zusammen mit dem übrigen Zustand im localStorage gespeichert. Pro Datei werden höchstens 100.000 Zeichen persistiert. Kürzungen sind im Datensatz mit `textTruncated: true` gekennzeichnet und in der Oberfläche sichtbar. Die Originaldatei wird nicht dauerhaft gespeichert.

Für große Dokumente und die spätere KI-Verarbeitung sind IndexedDB beziehungsweise ein serverseitiger Objekt-Speicher erforderlich. Dann kann der vollständige Text ohne localStorage-Limit verarbeitet und migriert werden. OCR-Ergebnisse sind wie bei jeder automatischen Texterkennung fehleranfällig und müssen vor der KI-Weiterverarbeitung qualitativ geprüft werden.

## Noch nicht implementiert

- Virenprüfung und serverseitige Upload-Validierung.
- Automatische Generierung von Lerneinheiten, Quizfragen und Wiederholungskarten aus dem Text.
- Dauerhafte Ablage der Originaldateien.

Dateien, die noch nicht verarbeitbare Formate haben, erhalten einen sichtbaren Fehlerstatus statt eines vorgetäuschten Erfolgs.
