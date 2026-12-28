# Barrierefreiheit, Offline und PWA

## Schritt 9a – UI und Barrierefreiheit

- Skip-Link zum Hauptinhalt, `main`-Landmarke und clientseitige, routenspezifische Dokumenttitel.
- Hauptnavigation mit accessible Name, `aria-current`, accessible Icon-Links und horizontaler Overflow-Behandlung auf kleinen Displays.
- Sichtbarer `:focus-visible`-Rahmen und reduzierte Animationen über `prefers-reduced-motion`.
- Lernmodi als Tablist mit Pfeiltasten, Home/End, roving `tabIndex`, `aria-selected` und verknüpften Tabpanels.
- Dauer- und Aufklapp-Buttons mit `aria-pressed` beziehungsweise `aria-expanded`; wichtige Formularfelder und Icon-Buttons haben accessible Namen.
- Fortschrittsanzeigen besitzen Progressbar-Semantik; Timer, Quizfeedback und Offline-Zustände verwenden Live-Regionen.

Die statischen Marker sind testen. Ein vollständiger WCAG-Audit mit Screenreadern, Kontrastmessung, Tastatur allein und verschiedenen Zoomstufen steht noch aus.

## Schritt 9b – Offline und Installation

`public/sw.js` verwendet `snacklearn-v10` und drei klar getrennte Regeln:

1. **API-Bypass:** Same-Origin-Pfade unter `/api/` werden nicht mit `respondWith` oder einem Cache behandelt. State-Daten werden nicht in den Service-Worker-Cache geschrieben.
2. **Navigation:** Network First mit Cache-Aktualisierung bei erfolgreichen Same-Origin-Antworten. Bei Netzwerkfehler wird die angefragte Seite unter Ignore-Search oder die Startseite aus dem Cache geliefert.
3. **Statische Assets:** Cache First mit Netzwerk-Fallback und Cache-Aktualisierung nur für erfolgreiche Basic-Responses.

Bei der Installation werden die Anwendungsrouten, das Manifest, die Icons und referenzierte `/_next/static/`-Assets aus dem HTML vorgeladen. Optionale Asset-Fehler werden über `Promise.allSettled` isoliert. Beim Aktivieren werden nur alte `snacklearn-`-Caches entfernt.

`ServiceWorkerRegistration` registriert ausschließlich in Produktion und zeigt Offline- oder Registrierungsfehler an. `PwaInstallPrompt` nutzt `beforeinstallprompt` und `appinstalled` für eine echte Browser-Installation und zeigt auf macOS/Safari zusätzlich den manuellen Weg über „Ablage → Zum Dock hinzufügen …“; der übrigen Text ist plattformneutral. Manifest und Metadaten enthalten App-ID, Scope, Standalone-Modus, Maskable-Icons und keine Beschränkung auf Porträt.

### Grenzen

- Ein erster Online-Besuch ist erforderlich, damit HTML und Assets gecacht werden können. Nicht besuchte dynamische Routen und noch nicht geladene Chunks können offline fehlen.
- IndexedDB und localStorage bleiben auf dem Gerät, aber Supabase-/State-API und andere Netzwerkfunktionen sind offline nicht verfügbar.
- Online-Sprachstimmen und externe KI-Dienste funktionieren offline nicht; lokale Systemstimmen hängen vom Gerät ab.
- Der Service Worker ist kein Ersatz für serverseitige Autorisierung oder verschlüsselte Speicherung.

## Verifikation

Gesamtstand: **121 erfolgreiche Tests**. Darunter Manifest- und PNG-Prüfung, Service-Worker-Syntax und Routen, ein VM-Verhaltenstest für API-Bypass und Offline-Navigation sowie statische Prüfungen für Skip-Link, Fokus, Reduced Motion, Tab-Tastatur und plattformabhängige Installationshinweise. Lint und Produktions-Build sind erfolgreich.

Ein echter Chromium-Lauf auf `127.0.0.1:3172` besuchte zunächst alle App-Shell-Routen online und prüfte den damaligen Cache `snacklearn-v3`. Danach waren Offline-Reload von `/lernen`, das Anlegen einer manuellen Einheit, ein TXT-Upload mit lokaler Verarbeitung und ein Vollbackup einschließlich Originalbytes erfolgreich. `/api/state` war weder im Cache noch offline über den Service Worker abrufbar; es gab keine Seitenfehler.

Ein weiterer Lauf auf `127.0.0.1:3176` prüfte den damaligen Cache `snacklearn-v4` mit den eigenen ISA-Dateien. Nach dem Online-Laden von DOCX und JBIG2-Scan funktionierten Offline-Reload, erneute DOCX-Extraktion, JBIG2-OCR und ein Vollbackup mit vier Dokumenten ohne Netzwerk. Die Texte blieben mit 6.113 beziehungsweise 9.756 Zeichen inhaltsgleich; WASM und OCR-Sprachdaten lagen im Cache, `/api/*` nicht. Es gab keine Seiten- oder Konsolenfehler.

Die macOS-Vorprüfung auf `127.0.0.1:3177` lief mit Chromium 161 und WebKit 27.2 unter Cache `snacklearn-v5` ohne Seiten- oder Konsolenfehler. Geprüft wurden die plattformabhängigen Installationshinweise, Skip-Link und Lern-Tabs per Tastatur, die Breiten 1280/800/640 ohne dokumentweiten Overflow sowie Offline-Reload mit persistenter manueller Einheit und API-Bypass. Der Chrome-Installationsprompt wurde dabei synthetisch ausgelöst; eine echte Installation und hörbare Audioausgabe waren nicht Teil dieses Laufs. Das auszufüllende Protokoll für den echten Mac steht in [`docs/macos-testing.md`](macos-testing.md); Roadmap 2 bleibt damit offen.
