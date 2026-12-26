# Vollbackup und Wiederherstellung

## Formate

- **Vollbackup Version 2:** `format: "snacklearn-full-backup"` mit dem kompletten `AppState` und einem `documents`-Array. Jedes Dokument enthält Profil-ID, Datei-ID, Name, MIME-Typ, Bytegröße, Originalbytes als Base64, vollständigen extrahierten Text und den ursprünglichen `updatedAt`-Zeitstempel.
- **Metadaten-Backup Version 1:** bisheriges Format mit Profilmetadaten und höchstens Textvorschauen. Der Import bleibt kompatibel und kennzeichnet fehlende Originaldateien und Volltexte weiterhin ausdrücklich.
- **Supabase-JSONB:** bleibt ein separater Metadatenstand ohne IndexedDB-Originale und vollständige Volltexte. Das lokale Vollbackup verändert diesen Cloud-Vertrag nicht.

Aktive und inaktive Profile werden einschließlich ihrer Dokument-Namespaces exportiert. `local` behält dabei die Bestandskompatibilität, andere Profile verwenden ihre jeweilige Profil-ID.

## Export

`createFullBackup` liest jedes benötigte Dokument über `getDocument` aus IndexedDB beziehungsweise dem Memory-Fallback. Der Export bricht mit einer sichtbaren Fehlermeldung ab, wenn:

- ein erwartetes Original oder ein Volltext fehlt,
- die Bytegröße nicht zu den Dateimetadaten passt oder
- eine Datei noch verarbeitet wird. Die Sperre gilt für aktive und inaktive Profile.

Die JSON-Datei ist **nicht verschlüsselt**. Base64 ist nur eine Kodierung und vergrößert Binärdaten um ungefähr ein Drittel. Große Backups benötigen entsprechend viel Arbeitsspeicher und sollten sicher und zugriffsbeschränkt aufbewahrt werden.

## Import

`readBackupKind` erkennt und validiert das Format vor der Bestätigung. Beim Vollbackup prüft `parseFullBackup` unter anderem:

- State- und Profilbeziehungen,
- genau ein Dokument für jede benötigte Datei im richtigen Namespace,
- keine doppelten oder verwaisten Dokumente,
- gültige Base64-Daten und übereinstimmende Bytegrößen,
- Übereinstimmung von Dateiname und Bytegröße zwischen Metadaten und Dokument.

Erst nach der ausdrücklichen Bestätigung schreibt `restoreFullBackup` die Originalbytes und Volltexte mit `saveDocument` in die profilbezogenen Namespaces und erhält `updatedAt`. Danach ersetzt die Oberfläche den Zustand. Ein korruptes Backup wird vor der Bestätigung und vor Schreibzugriffen abgelehnt.

## Grenzen und Schritt 4

- Der Import ersetzt den Zustand, räumt aber noch nicht alle durch den Ersatz verwaisten alten IndexedDB-Datensätze auf. Diese Bereinigung und weitere Konkurrenzfälle sind Teil von Schritt 4.
- Es gibt keine inkrementellen Backups, keine Verschlüsselung und keine automatische externe Ablage.
- Der Nachweis verwendet synthetische Dateien, nicht die späteren eigenen Unterlagen.

## Verification

- `npm run test`: 74 Tests, einschließlich binärer Base64-Roundtrips über Chunk-Grenzen, aktiver und inaktiver Profile, Preview-only-Dateien, fehlender/doppelter/verwaister Dokumente, ungültiger Base64-Daten sowie abweichender Bytegrößen und Metadaten.
- Temporärer `tsx`-Legacy-Integrationstest: bisherige Profil-Namespaces und Metadaten-Import bleiben funktionsfähig.
- Echter Chromium-E2E-Lauf auf `127.0.0.1:3166`: Export mit aktivem und inaktivem Kindprofil, Import in ein leeres Browserprofil, Volltext über die 5.000-Zeichen-Vorschau hinaus, inhaltsgleicher Original-Download in beiden Profilen, Legacy-Import mit zwei sichtbaren fehlenden Dokumenten und Ablehnung eines korrupten Backups vor der Bestätigung. Keine Seitenfehler.
