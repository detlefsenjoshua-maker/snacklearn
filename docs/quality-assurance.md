# Qualitätssicherung

## Automatisierter Stand

Der aktuelle Stand umfasst **63 Tests** mit `npm run test`:

- State-Codec, Legacy-Migration und relationale Profilvalidierung
- Dokumentvalidierung, Text-/PPTX-Verarbeitung und profilbezogene Dokumentenspeicher
- Kursvertrag, deterministischer Fake-Provider und atomare Materialisierung
- Lernfortschritt, aktive Zeit, Snack Hop, Klausurplanung und Lernmedien
- Tarif-Features, Verfügbarkeit und Limits
- Manifest, Service-Worker-Verhalten, App-Shell und statische Barrierefreiheitsverträge
- Security-Header sowie statische Profil-, Upload- und Tarif-UI-Verträge

Die Profil-/UI-Vertragstests lesen Quelltexte und prüfen definierte Release-Eigenschaften. Sie ersetzen keine Browser-Interaktionstests. Die mit `MODULE_TYPELESS_PACKAGE_JSON` ausgegebenen Node-Hinweise sind Warnungen und lassen die Tests nicht fehlschlagen.

## Standardprüfungen

```bash
npm run test
npx tsc --noEmit
npm run lint
npm run build
npm audit --audit-level=high
git diff --check
```

Beim aktuellen Stand waren alle diese Prüfungen erfolgreich; `npm audit` meldete **0 bekannte Schwachstellen** einschließlich Entwicklungsabhängigkeiten. Ein Audit prüft bekannte Pakatschwachstellen zu einem bestimmten Zeitpunkt, nicht den eigenen Code oder die Konfiguration.

Zusätzlich wurden während der Entwicklung temporäre, nicht versionierte `tsx`-Integrationsskripte gegen den echten Zustand-Store und den JSON-Import ausgeführt. Sie bestätigten Profilwechsel, getrennte Lernstände und Dokumente, Upload-Sperren, Löschung sowie die Wiederverknüpfung aktiver und inaktiver Namespaces. Diese Skripte sind nicht Teil von `npm run test`.

## HTTP-Smoke-Tests

Der Produktionsbuild wurde ausschließlich auf Loopback (Ports 3162 und 3163) gestartet, beispielsweise:

```bash
npm run start -- -H 127.0.0.1 -p 3162
```

Geprüft wurden `/`, `/lernen`, `/faecher`, `/kalender`, `/upload`, `/einstellungen`, `/login`, `/manifest.json` und `/sw.js` mit HTTP 200 sowie `/api/state` ohne Konfiguration mit erwartetem HTTP 503. Die Antworten enthielten die dokumentierten Security-Header; `/api/state` lieferte `Cache-Control: no-store, max-age=0`.

## Nicht durch diese Tests abgedeckt

- echte Browser-Interaktionen, hörbare Sprachausgabe und Screenreader
- vollständiger WCAG-Audit und Tastaturtest mit echten Nutzenden
- Offline-Installation und Visibility-Verhalten auf realen Android-/iOS-Geräten
- produktives Supabase, echte KI-Anbieter, Zahlungen und Enterprise-SSO
- signiertes Android-Release und Store-Veröffentlichung
- Lasttests, Penetrationstests, formale Bedrohungsanalyse durch Externe und BWL-Fachreview

Diese Punkte dürfen nicht allein aufgrund grüner Unit-Tests, Lint oder Build als erledigt gelten. Die externen Restpunkte stehen in `TODO.md`; Prüfverfahren und Freigabefelder sind in `docs/bwl-evaluation.md` und `docs/beta-launch.md` vorbereitet.
