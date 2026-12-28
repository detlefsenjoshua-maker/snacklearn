# Lokale Mistral-Kurserstellung vorbereiten

## Status

**Schritt 5a – technische Vorbereitung:** implementiert und mit einem deterministischen Demo-Provider geprüft. **Schritt 5b – echter Provider-Test:** weiterhin offen. Es wurden keine echten Mistral-API-Aufrufe durchgeführt, kein API-Schlüssel committet und keine KI-Kosten verursacht. Der Demo-Entwurf ist keine echte KI und keine fachliche Grundlage für den ISA-Kurs.

Für Schritt 6 wurde die **lokale Installation** gewählt. Es gibt keine produktive Supabase-Instanz und kein Hosting. Die KI-Route ist ausschließlich für diesen lokalen Einzelplatzbetrieb vorbereitet und darf nicht unverändert öffentlich bereitgestellt werden.

## Datenfluss

1. Die Oberfläche zeigt nur verarbeitete Dokumente des ausgewählten Fachs.
2. **Dokumente für Entwurf prüfen** lädt die ausgewählten Volltexte aus dem profilbezogenen IndexedDB-Speicher. Fehlt ein Volltext, bricht der Schritt ohne API-Request ab.
3. Eine erste Anzeige nennt Dokumentenzahl und Zeichenzahl. Eine zweite ausdrückliche Bestätigung ist vor der Generierung erforderlich.
4. Die lokale Next.js-Route validiert Anfrage, Origin, Host, Größe, Einwilligungen und Rate-Limit.
5. Nur im Live-Modus werden Thema und extrahierte Texte an `https://api.mistral.ai/v1/chat/completions` übertragen. Originaldateien werden nicht übertragen; Dokumentnamen ersetzt der Adapter durch `Dokument 1`, `Dokument 2` usw.
6. Der Entwurf bleibt zunächst nur in der Oberfläche. Einheiten, Quizfragen und Karten werden erst nach Bearbeitung, erneuter Validierung und ausdrücklichem Klick auf **Entwurf speichern** atomar übernommen.

Quelltexte werden im Prompt als unvertrauenswürdige Daten behandelt; darin enthaltene Anweisungen sollen ignoriert werden. Generierte Inhalte können Quellauszüge enthalten und werden nur nach der Speicherbestätigung in den lokalen Kurs übernommen. Die ursprünglichen Datei-Metadaten und Textvorschauen bleiben unverändert.

## Limits

| Grenze | Wert |
| --- | --- |
| Quelldokumente pro Entwurf | 21 |
| Quelltext insgesamt | 500.000 Zeichen |
| JSON-Anfrage | 3.000.000 Bytes |
| Lerneinheiten | 1–24 |
| Quizfragen / Wiederholungskarten | jeweils höchstens 96 |
| Ausgabe-Token | standardmäßig 2.000, höchstens 4.000 |
| Generierungen | 3 pro 24 Stunden pro lokaler Serverinstanz |
| optionales Kostenlimit | USD pro Anfrage, nur mit beiden konfigurierten Preiswerten |

Das Rate-Limit liegt im Arbeitsspeicher und ist für den lokalen Einzelplatzbetrieb gedacht. Ein Neustart setzt es zurück. Für Hosting wären Authentifizierung, Ressourcen-Eigentum und ein dauerhafter verteilter Limit-Speicher erforderlich.

Die Kostenschätzung vor einem Live-Aufruf verwendet eine heuristische Token-Schätzung und das konfigurierte Ausgabelimit. Sie ist kein verbindliches Angebot. Nach einem echten Aufruf verlangt der Adapter die von Mistral gemeldeten Eingabe-, Ausgabe- und Gesamt-Token; mit konfigurierten Preisen wird daraus der tatsächliche USD-Betrag berechnet.

## Lokale Konfiguration für einen späteren freigegebenen Test

Der macOS-Starter setzt `SNACKLEARN_LOCAL_AI=true` automatisch. Für den manuellen Terminal-Start muss diese Variable ebenfalls gesetzt werden. Ohne sie antwortet die Route mit **503**.

