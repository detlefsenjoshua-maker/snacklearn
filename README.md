# ⚡ Snacklearn

KI-gestützte Lernplattform für **BWL** – lernen in kurzen Häppchen (5/10 Minuten) mit Active Recall und Spaced Repetition. Gebaut mit Next.js, TypeScript und Tailwind CSS. Als PWA installierbar (Android).

## Features

- **Dashboard** – Tagesziel (standardmäßig 50 Min) mit grafischer Wochenübersicht, Fortschritt pro Fach, fällige Wiederholungen und anstehende Termine
- **Fächer** – BWL-Fächer mit transparenter Fortschritts-Skala **1–10 in 0,5er-Schritten**
- **Upload** – VL- und Übungsfolien per **Drag & Drop** (PDF, PPT, PPTX, Bilder), optional einem Fach zuordenbar
- **Lernen** – Lerneinheiten mit umschaltbarer Dauer (**5/10 Min**), Quiz mit typischen Denkfehlern (**Active Recall**) und Karteikarten nach dem **SM-2-Algorithmus** (**Spaced Repetition**)
- **Kalender** – Lernplan mit **Klausurerterminen und Abgaben**, pro Fach filterbar
- **PDF-Export** – jede Lerneinheit als PDF konvertieren und herunterladen
- **PWA** – auf Android-Geräten als App installierbar
- **Datensicherung** – versionierter JSON-Export und validierter Import unter `/einstellungen`

## Entwicklung

```bash
npm install
npm run dev      # Entwicklungsserver auf http://localhost:3000
npm run test     # Tests für den Datenvertrag
npm run build    # Produktions-Build
npm run lint     # ESLint
```

## Tech-Stack

| Bereich    | Technologie                          |
| ---------- | ------------------------------------ |
| Framework  | Next.js 16 (App Router)              |
| Sprache    | TypeScript                           |
| Styling    | Tailwind CSS 4                       |
| State      | Zustand (mit localStorage-Persistenz)|
| Diagramme  | Recharts                             |
| Upload     | react-dropzone                       |
| PDF        | jsPDF                                |
| Kalender   | date-fns                             |
| Icons      | lucide-react                         |

## Projektstruktur

```
src/
├── app/                 # Seiten (Dashboard, Fächer, Lernen, Kalender, Upload, Einstellungen)
├── components/
│   ├── dashboard/       # Tagesziel, Fortschritt, Wiederholungen, Termine
│   ├── faecher/         # Fachkarten mit Fortschritts-Skala
│   ├── kalender/        # Monatsansicht mit Terminverwaltung
│   ├── layout/          # Navigation
│   ├── lernen/          # Einheiten, Quiz, Karteikarten
│   ├── pwa/             # Service-Worker-Registrierung
│   ├── settings/        # JSON-Export und -Import
│   └── upload/          # Drag & Drop Zone
└── lib/
    ├── store.ts             # Zustand Store (persistent)
    ├── types.ts             # TypeScript-Typen
    ├── spaced-repetition.ts # SM-2 Algorithmus
    ├── state-codec.ts       # Validierung und Versionierung des Datenstands
    ├── persistence.ts       # Browser-Export und -Import
    ├── server/              # Repository-Vertrag und lokaler JSON-Adapter
    └── pdf-export.ts        # PDF-Generierung
```

## Hinweis

Die KI-Generierung von Lerneinheiten aus hochgeladenem Material ist derzeit
simuliert. Die Anbindung eines KI-Backends (z.B. für automatisches Erstellen
von Einheiten, Quizfragen und Karteikarten aus Folien) ist als nächster
Schritt vorgesehen.
