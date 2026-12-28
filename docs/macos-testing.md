# macOS-Testprotokoll – Roadmap 2

## Status

Der Doppelklick-Starter hat einen realen Loopback-Test bestanden: Produktions-Build und Start, erneutes Öffnen bei laufendem Server ohne zweiten Build sowie sauberes Stoppen beim Beenden. Die vollständigen Checks mit 92 Tests, Typecheck, Lint, Produktions-Build und Audit ohne bekannte Schwachstellen sind erfolgreich. Die automatisierte Vorprüfung mit Chromium 161 und WebKit 27.2 auf Linux/Loopback ist ebenfalls erfolgreich. Beides ersetzt **keine** Ausführung des zsh-Starters, Installation in echtem Safari oder Chrome auf macOS und keine hörbare Prüfung der Sprachausgabe. Roadmap 2 bleibt offen, bis die folgenden Felder mit den tatsächlichen Mac-Ergebnissen ausgefüllt sind.

## 1. Lokale Produktionsversion starten

### Empfohlen: Doppelklick

1. Vor Tests mit vorhandenen Daten in der bisher genutzten App unter **Einstellungen → Vollbackup exportieren** eine Sicherung herunterladen.
2. Den aktuellen Projekt-ZIP herunterladen und entpacken.
3. `start-macos.command` im entpackten Projektordner doppelklicken. Falls macOS den Start blockiert, die Datei mit der rechten Maustaste anklicken, **Öffnen** wählen und den Dialog bestätigen.
4. Beim ersten Start können die Installation fehlender Abhängigkeiten und der Produktions-Build einige Minuten dauern. Danach öffnet sich Safari mit `http://127.0.0.1:3000`.
5. Das Terminal-Fenster geöffnet lassen, solange der Server benötigt wird. Beim Schließen des Fensters oder mit `Ctrl+C` wird der lokale Server beendet. Ein erneuter Doppelklick startet ihn wieder.

Es wird nur ein Loopback-Server auf dem eigenen Rechner gestartet; kein Tunnel, Deployment oder öffentlicher Listener ist erforderlich. Ist Snacklearn bereits erreichbar, öffnet der Starter die Seite nur erneut und baut nicht noch einmal.

### Alternative: Terminal

Im entpackten Projektordner ausführen:

```bash
npm ci
npm run build
npm run start -- -H 127.0.0.1 -p 3000
```

Bei einem bereits installierten, unveränderten Projekt sind `npm ci` und `npm run build` nicht bei jedem Start nötig:

```bash
npm run start -- -H 127.0.0.1 -p 3000
```

## 2. Online vorbereiten

In Safari und Chrome getrennt `http://127.0.0.1:3000` öffnen und einmal `/`, `/faecher`, `/lernen`, `/kalender`, `/upload` und `/einstellungen` besuchen. Notieren:

- macOS-Version und Prozessor (Intel/Apple Silicon)
- Safari-Version
- Chrome-Version
- sichtbare Fehler in der Offline-Anzeige oder in den Browser-Entwicklerwerkzeugen

## 3. Installation auf dem Mac

### Safari

1. Den Hinweis **„Ablage → Zum Dock hinzufügen …“** kontrollieren und mit dem Schließen-Button ausblenden können.
2. In Safari **Ablage → Zum Dock hinzufügen …** wählen und die App aus dem Dock öffnen.
3. Prüfen, ob sie im Standalone-Fenster ohne normale Browser-Navigationsleiste startet.
4. Falls der Menüpunkt fehlt, macOS-/Safari-Version und den genauen Menüpfad notieren. Nicht jede macOS-Version unterstützt Web-Apps; das ist dann eine Plattformgrenze und nicht automatisch ein App-Fehler.

### Chrome

1. Den plattformneutralen Hinweis **„Direkt über den Browser auf deinem Gerät – ohne Store-Upload“** kontrollieren; dort darf kein Android-Hinweis erscheinen.
2. Falls **„Jetzt installieren“** erscheint, diesen Dialog durchführen. Andernfalls die Installationsoption im Chrome-Menü beziehungsweise das Installationssymbol in der Adressleiste verwenden.
3. Die installierte App öffnen und den Standalone-Start prüfen.

