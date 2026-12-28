# Beta und Launch

## Aktueller Status

Snacklearn ist ein lokaler Frontend-Prototyp mit vorbereiteten, nicht produktiv verifizierten Integrationen. **Es findet keine öffentliche Beta und kein produktives Deployment statt.** Dieser Plan definiert erforderliche Freigaben; er ist keine durchgeführte Beta und keine Launch-Genehmigung.

## Verbindliche Eingangskriterien

Vor dem Start einer externen Beta müssen alle für den jeweiligen Funktionsumfang relevanten Punkte erledigt und mit Version, verantwortlicher Person und Datum dokumentiert sein:

- [ ] Schritt 4c: produktives EU-Supabase, entfernte Migration, Seitenautorisierung, RLS- und Auth-Integrationstests.
- [ ] Schritt 5b, falls KI beworben oder angeboten wird: echter Provider, serverseitige Secrets, gemessene Kostenkontrolle und fachlich geprüfte Ergebnisse; die lokale Route nicht unverändert öffentlich bereitstellen.
- [ ] Schritt 9c, falls eine Android-App angeboten wird: signiertes Release, Geräteprotokoll und Store-Freigaben.
- [ ] Schritt 10c, falls Pro oder Enterprise verkauft wird: echte Abrechnung, Webhooks, Rechnungen, Verträge und serverseitige Berechtigungen.
- [ ] BWL-Fachreview gemäß `docs/bwl-evaluation.md` ohne offene kritische inhaltliche Befunde.
- [ ] Security-Review der offenen Risiken aus `docs/security.md`, einschließlich Parser-Limits, CSP-Entscheidung, Rate Limits, HSTS und Missbrauchsfällen.
- [ ] Datenschutz- und Rechtsprüfung gemäß `docs/privacy.md`, einschließlich Verantwortlichem, Pflichtinformationen, Verträgen, Sprachanbietern und Löschprozess.
- [ ] Backup-, Wiederherstellungs-, Monitoring-, Support-, Incident- und Rollback-Prozess mit nachweisbarem Test.
- [ ] Schriftliche Beta-Freigabe durch die verantwortliche Person mit klar definiertem Funktionsumfang.

Nicht angebotene Funktionen dürfen nicht stillschweigend als vorhanden dargestellt werden. Ihre Nichtverfügbarkeit muss in Beta-Text und Onboarding eindeutig sein.

## Browser-, Geräte- und Barrierefreiheitstests

Vor der Beta und nach jeder relevanten Änderung sind mindestens die tatsächlich unterstützten Browser und Geräte zu testen. Die Support-Matrix muss vor Testbeginn festgelegt werden; bislang ist keine verbindlich zugesichert.

| Prüffeld | Erforderlicher Nachweis | Status |
| --- | --- | --- |
| Desktop-Browser | macOS mit Safari und Chrome; konkrete Versionen im `docs/macos-testing.md` | WebKit-/Chromium-Vorprüfung bestanden; echte Mac-Nachweise offen |
| Mobile Browser | Android/Chrome und iOS/Safari, sofern unterstützt; Upload, OCR, Navigation und Speicherverhalten | Offen |
| Tastatur | Alle Abläufe ohne Maus, sichtbarer Fokus, keine Tastaturfallen, Lern-Tabs mit Pfeiltasten/Home/End | Offen |
| Screenreader | NVDA oder JAWS, VoiceOver und TalkBack entsprechend der Support-Matrix; Namen, Rollen, Zustände und Live-Regionen | Offen |
| Zoom und Darstellung | 200 % und 400 % Zoom, kleine Displays, Orientierung, Kontraste und reduzierte Bewegung | Offen |
| Sprachausgabe | Hörbarer Start, Pause, Weiter, Stopp, Tempo, Stimmenwechsel und Verhalten bei ausgeblendetem Tab | Offen |
| Offline und PWA | Erster Online-Besuch, Installation, Offline-Start, fehlende Chunks, Update und Rückkehr online | Offen |
| Profile und Daten | Wechsel, getrennte Dokumente, Import/Export, Löschung und Verhalten bei mehreren Tabs | Offen |
| Fehlerfälle | Ungültige/große Dokumente, OCR-Fehler, fehlende IndexedDB, abgelaufene Session und Netzwerkabbruch | Offen |

Statische Marker, Unit-Tests und HTTP-Smoke-Tests ersetzen diese Nachweise nicht.

## Geschlossene Beta

1. Eine kleine, ausdrücklich eingeladene Testgruppe und der unterstützte Funktionsumfang werden vorab festgelegt.
2. Teilnehmende erhalten ausdrücklich den Prototypstatus, die Exportgrenzen und einen Kontakt für Feedback. Sensible Originaldokumente sollen nicht ungefragt in Feedback oder Screenshots übernommen werden.
3. Feedback wird nach inhaltlicher Richtigkeit, Lernwirkung, Bedienbarkeit, Barrierefreiheit, Datenschutz, Stabilität und Performance kategorisiert.
4. Vor dem Start werden Zielwerte und Abbruchkriterien festgelegt, etwa maximale akzeptable Zahl kritischer Fehler und erforderliche Aufgaben-Erfolgsraten. Nachträglich dürfen diese Kriterien nicht aufgeweicht werden.
5. Kritische Datenverluste, Sicherheitsvorfälle oder fachlich falsche Kerninhalte führen zum Stoppen der Beta und zu einem dokumentierten Incident-Prozess.

## Exit- und Launch-Kriterien

- [ ] Alle kritischen Sicherheits-, Datenschutz-, Datenverlust- und BWL-Korrekturfälle sind behoben und nachgeprüft.
- [ ] Hohe Befunde sind behoben und nachgeprüft; mittlere Befunde sind behoben oder von der verantwortlichen Person ausdrücklich mit Begründung und Frist akzeptiert.
- [ ] Die vorab definierten Beta-Zielwerte sind erreicht; Abweichungen sind dokumentiert und bewertet.
- [ ] Die Support-Matrix und bekannte Einschränkungen entsprechen dem tatsächlichen Testnachweis.
- [ ] Produktive Integrationen haben eigene erfolgreiche Integrationstests und Kosten-/Missbrauchskontrollen.
- [ ] Deployment, Datenbankmigrationen, Store-Upload und Veröffentlichungen haben jeweils eine separate ausdrückliche Freigabe.
- [ ] Rollback, Support und Kommunikation für den Launch sind getestet und Verantwortliche benannt.

## Freigabe-Protokoll

| Entscheidung | Version / Commit | Verantwortlich | Datum | Ergebnis und Auflagen |
| --- | --- | --- | --- | --- |
| Fachreview | Offen | Offen | Offen | Offen |
| Security und Datenschutz | Offen | Offen | Offen | Offen |
| Browser-/Gerätetests | Offen | Offen | Offen | Offen |
| Beta-Start | Offen | Offen | Offen | Offen |
| Beta-Auswertung | Offen | Offen | Offen | Offen |
| Produktiv-Launch | Offen | Offen | Offen | Offen |

Bis zur ausgefüllten und ausdrücklich erteilten Launch-Freigabe bleibt Schritt 11b offen.
