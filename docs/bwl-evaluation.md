# BWL-Fachevaluierung

## Status

**Noch nicht fachlich freigegeben.** Die bisherigen Tests prüfen Datenverträge, Algorithmen und die Geometrie des Break-even-Diagramms. Sie belegen keine inhaltliche Richtigkeit, Didaktik oder Prüfungsnähe der BWL-Inhalte. Ein Review durch eine fachlich qualifizierte Person steht aus.

## ISA-Kursumfang – Nutzerentscheidung, kein Fachreview

Für den Kurs **International Standards of Auditing** sind nach der Nutzerentscheidung **21 der 24 bereitgestellten Dateien** maßgeblich:

- `3_Exam_jan_2026 v1 correction.pdf` und `4_Exam_jan_2026 v2 correction.pdf` enthalten Microeconomics und gehören nicht zum ISA-Kurs.
- Die beiden „new audit report“-PPTX-Dateien haben identische extrahierte Texte; ausschließlich die 2023-Version ist maßgeblich.
- Die übrigen elf PPTX-, sechs PDF- und vier DOCX-Dateien bilden den vorgesehenen Kursumfang. Die Originaldateien werden nicht gelöscht oder verändert.

Diese Abgrenzung klärt nur den Kursumfang. Inhaltliche Richtigkeit, Didaktik, OCR-Qualität und Lernschemata bleiben Teil des offenen Fachreviews in Roadmap 6.

## Zu prüfender Bestand

- lokale Schemata zu Lernkreislauf, Materialfluss, Marketing-Mix und Break-even in `UnitDiagram`
- automatische Schema-Auswahl über Titel und Inhalt in `inferDiagramKind`
- Standardfächer, manuell erstellte Lerneinheiten und Quizfragen
- Fortschrittslogik aus 50 % Einheitenabschluss, 30 % Quizleistung und 20 % Kartenstärke
- SM-2-Wiederholungen, Snack Hop und klausurbezogene Planung als lernpsychologische beziehungsweise didaktische Annahmen
- deterministische Fake-Kurse ausschließlich als technische Testdaten, nicht als valide BWL-Lerninhalte

Eine spätere echte KI-Generierung benötigt eine eigene fachliche Freigabe pro Inhaltstyp und darf nicht durch dieses Protokoll vorab abgedeckt werden.

## Konkrete Prüffälle

| Fall | Fachliche Erwartung als Prüfgrundlage | Zu prüfende Umsetzung | Ergebnis |
| --- | --- | --- | --- |
| Break-even-Grundprinzip | Die Gewinnschwelle liegt dort, wo Erlöse und Gesamtkosten gleich hoch sind; bei linearen Annahmen liegt darunter ein Verlust und darüber ein Gewinn. | Schnittpunkt, Verlust-/Gewinnbereich, Fixkostenverlauf, Achsen und Bildunterschrift | Offen |
| Numerisches Break-even-Beispiel | Vorgeschlagenes Zusatzbeispiel: 10.000 Euro Fixkosten, 50 Euro Preis und 30 Euro variable Stückkosten ergeben 20 Euro Deckungsbeitrag und 500 Stück Gewinnschwelle bei je 25.000 Euro Erlösen und Gesamtkosten. | Das Beispiel ist derzeit nicht als Lerneinheit vorhanden; vor Verwendung rechnerisch und didaktisch reviewen | Offen |
| Deckungsbeitrag | Erlös minus variable Kosten; der Deckungsbeitrag dient zunächst der Deckung der Fixkosten und ist nicht mit dem Gewinn gleichzusetzen. | Begriffe, Quizfragen, Denkfehler-Feedback und die derzeit automatische Break-even-Schema-Zuordnung für „Deckungsbeitrag“ | Offen |
| Marketing-Mix | Das 4P-Modell umfasst Product, Price, Place und Promotion; die deutschen Erläuterungen müssen zum jeweiligen Lehrkonzept passen. | Vier SVG-Boxen, Begrifflichkeiten und automatische Marketing-Zuordnung | Offen |
| Materialfluss | Die vereinfachte Kette Bedarf, Bestellung, Wareneingang und Verbrauch darf nicht als vollständiger Prozess mit Lager-, Transport-, Qualitäts- oder Entsorgungsprozessen missverstanden werden. | SVG-Kette, Bildunterschrift und automatische Material-Zuordnung | Offen |
| Lernkreislauf und Wiederholung | Aktives Abrufen und verteilte Wiederholung sollen verständlich sein; Intervalle können je nach Antwort und SM-2-Zustand auch sinken. | Formulierung „Abstände vergrößern“, SM-2-Feedback und Lernpläne | Offen |
| Fortschritt und Bewertung | Die Fortschritts-Skala von 1 bis 10 muss als Näherung erkennbar sein und darf nicht als validierte Kompetenz- oder Notenprognose wirken. | 50/30/20-Gewichtung, manuelle Übersteuerung, Dashboard-Text und Quizinterpretation | Offen |

## Review-Verfahren

1. Die prüfende Person erhält eine reproduzierbare Version und eine Liste der tatsächlich verwendeten Lerneinheiten; Fake-Daten werden als solche gekennzeichnet.
2. Jeder Prüffall wird mit „bestanden“, „Korrektur erforderlich“ oder „nicht anwendbar“ bewertet. Bei Korrekturen werden Stelle, erwartete Aussage und Schweregrad festgehalten.
3. Zusätzlich prüft die Person Zielgruppe, Vorkenntnisse, Sprache, Aufgabenstufe, Denkfehler-Feedback und ob die 5-/10-Minuten-Zuschnitte fachlich sinnvoll sind.
4. Korrekturen werden mit Tests und einem neuen, versionierten Review-Eintrag versehen. Technische Tests allein können eine fachliche Beanstandung nicht aufheben.
5. Erst eine dokumentierte Zustimmung der fachlich verantwortlichen Person erlaubt die Bezeichnung „BWL-fachlich geprüft“.

## Review-Protokoll

| Feld | Eintragung |
| --- | --- |
| Anwendungsversion / Commit | Offen |
| Fachlich prüfende Person und Qualifikation | Offen |
| Review-Datum | Offen |
| Zielgruppe und Kurskontext | Offen |
| Anzahl geprüfter Einheiten und Quizfragen | Offen |
| Offene kritische inhaltliche Befunde | Offen |
| Ergebnis und Auflagen | Offen |
| Erneutes Review nach Korrekturen | Offen |

Bis diese Felder ausgefüllt und die Befunde abgearbeitet sind, bleibt Schritt 11b offen.
