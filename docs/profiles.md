# Lokale Lernprofile

## Datenmodell

`AppState` enthält weiterhin die Daten des aktiven Profils auf oberster Ebene. Zusätzlich geben `profiles` die Profilmetadaten und `activeProfileId` das aktive Profil an. `profileData` enthält Momentaufnahmen ausschließlich inaktiver Profile.

Beim Profilwechsel speichert der Store den aktuellen Stand unter der bisherigen Profil-ID und lädt den Zielstand. Dadurch wirken alle vorhandenen Aktionen für Fächer, Einheiten, Quizze, Wiederholungen, Termine, Sitzungen, Uploads und Ziele nur auf das aktive Profil. Neue Profile starten mit leeren Lernaktivitäten, den Standardfächern und eigenen Zielen.

Das bisherige Profil hat die feste ID `local`. Fehlende Profilfelder aus älteren Exporten oder Persistenzständen werden beim Import beziehungsweise durch die Standardwerte des Stores ergänzt. So bleiben bestehende lokale Daten lesbar.

## Dokumente und Export

Originaldateien und Volltexte verwenden profilbezogene IndexedDB-Schlüssel. Für `local` bleibt der bisherige rohe Datei-Schlüssel erhalten; andere Profile verwenden `<profil-id>:<datei-id>`.

- Upload, Volltextanzeige, Original-Download und Löschen verwenden die Profil-ID des aktiven Profils.
- Der JSON-Import prüft Dokumente für das aktive Profil und jeden inaktiven Profilstand mit dem jeweiligen Namespace. Neue Profilstände müssen außerdem eindeutige Profil-IDs, ein vorhandenes aktives Profil und genau die zugehörigen inaktiven Snapshots enthalten; inkonsistente Beziehungen werden abgelehnt.
- Das Löschen eines inaktiven Profils löscht auch dessen gespeicherte Originaldateien und Volltexte.
- Vollbackups Version 2 enthalten Originaldateien und vollständige Volltexte für aktive und inaktive Profile. Ältere Metadaten-Exporte Version 1 enthalten weiterhin nur Metadaten und Textvorschauen. Details stehen in `docs/full-backup.md`.

Während eine Datei verarbeitet wird, sind Profilwechsel, das Anlegen oder Löschen von Profilen sowie Backup-Export und -Import gesperrt. Dasselbe gilt während einer asynchronen Profillöschung und bei einem ungelösten Tab-Konflikt. Die Löschung sichert vorhandene Dokumentdatensätze vor dem Löschen und stellt sie wieder her, falls währenddessen ein Konflikt auftritt. Asynchrone Upload-Ergebnisse prüfen zusätzlich Profil-ID, Dateizuordnung und Konfliktstatus, bevor sie gespeichert werden. Bei Dokument-Konflikten ist das Behalten der eigenen Version gesperrt, damit keine veralteten Metadaten mit veränderten Originaldateien verknüpft werden.

## Grenzen

Profile sind eine lokale funktionale Trennung, keine Zugriffskontrolle: Wer Zugriff auf dasselbe Browserprofil hat, kann grundsätzlich zwischen den Profilen wechseln. Ein Kinderprofil ist keine Altersprüfung, kein Jugendschutzfilter und keine Kindersicherung. Profile sind auch keine getrennten Cloud-Benutzerkonten; eine spätere Supabase-Synchronisation muss ihren Daten- und Berechtigungsumfang ausdrücklich festlegen.

Echte Zahlungen, Abos und Enterprise-Verträge sind nicht Bestandteil dieses Schritts.

## Verification

- `npm run test` bei Abschluss von Schritt 10a: 51 Tests, einschließlich Profil-Codec und Dokumenten-Namespaces. Der aktuelle Gesamtstand ist in `docs/quality-assurance.md` dokumentiert.
- `npx tsc --noEmit`, `npm run lint` und `npm run build`: erfolgreich.
- Temporärer `tsx`-Integrationstest am echten Store: Legacy-Standardprofil, getrennte Sitzungen/Dateien/Ziele, Persistenz, Upload-Sperre, Schutz des aktiven Profils und Dokumentlöschung erfolgreich.
- Temporärer `tsx`-Importtest: aktive und inaktive Dokument-Namespaces werden getrennt wieder verknüpft; ein fehlendes Kinddokument verändert nicht das lokale Dokument.
- Loopback-Smoke-Test: `/` und `/einstellungen` mit HTTP 200; Profilauswahl und Profilverwaltung im gerenderten HTML nachgewiesen.
- Chromium-Läufe auf den Ports 3170 und 3171: Profilübersicht und Upload-Sperre bei Tab-Konflikten, Dokument-Konfliktsperre sowie tatsächliche Dokumentlöschung bei der Profillöschung; der `tsx`-Store-Test prüfte zusätzlich die Wiederherstellung nach einem Löschkonflikt.
- Keine Prüfung mit eigenen Nutzerdateien, Screenreadern oder einem produktiven Supabase-Projekt. Synthetische Chromium-Profil- und Backup-Tests sind in `docs/full-backup.md` dokumentiert.
