# Sicherheit: entwicklerseitiges Threat Model

Dieses Dokument ist eine strukturierte Bestandsaufnahme, kein externer Security-Audit und keine Zertifizierung.

## Schutzgüter und Vertrauensgrenzen

Zu schützen sind Lernstände, hochgeladene Unterlagen, extrahierte Texte, Auth-Sessions und später Abrechnungs-/Enterprise-Daten. Vertrauensgrenzen bestehen zwischen Browser und Next.js-Server, zwischen Server und Supabase, zwischen lokalen Profilen desselben Browserkontos sowie zwischen der Anwendung und künftig externen KI-, Sprach- und Zahlungsanbietern.

Lokale Lernprofile sind **keine Sicherheitsgrenze gegen andere Personen mit Zugriff auf dasselbe Browserprofil**.

## Vorhandene Maßnahmen

| Bereich | Umgesetzter Stand |
| --- | --- |
| Browser-Header | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` und eine Permissions-Policy ohne Kamera, Mikrofon, Geolocation, Payment und USB |
| State-API | Authentifizierungsprüfung, validierter State-Codec, 1.000.000-Byte-Ablehnungsgrenze und `Cache-Control: no-store, max-age=0`; ohne Konfiguration HTTP 503 |
| Lokale KI-Route | Nur mit `SNACKLEARN_LOCAL_AI=true`, Loopback-Host und passender Origin; Datenschutz-/Kostenbestätigung, 3.000.000-Byte-Limit, drei Generierungen pro 24 Stunden, strikte Ergebnisvalidierung und No-Store. Live-Provider und Hosting-Authentifizierung sind nicht produktiv getestet |
| Service Worker | Expliziter Bypass für `/api/*`, keine undifferenzierte Antwort-Zwischenspeicherung, aktuelle Service-Worker-Updates durch `no-cache/no-store` und eine eigene CSP mit ausschließlich Same-Origin-Skripten und -Verbindungen |
| Imports | Versionierung und strukturelle Validierung; neue Profilstände benötigen eindeutige IDs, ein vorhandenes aktives Profil und genau die zugehörigen inaktiven Snapshots |
| Uploads | Dateigrößenlimit 15 MB, akzeptierte Dokumentgruppen und ausschließlich lokale Verarbeitung; Originaldateien liegen nicht im öffentlichen `public/`-Verzeichnis |
| Rendering | Keine Vorkommen von `dangerouslySetInnerHTML`, `eval`, `new Function` oder `document.write` in der statischen Prüfung von `src/` |
| Abhängigkeiten | `npm audit --audit-level=high` mit 0 gemeldeten bekannten Schwachstellen beim letzten Lauf |
| Supabase-Vorbereitung | Serverseitige `auth.getUser()`-Prüfung, benutzerbezogener Repository-Zugriff und RLS-Migration; produktiv nicht verbunden oder verifiziert |

Die Header wurden zusätzlich über einen echten Loopback-Next.js-Server geprüft. Details und Grenzen stehen in `docs/quality-assurance.md`.

## Offene Risiken und erforderliche Maßnahmen

| Risiko | Aktueller Stand | Vor Produktivbeta erforderlich |
| --- | --- | --- |
| Nicht vertrauenswürdige PDF-, PPTX-, DOCX-, Bild- und OCR-Eingaben | Parser verarbeiten komplexe Formate; 15-MB-Limit, aber keine seiten-/zeitbasierten Verarbeitungslimits | Parser aktuell halten, Seiten-/Zeitlimits und Abbruchpfade testen, externe Security-Prüfung |
| XSS und Dritte-Bibliotheken | React-Escaping und statische Musterprüfung; keine globale CSP | Nonce-/hashbasierte CSP mit Next.js, OCR-, PDF- und Worker-Anforderungen testen |
| Authentifizierung und Autorisierung | `/api/state` prüft die Session; der Proxy ist noch keine vollständige Seitenautorisierung | Schritt 4c mit produktivem Supabase, geschützten Seiten, RLS- und Integrationstests abschließen |
| Brute Force, Rate Limits und Missbrauch | Lokales KI-Limit von drei Generierungen pro 24 Stunden im Arbeitsspeicher; keine produktive Rate-Limit-/Monitoring-Schicht | Provider-Limits, Login-Schutz, dauerhafte verteilte Limits, Missbrauchsfälle und Alerting konfigurieren und testen |
| KI-Prompt-Injection und Dokumentenübertragung | Quelltexte werden als unvertrauenswürdige Daten behandelt, Dokumentnamen neutralisiert und Übertragungen doppelt bestätigt; kein echter Provider-Test | Live-Prompt und Ausgabe fachlich sowie sicherheitsseitig prüfen, Provider-Verträge/Datenschutz freigeben und Hosting-Authentifizierung/-Eigentumsprüfung ergänzen |
| HTTPS/HSTS | Kein HSTS und kein Preload gesetzt | Nach Domain-/HTTPS-Entscheidung HSTS bewusst konfigurieren; `includeSubDomains` und Preload nicht ungeprüft aktivieren |
| Gleichzeitige Tabs und Profilmutation | Keine transaktionale Cross-Tab-Sperre für Import, Upload und Profillöschung | Konkurrenzfälle testen und bei Bedarf Sperr-/Versionskonzept einführen |
| Exporte und lokale Speicherung | IndexedDB und unverschlüsselte Vollbackups enthalten sensible Originaldateien und Volltexte; Base64 ist keine Verschlüsselung | Nutzerhinweise, sichere Backup-Ablage, Lösch-/Exportprozesse und den Umgang mit heruntergeladenen Backups in Beta und Datenschutzprozess aufnehmen |
| Betrieb | Kein produktives Logging, Alerting, Incident Response oder zentralen Backup-Nachweis | Betriebskonzept, Verantwortlichkeiten, Wiederherstellung und Incident-Prozess vor Launch festlegen |

## Freigabegrenze

Es wurden kein Penetrationstest, keine formale externe Bedrohungsanalyse und kein produktiver Auth-/RLS-Test durchgeführt. Security-Header und ein sauberer Paket-Audit allein sind keine Launch-Freigabe.
