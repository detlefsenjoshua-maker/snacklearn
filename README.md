# ⚡ Snacklearn

Lernplattform für **BWL** – eigene Inhalte manuell in kurzen Häppchen (5/10 Minuten) mit Active Recall und Spaced Repetition lernen. Gebaut mit Next.js, TypeScript und Tailwind CSS. Als PWA installierbar (Android).

## Features

- **Dashboard** – Tagesziel mit tatsächlich gemessener aktiver Lernzeit, Wochenübersicht, adaptivem Fachfortschritt, fälligen Wiederholungen und Terminen
- **Fächer** – BWL-Fächer mit transparenter Fortschritts-Skala **1–10 in 0,5er-Schritten**
- **Upload** – Drag & Drop mit Validierung; PDF, Text, PPTX, DOCX und Bilder werden lokal inklusive OCR verarbeitet, Originaldateien und Volltexte liegen profilbezogen in IndexedDB
- **Lernen** – Lerneinheiten mit umschaltbarer Dauer (**5/10 Min**), Quiz mit Denkfehler-Feedback und Fehlerauswertung (**Active Recall**), Karteikarten nach **SM-2** sowie **Snack Hop** mit Countdown und XP
- **Manuelle Lerneinheiten** – eigene Inhalte und optional eine Quizfrage pro Einheit werden ohne KI übernommen; der deterministische Kurs-Provider bleibt ausschließlich eine Testgrundlage
- **Optionaler KI-Kursentwurf – lokale Vorbereitung** – bis zu 21 Dokumente, ausdrückliche Datenschutz-/Kostenbestätigung, serverseitiger Mistral-Adapter, Limits und bearbeitbare Vorschau; echter Provider-Test weiter offen, manueller Fallback vollständig nutzbar
- **Lernverwaltung** – Einheiten, Quizfragen, Karten und Dateien durchsuchen, filtern, korrigieren und löschen; Duplikate werden gemeldet und abhängige Daten konsistent behandelt
- **Kurspaket-Import und -Export** – private JSON-Kurse validiert importieren oder ausgewählte Fächer lokal exportieren; inklusive Quizfragen, Karten und Dateinamen, aber ohne Originaldateien, Volltexte oder Lernfortschritt
- **Lernmedien** – beschriftete lokale SVG-Lernschemata und opt-in Browser-Vorlesestimme mit Pause, Stopp und Temposteuerung
- **Kalender** – Klausuren und Abgaben sowie ein prüfbarer Klausur-Lernplan mit Tageskapazität, Wiederholungen und Restwarnungen
- **PDF-Export** – jede Lerneinheit als PDF konvertieren und herunterladen
- **PWA** – Offline-App-Shell ohne API-Daten-Caching, Offline-Anzeige und Browser-Installation auf Android; signiertes Store-Release weiterhin offen
- **Datensicherung** – versioniertes Vollbackup und validierte Wiederherstellung unter `/einstellungen`; einschließlich aller Profile, Originaldateien und Volltexte, mit kompatiblem Import älterer Metadaten-Backups
- **Lernprofile** – lokale Erwachsenen- und Kinderprofile mit getrennten Lernständen, Zielen und Dokumenten-Namespaces; keine Zugriffskontrolle oder Kindersicherung
- **Auth-Vorbereitung** – `/login`, Login-/Logout-Controls und geschützte `/api/state`-Route; ohne Supabase-Konfiguration bleibt die Cloud-Anbindung deaktiviert

## Betriebsart

Für Schritt 6 ist die **lokale Installation** gewählt. Es gibt kein produktives Hosting und keine zentrale Freundeskontenverwaltung. Private Kurspakete können manuell ausgetauscht werden.

## Mac: täglich starten

1. Den aktuellen Projekt-ZIP herunterladen und entpacken.
2. `start-macos.command` doppelklicken. Falls macOS den Start blockiert, die Datei mit der rechten Maustaste anklicken und **Öffnen** wählen.
3. Der Starter installiert fehlende Abhängigkeiten, erstellt einen Produktions-Build, startet Snacklearn ausschließlich auf `127.0.0.1` und öffnet Safari. Das Terminal-Fenster dabei geöffnet lassen; beim Schließen wird der lokale Server beendet.
4. Bei einem bereits laufenden Server öffnet ein weiterer Doppelklick Snacklearn nur erneut, ohne noch einmal zu bauen.

Der Starter aktiviert die lokale KI-Route nur für Loopback. Ohne lokale Mistral-Konfiguration finden keine Provider-Aufrufe statt; der Demo-Modus ist nicht aktiviert.

Die ausführliche Anleitung, die Terminal-Alternative und das noch auszufüllende Safari-/Chrome-Testprotokoll stehen in [`docs/macos-testing.md`](docs/macos-testing.md). Vor Updates mit vorhandenen Lerndaten unter **Einstellungen → Vollbackup exportieren** eine Sicherung herunterladen.

## Entwicklung

