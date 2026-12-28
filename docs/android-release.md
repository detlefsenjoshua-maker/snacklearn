# Android-Release – Schritt 9c

## Aktueller Stand

Die Anwendung ist als installierbare PWA vorbereitet. Es wurde **kein signiertes Android App Bundle (AAB) erzeugt, kein Store-Konto verbunden und nichts veröffentlicht**. Schritt 9c bleibt deshalb offen.

## Vor einem Release zu klären

1. **Verpackungsweg:** TWA/Bubblewrap für eine Web-App oder Capacitor für native Integrationen auswählen. Diese Entscheidung verändert Projektstruktur und Release-Prozess und wird nicht stillschweigend getroffen.
2. **Build-Umgebung:** Android Studio beziehungsweise JDK und Android SDK in einer freigegebenen lokalen Umgebung einrichten. Keine Softwareinstallation oder öffentliche Tunnel in der Sandbox.
3. **App-Identität:** Anwendungs-ID, Version Name, Version Code, App-Name, Icons und Splash Screen festlegen.
4. **Signierung:** Einen neuen Upload-Key lokal und sicher erzeugen; Keystore, Passwörter und Keys niemals committen oder in Logs ausgeben. Play App Signing und Wiederherstellungsprozess mit dem Eigentümer klären.
5. **Rechte und Daten:** Network State, Offline-Verhalten, Sprache, Datei-Uploads und gegebenenfalls Kamera-/Mic-Zugriffe prüfen. Nur tatsächlich benötigte Permissions aufnehmen.
6. **Store-Inhalte:** Datenschutzerklärung, Data-Safety-Angaben, Zielgruppe/Kinder, Werbung, In-App-Käufe, Screenshots, Beschreibung und Support-Kontakt erstellen.
7. **Qualität:** Release-Build auf echten Android-Geräten testen: Installation, Offline-Start, Upload/OCR, Sprache, Tabs, Tastatur/externe Tastatur, Zurück-Navigation, unterschiedliche Displaygrößen und Update-Verhalten.
8. **Freigabe:** Internen Testtrack, geschlossene Beta und erst danach Produktion ausdrücklich mit dem Eigentümer abstimmen. Store-Uploads und Veröffentlichungen benötigen eine separate ausdrückliche Freigabe.

## Deliverables für 9c

- Reproduzierbarer Release-Build und signiertes AAB.
- Signatur- und Versionsdokumentation ohne Secrets.
- Gerätetestprotokoll und Store-Metadaten.
- Nach ausdrücklicher Freigabe: Upload in einen internen Testtrack und dokumentiertes Rollout beziehungsweise Rollback.
