# Architektur

## Ausgangspunkt

Die aktuelle Anwendung ist ein Next.js-Frontend mit Zustand. Metadaten und kurze Textvorschauen werden mit `zustand/persist` im localStorage des Browsers gespeichert. Originaldateien und vollständige extrahierte Texte liegen seit Schritt 5d in IndexedDB. Beide Speicher sind geräte- und browserlokalen; Benutzerkonten, geräteübergreifende Synchronisation, zentrale Backups und ein serverseitiger Schutz vertraulicher Lernunterlagen bleiben offen.

**Gewählte Betriebsart für Schritt 6:** lokale Installation auf dem eigenen Mac. Es sind keine produktive Supabase-Instanz, kein Hosting und keine zentralen Freundeskonten vorgesehen. Private Kurspakete können manuell ausgetauscht werden; Vollbackups enthalten dagegen sensible Originaldateien und Volltexte.

## Zielarchitektur

1. **Next.js als Backend for Frontend**: Route Handlers oder Server Functions nehmen Anfragen entgegen. Öffentliche Schreib-Endpunkte erhalten erst nach der Authentifizierung und Autorisierung eine produktive Freigabe.
2. **Repository-Adapter**: Die Fachlogik kennt eine kleine Repository-Schnittstelle. Ein lokaler JSON-Adapter dient der Entwicklung; ein späterer Datenbank-Adapter ersetzt ihn, ohne die Fachlogik umzuschreiben.
3. **PostgreSQL in der EU**: Für den Produktivbetrieb sind relationale Daten, Transaktionen, Backups und ein Löschen auf Benutzeranfrage vorgesehen. Die konkrete Infrastruktur wird erst mit den Zugangsdaten und der Freigabe eingerichtet.
4. **Objekt-Speicher für Unterlagen**: PDFs, Bilder und Folien werden nicht in der Datenbank abgelegt. Metadaten und Verarbeitungsstatus bleiben getrennt vom binären Inhalt.
5. **KI-Adapter**: Dokumentenverarbeitung, Kurserstellung, Bildgenerierung und Sprachausgabe werden hinter austauschbaren Schnittstellen gekapselt. API-Schlüssel bleiben ausschließlich in Server-Umgebungsvariablen.
6. **Authentifizierung vor produktiven Schreibzugriffen**: Benutzerkonten, Rollen und die Zuordnung jeder Ressource zu einem Benutzer sind Voraussetzung für die öffentliche API.

## Erster Implementierungsblock

Dieser Block erstellt keine produktive Cloud-Infrastruktur. Er legt den versionierten Datenvertrag, eine Repository-Schnittstelle und einen lokalen JSON-Adapter an. Außerdem erhalten Bestandsinhaber einen JSON-Export und einen validierten Import, damit vorhandene lokale Daten migriert werden können.

Der lokale JSON-Adapter ist ausdrücklich **kein Ersatz für die produktive Datenbank**. Er wird nicht ohne Authentifizierung als öffentlicher Endpunkt bereitgestellt.

## Migrationsweg

1. Für lokale Sicherungen steht ein versioniertes Vollbackup einschließlich IndexedDB-Blobs und Volltexten bereit; für eine Cloud-Migration bleiben Metadaten und Dokument-Blobs getrennt zu behandeln.
2. Datenvertrag und Repository-Adapter testen.
3. Produktivdatenbank, Objekt-Speicher und Authentifizierung einrichten.
4. Export beim ersten Login validieren und dem Benutzerkonto zuordnen; Dokument-Blobs gesondert in den Objekt-Speicher migrieren.
5. Erst nach erfolgreicher Migration der Metadaten und Dokumente die lokale Persistenz ablösen.

## Supabase-Entscheidung

Für Schritt 4 wurde Supabase ausgewählt. Die vorbereitete Migration `supabase/migrations/001_app_states.sql` speichert zunächst einen versionierten JSONB-Gesamtzustand pro `auth.users`-ID. RLS-Policies beschränken jeden Zugriff auf `auth.uid() = user_id`; der Adapter verlangt zusätzlich eine gültige User-Session und darf nicht mit einem Service-Role-Client verwendet werden. Diese Übergangslösung macht das Schreiben atomar. Normalisierte Fach-Tabellen sind ein späterer Schritt.

Ergänzend sind lokale Browser-/Server-Clients, Login/Logout, ein Session-Proxy und eine geschützte State-API vorbereitet. Ohne Supabase-Konfiguration bleibt die API mit `503` geschlossen; die bestehende Oberfläche arbeitet weiter lokal. Der JSONB-Gesamtzustand enthält keine IndexedDB-Blobs oder Volltexte; diese benötigen den vorgesehenen Objekt-Speicher. Details und die noch offenen externen Freigaben stehen in `docs/supabase-setup.md`.

## Lokale Kursgenerierung ohne bisherigen Live-API-Test

Schritt 5a ergänzt den providerunabhängigen Vertrag um eine lokale Mistral-Route, Auswahl von bis zu 21 Dokumenten, ausdrückliche Datenschutz-/Kostenbestätigung, Token-/Anfragen-/optionale USD-Limits und eine bearbeitbare Vorschau. Die Route akzeptiert nur Loopback-Hosts mit passender Origin und bleibt ohne `SNACKLEARN_LOCAL_AI=true` geschlossen. API-Schlüssel bleiben serverseitig; Originaldateien werden nicht übertragen und Dokumentnamen neutralisiert. Der ausdrücklich aktivierte Demo-Modus ignoriert Live-Zugangsdaten und führt keine externen Aufrufe aus. Schritt 5b bleibt für einen echten Provider-Test mit gemessenen Kosten sowie Authentifizierung und Ressourcen-Eigentumsprüfung für ein späteres Hosting offen. Details stehen in [`docs/ai-generation.md`](ai-generation.md) und [`docs/course-generation.md`](course-generation.md).

## Nicht Bestandteil dieses Blocks

- Keine echten KI-Aufrufe während Vorbereitung und Demo-Tests.
- Keine produktiven Benutzerkonten oder Cloud-Synchronisation.
- Kein Deployment und keine Veröffentlichung von Sandbox-Diensten.
- Keine Enterprise-Infrastruktur.