| Variable | Zweck |
| --- | --- |
| `SNACKLEARN_LOCAL_AI=true` | Aktiviert die Route ausschließlich zusammen mit Loopback- und Origin-Prüfung |
| `MISTRAL_API_KEY` | Serverseitiges Secret; niemals committen und niemals als `NEXT_PUBLIC_`-Variable verwenden |
| `MISTRAL_MODEL` | Exakte Modellkennung aus dem Mistral-Konto bzw. der aktuellen Provider-Dokumentation; es ist kein Modellname erraten oder fest voreingestellt |
| `MISTRAL_MAX_OUTPUT_TOKENS` | Optional, 1–4.000; Standard 2.000 |
| `MISTRAL_INPUT_USD_PER_MILLION` | Optional; zusammen mit dem Ausgabepreis für Kostenanzeige und Limits |
| `MISTRAL_OUTPUT_USD_PER_MILLION` | Optional; muss zusammen mit dem Eingabepreis konfiguriert werden |
| `MISTRAL_MAX_USD_PER_REQUEST` | Optionales geschätztes Kostenlimit pro Anfrage; benötigt beide Preiswerte |
| `SNACKLEARN_AI_MOCK=true` | Nur für Tests; ignoriert sämtliche Live-Zugangsdaten und Preisvariablen und führt keine externen Provider-Aufrufe aus |

Secrets gehören in eine lokale, nicht versionierte `.env.local`. Vor einem echten Test sind Modell, aktuelle Preise, Kontingent, Datenschutz- und Vertragsbedingungen sowie ein kleiner Geldbetrag ausdrücklich freizugeben. Zuerst ist ein kleines synthetisches Dokument zu verwenden, nicht der private ISA-Kurs.

## Schutz der Route

- Pflicht für `SNACKLEARN_LOCAL_AI=true`
- Host ausschließlich `127.0.0.1`, `localhost` oder `::1`
- Bei vorhandenem `Origin` müssen Schema, Host und Port exakt zusammenpassen
- `Content-Type: application/json` und begrenzte Request-Größe
- Serverseitige Pflichtfelder `privacyAccepted: true` und `costAccepted: true`
- Strikte Validierung von Anfrage, Provider-Antwort, Querverweisen und Nutzungsdaten
- `Cache-Control: no-store`; der Service Worker umgeht `/api/*`
- Keine Dokument- oder Secret-Protokollierung und keine Weitergabe von Provider-Fehlerkörpern

Diese Regeln ersetzen für eine künftige gehostete Instanz **keine** Authentifizierung und Autorisierung. `SNACKLEARN_LOCAL_AI` und der Demo-Modus dürfen nicht in einer öffentlichen Bereitstellung aktiviert werden.

## Oberfläche und manueller Fallback

Unter **Fächer → Optionaler KI-Kursentwurf** lassen sich Fach, Thema, 5/10 Minuten und bis zu 21 Dokumente auswählen. Die Vorschau unterstützt:

- Einheiten bearbeiten, hinzufügen, entfernen und verschieben
- Quizfragen und Wiederholungskarten bearbeiten, hinzufügen und entfernen
- optionale Denkfehler-Hinweise vollständig entfernen
- Anzeige von Provider, Demo-/Live-Status, Token und konfigurierten Kosten
- Verwerfen ohne Speicherung oder validiertes atomares Speichern

Bei deaktivierter oder nicht konfigurierter KI bleibt **Lernen → Verwalten** der vollständige manuelle Weg.

## Verifikation

Der Gesamtstand umfasst **121 Tests**, darunter 21-Dokumente-Grenze, Mistral-Prompt und Dateinamen-Neutralisierung, Kostenberechnung, Fehler ohne Secret-Leakage, Nutzungsvalidierung, Rate-Limit, Loopback-/Origin-Verträge und No-Store-Header.

Ein produktiver Chromium-Lauf auf `127.0.0.1:3184` mit `SNACKLEARN_AI_MOCK=true` bestand acht Prüfpunkte ausschließlich mit 21 synthetischen Dokumenten: Konfiguration und Volltext laden, ausdrückliche Einwilligung, bearbeitbarer Demo-Entwurf, Verschieben/Validieren/atomares Speichern, Reload mit unveränderten Datei-Metadaten, Abbruch ohne POST, fehlender Volltext ohne POST, Rate-Limit und Cross-Origin-Schutz sowie 640-Pixel-Darstellung ohne Overflow. Es gab keine Seiten- oder Konsolenfehler. Separate Aufrufe bestätigten **503 bei deaktivierter lokaler Freigabe** und **403 bei externem Host**. Es fand kein echter Mistral-Aufruf statt.

## Offener Schritt 5b

- Lokale Secret- und Modellkonfiguration nach ausdrücklicher Freigabe
- Kleiner synthetischer Live-Test mit protokollierter Token-Nutzung und gemessenem USD-Betrag
- Prüfung aktueller Preise, Kontingent-, Datenschutz- und Vertragsbedingungen
- Fachliche Evaluierung des Live-Ergebnisses
- Erst danach separate Entscheidung über die Übertragung privater ISA-Volltexte und deren fachliches Review in Schritt 3b