```bash
npm install
npm run dev      # Entwicklungsserver auf http://localhost:3000
npm run test     # Tests für Datenvertrag, Dokumente und Kursgenerierung
npm run build    # Produktions-Build
npm run lint     # ESLint
```

## Tech-Stack

| Bereich    | Technologie                          |
| ---------- | ------------------------------------ |
| Framework  | Next.js 16 (App Router)              |
| Sprache    | TypeScript                           |
| Styling    | Tailwind CSS 4                       |
| State      | Zustand/localStorage für Metadaten, IndexedDB für Dokumente |
| Backend    | Supabase-Adapter und lokale Auth-Grundlagen; noch nicht verbunden |
| Diagramme  | Recharts                             |
| Upload     | react-dropzone, pdfjs-dist, JSZip, fast-xml-parser, tesseract.js |
| PDF        | jsPDF                                |
| Kalender   | date-fns                             |
| Icons      | lucide-react                         |

## Projektstruktur

```
src/
├── app/                 # Seiten, Login und geschützte State-API
├── components/
│   ├── auth/            # Login, Registrierung und Logout
│   ├── dashboard/       # Tagesziel, Fortschritt, Wiederholungen, Termine
│   ├── faecher/         # Fachkarten mit Fortschritts-Skala
│   ├── kalender/        # Monatsansicht mit Terminverwaltung
│   ├── layout/          # Navigation
│   ├── lernen/          # Einheiten, Quiz, Karteikarten
│   ├── pwa/             # Service-Worker-Registrierung
│   ├── profiles/        # Profilwechsel und Profilverwaltung
│   ├── settings/        # JSON-Export und -Import
│   └── upload/          # Drag & Drop Zone
└── lib/
    ├── store.ts             # Zustand Store (persistent)
    ├── types.ts             # TypeScript-Typen
    ├── spaced-repetition.ts # SM-2 Algorithmus
    ├── state-codec.ts       # Validierung und Versionierung des Datenstands
    ├── persistence.ts       # Browser-Export und -Import
    ├── server/              # Repository-Verträge, JSON- und Supabase-Adapter
    ├── documents/           # Validierung, Extraktion, OCR und IndexedDB-Ablage
    ├── supabase/            # Browser-, Server- und Route-Clients
    └── pdf-export.ts        # PDF-Generierung
```

## Roadmap und Backend

Der aktuelle Arbeitsstand ist in [`TODO.md`](TODO.md) abgehakt. Die Architektur ist in [`docs/architecture.md`](docs/architecture.md) beschrieben; der vorbereitete, noch nicht verbundene Supabase-Schritt in [`docs/supabase-setup.md`](docs/supabase-setup.md), die Dokumentenverarbeitung in [`docs/documents.md`](docs/documents.md), Vollbackups in [`docs/full-backup.md`](docs/full-backup.md), private Kurspakete in [`docs/course-package.md`](docs/course-package.md), die lokale KI-Vorbereitung in [`docs/ai-generation.md`](docs/ai-generation.md) und der Kurs-Provider-Vertrag in [`docs/course-generation.md`](docs/course-generation.md). Lernverwaltung ist in [`docs/learning-management.md`](docs/learning-management.md), lokale Lernmedien in [`docs/learning-media.md`](docs/learning-media.md), Quiz und Snack Hop in [`docs/learning-sessions.md`](docs/learning-sessions.md), Lerntracking in [`docs/learning-tracking.md`](docs/learning-tracking.md) und Klausurplanung in [`docs/exam-plan.md`](docs/exam-plan.md) beschrieben. Barrierefreiheit/PWA stehen in [`docs/pwa-accessibility.md`](docs/pwa-accessibility.md), lokale Profile in [`docs/profiles.md`](docs/profiles.md), Tarifgrenzen in [`docs/entitlements.md`](docs/entitlements.md), der offene Android-Release in [`docs/android-release.md`](docs/android-release.md). Qualitätssicherung, Security und Datenschutz sind in [`docs/quality-assurance.md`](docs/quality-assurance.md), [`docs/security.md`](docs/security.md) und [`docs/privacy.md`](docs/privacy.md) beschrieben. Die noch offenen Fach- und Launch-Prüfungen sind in [`docs/bwl-evaluation.md`](docs/bwl-evaluation.md) und [`docs/beta-launch.md`](docs/beta-launch.md) als Protokolle vorbereitet.

## Hinweis

PDF-, Text-, PPTX- und DOCX-Dateien sowie Bilder werden bereits lokal verarbeitet,
inklusive OCR für Bilder und PDFs ohne Textlayer. Die KI-Kurserstellung ist als lokale
Mistral-Vorbereitung mit Einwilligungen, Limits und bearbeitbarer Vorschau implementiert;
der echte Provider-Test mit gemessenen Kosten steht noch aus. Bis dahin bleibt die manuelle
Erstellung vollständig nutzbar. Details stehen in `docs/documents.md`, `docs/full-backup.md`,
`docs/ai-generation.md` und `docs/course-generation.md`.
