# Tarif- und Berechtigungsvertrag

## Aktueller Umfang

`src/lib/entitlements.ts` beschreibt Free, Pro und Enterprise als reinen, testbaren Vertragskatalog. `PlanOverview` ist in der persönlichen Einzelplatz-Oberfläche nicht mehr unter `/einstellungen` eingebunden. Katalog und Komponente bleiben lediglich eine inaktive Grundlage und sind nicht mit Auth, Store, API oder einer Zahlung verbunden. Sie schalten keine kostenpflichtige Funktion frei.

| Tarif | Aktueller Status | Lokale Funktionen | Vorgesehene externe Funktionen |
| --- | --- | --- | --- |
| Free | lokal verfügbar | Lernen, Dokumente, Profile, Offline-PWA, Klausurpläne | keine Cloud-Synchronisation oder KI-Generierung |
| Pro | extern erforderlich | alle lokalen Funktionen | Cloud-Sync, echte KI-Generierung, prioritärer Support |
| Enterprise | extern erforderlich | alle lokalen Funktionen | Pro-Funktionen sowie SSO und Audit-Logs |

Preise, Checkout und Enterprise-Konditionen sind bewusst offen. Es gibt keinen lokalen Pro-Schalter, keine simulierte Zahlung und kein vorgetäuschtes Abo.

## Limits

- Free: 0 Cloud-Profile, 0 Cloud-Dokumente, 0 KI-Generierungen pro Monat.
- Pro: vertraglich vorgesehen 3 Cloud-Profile, 250 Cloud-Dokumente und 100 KI-Generierungen pro Monat.
- Enterprise: `null` bedeutet individuell im Vertrag, nicht technisch unbegrenzt und nicht bereits freigeschaltet.

`evaluatePlanLimit(planId, key, used)` wertet den Katalog aus. `used` ist die bereits verbrauchte Anzahl **vor einer weiteren Einheit**. `allowed: used < limit` bedeutet daher, dass genau eine weitere Einheit noch in das Limit passt. `remaining` ist das verbleibende Kontingent; bei individuellen Limits sind `limit` und `remaining` `null`.

Die Funktion ist eine Vertragsberechnung, keine produktive Autorisierung. Eine spätere Durchsetzung muss serverseitig erfolgen und den tatsächlich verifizierten Abo-/Vertragsstatus sowie idempotent gezählte Nutzung verwenden. Eine Plan-ID aus localStorage oder einer Client-Anfrage darf niemals ausreichen.

## Schritt 10c: echte Abrechnung und Enterprise

Vor einer produktiven Freischaltung sind unter anderem erforderlich:

- Auswahl und sandboxbasierte Prüfung eines Zahlungsanbieters sowie ausdrückliche Freigabe für kostenpflichtige Integrationsaufrufe.
- Ausschließlich serverseitige Secret-Verwaltung, Checkout und Kundenportal, signierte Webhooks mit Rohbody-Prüfung, Idempotie und Umgang mit erneuten oder ungeordneten Ereignissen.
- Verifizierter Status für Aktivierung, Verlängerung, Kündigung, Zahlungsverzug, Erstattung und Ablauf; serverseitige Feature- und Limitprüfungen.
- Preis-, Steuer-, Rechnungs-, Widerrufs-, Datenschutz- und Auftragsverarbeitungsprozesse sowie unterstützte Währungen und Abrechnungszeiträume.
- Für Enterprise: Vertragsprozess, SSO, Rollen, Audit-Logs, Aufbewahrung, Support- und Verfügbarkeitsvereinbarungen.
- Produktive Integrationstests und ein kontrolliertes Beta-Vorgehen. Keine davon wurde in Schritt 10b durchgeführt.

## Verification

- `npm run test` bei Abschluss von Schritt 10b: 56 Tests, davon fünf für Tarifkatalog, Features, Verfügbarkeit, Limits und ungültige Eingaben. Der aktuelle Gesamtstand ist in `docs/quality-assurance.md` dokumentiert.
- `npx tsc --noEmit`, `npm run lint` und `npm run build`: erfolgreich.
- Historischer Loopback-Smoke-Test bei Schritt 10b: `/einstellungen` mit HTTP 200; Tarifübersicht und externe Hinweise gerendert, kein Kauf- oder Checkout-Button vorhanden. Die Übersicht ist in der persönlichen Oberfläche inzwischen ausgeblendet.
- Keine Zahlung, kein Provider-Aufruf, kein Checkout, keine Abo-Aktivierung und kein Enterprise-Vertrag durchgeführt.