## 4. Offline-Start

1. Die sechs Routen oben auch in der frisch installierten App online öffnen, damit deren Service Worker die benötigten Assets laden kann.
2. Den Terminal-Server mit `Ctrl+C` stoppen oder das Starter-Fenster schließen. Das ist ein stärkerer Test als nur das Offline-Kästchen in den Entwicklerwerkzeugen.
3. Die installierte App neu laden oder erneut öffnen. Erwartet werden die App-Navigation und zuvor gecachte Seiten ohne Server.
4. Eine kurze manuelle Lerneinheit anlegen, die Seite neu laden und prüfen, ob sie erhalten bleibt. Eine kleine TXT-Datei hochladen sowie Volltext und Original-Download kontrollieren. Danach unter **Einstellungen** ein Vollbackup exportieren.
5. `/api/*` darf nicht aus dem Cache bedient werden; ohne produktive Supabase-Konfiguration ist die State-API erwartungsgemäß nicht verfügbar.
6. Danach `start-macos.command` erneut doppelklicken oder den Server mit `npm run start -- -H 127.0.0.1 -p 3000` wieder starten.

## 5. Hörbare Sprachausgabe

Eine vorhandene oder neue Lerneinheit öffnen und nacheinander prüfen:

- **Vorlesen** startet tatsächlich hörbare Ausgabe.
- **Pause**, **Weiter** und **Stopp** reagieren korrekt.
- **0,85×**, **1×** und **1,15×** sind hörbar unterschiedlich.
- Angezeigte Stimme sowie die Kennzeichnung **lokal/online** notieren.
- Verhalten beim Ausblenden des Tabs und bei einem Wechsel der Lerneinheit notieren.
- Online-Stimmen sind offline nicht zwingend verfügbar; für den Offline-Test eine lokale macOS-Stimme verwenden.

Ein grüner `speechSynthesis`-API-Test oder eine vorhandene Stimmenliste belegt keine hörbare Wiedergabe.

## 6. Tastatur und Darstellung

- Mit `Tab` den Link **„Zum Hauptinhalt springen“** erreichen und mit `Enter` auslösen.
- Sichtbaren Fokus auf allen interaktiven Elementen prüfen; keine Tastaturfalle.
- In **Lernen** die Tabs mit Pfeiltasten sowie `Home` und `End` wechseln.
- `/`, `/lernen`, `/upload` und `/einstellungen` bei etwa 1280, 800 und 640 Pixeln Fensterbreite sowie bei 200 % Zoom prüfen: kein dokumentweiter horizontaler Overflow, keine überlappenden oder abgeschnittenen Bedienelemente.
- VoiceOver nur als Zusatzstichprobe testen; daraus keinen vollständigen Screenreader-Audit ableiten.

## 7. Ergebnisse zurückmelden

Die folgende Tabelle ausfüllen und Fehler mit Browser, Route und Reproduktionsschritt beschreiben. Keine sensiblen Dokumente oder Backups in Screenshots oder Feedback übernehmen.

| Prüffeld | Ergebnis / Version / Beobachtung |
| --- | --- |
| Mac, macOS und Prozessor | Offen |
| Safari-Version | Offen |
| Chrome-Version | Offen |
| Safari: Hinweis und Installation | Offen |
| Chrome: Hinweis und Installation | Offen |
| Installierte Apps: Standalone-Start | Offen |
| Offline-Start nach Stoppen des Servers | Offen |
| Offline-Einheit, TXT-Upload/Download und Vollbackup | Offen |
| Hörbares Vorlesen, Pause/Weiter/Stopp und Tempo | Offen |
| Stimme und lokal/online-Kennzeichnung | Offen |
| Skip-Link, Fokus und Lern-Tabs per Tastatur | Offen |
| Darstellung bei 1280/800/640 und 200 % Zoom | Offen |
| Konsolen- oder sonstige Fehler | Offen |

Erst mit diesen echten Mac-Nachweisen kann Roadmap 2 bewertet und gegebenenfalls abgehakt werden.
