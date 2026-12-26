# Supabase-Einrichtung

## Status

Die Migration, der Repository-Adapter und die lokalen Auth-Grundlagen sind vorbereitet. Es wurde noch kein Supabase-Projekt erstellt, keine entfernte Migration ausgeführt und kein Deployment vorgenommen.

## Projektvoraussetzungen

1. Ein Supabase-Projekt in einer EU-Region anlegen.
2. In **Authentication > Providers** den gewünschten Login-Provider aktivieren. Für den ersten Schritt ist E-Mail/Passwort vorgesehen.
3. Die Migration `supabase/migrations/001_app_states.sql` erst nach ausdrücklicher Freigabe im SQL-Editor oder mit dem Supabase-CLI ausführen.
4. Die öffentlichen Projektwerte ausschließlich über lokale Umgebungsvariablen bereitstellen:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` oder den Legacy-Wert `NEXT_PUBLIC_SUPABASE_ANON_KEY`
5. Niemals den `service_role`-Schlüssel oder einen neuen Secret-Key in eine `NEXT_PUBLIC_`-Variable, in Client-Komponenten oder in Git übernehmen.

## Zugriffsmodell

`SupabaseRepository` erwartet einen **benutzerbezogenen** Supabase-Client mit gültiger User-Session. Es ruft `auth.getUser()` auf und verwendet die User-ID für Lesen und Schreiben. Die RLS-Policies der Tabelle `app_states` erlauben ausschließlich Zugriff auf die eigene Zeile (`auth.uid() = user_id`). Der Adapter darf nicht mit einem Service-Role-Client instanziiert werden.

Die Tabelle speichert zunächst den gesamten versionierten `AppState` als JSONB. Das macht das Überschreiben atomar und entspricht dem vorhandenen Repository-Vertrag. Für spätere Abfragen, Auswertungen und feinere Zugriffsrechte werden die einzelnen Fachdaten in normalisierte Tabellen überführt.

## Migration der Bestandsdaten

1. Unter `/einstellungen` einen JSON-Export erstellen.
2. Nach der Einrichtung von Auth und Server-Client den Export validieren.
3. Den validierten Zustand mit `SupabaseRepository.write()` dem angemeldeten Benutzer zuordnen.
4. Danach lesen und vergleichen, bevor die lokale Persistenz abgeschaltet wird.

## Lokal implementierte Auth-Grundlagen

- `src/lib/supabase/client.ts` erstellt den Browser-Client erst bei Verwendung und bleibt ohne öffentliche Projektwerte deaktiviert.
- `src/lib/supabase/server.ts` bündelt die serverseitige Benutzerabfrage als Data Access Layer.
- `src/lib/supabase/route-client.ts` übernimmt Request-Cookies sowie Supabase-Cookie- und Cache-Header für Antworten.
- `/login` enthält Login und Registrierung; die Navigation enthält den Login-/Logout-Zustand.
- `src/proxy.ts` aktualisiert Supabase-Sessions. Er ist ausdrücklich noch keine vollständige Seitenautorisierung.
- `GET` und `PUT /api/state` verlangen Konfiguration und eine gültige User-Session. Ohne Konfiguration liefern sie `503`, ohne Session `401`; die bestehende Oberfläche verwendet diese API noch nicht.

## Noch offen

- Supabase-Projekt und EU-Region
- Umgebungsvariablen und echte Login-/Logout-Integrationstests
- Produktive Seitenautorisierung und automatische Übernahme des JSON-Exports beim ersten Login
- Entfernte Migration und Integrationstests gegen ein Testprojekt
- Umstellung der bestehenden Zustand-Verwaltung von localStorage auf die State-API
