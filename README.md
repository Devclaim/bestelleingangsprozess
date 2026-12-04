# Automatisierter Bestelleingangsprozess

## Lokal starten

Voraussetzung: Node.js und npm sind installiert.

```bash
npm install
npm run dev
```

Die Einrichtung von Datenbank, Login und Storage ist in [SUPABASE.md](./SUPABASE.md) beschrieben.

## Entwicklung

- Mit `npm run check` Typen und Svelte-Code prüfen.
- Mit `npm run build` den Produktions-Build testen.

### Projektstruktur

```text
src/
├── lib/
│   ├── components/
│   │   ├── ui/        Wiederverwendbare UI-Bausteine (Button, Card, Badge, FloatingDialog, …)
│   │   ├── layout/    App-Rahmen (Header)
│   │   ├── intake/    Fachliche Komponenten für Eingänge (Tabelle)
│   │   └── debug/     Debug-Fenster und Mock-Werkzeuge
│   ├── mock/          Mock-Daten: E-Mail-Fixtures inkl. erwarteter Extraktion
│   ├── server/        Nur serverseitiger Code (Validierung, Services)
│   └── types/         Gemeinsame TypeScript-Typen
└── routes/
    ├── (app)/         Angemeldeter Bereich: Dashboard und Eingangsdetails
    ├── login/         Anmeldung mit E-Mail und Passwort
    └── api/intakes/   Eingangs-API für E-Mails
```

## Technisches Konzept

Für die Umsetzung würde ich **SvelteKit** und **Supabase** einsetzen. Damit bleibt die Architektur für den Proof of Concept übersichtlich und kann trotzdem zu einer produktiven Lösung ausgebaut werden.

![Prozessdiagramm des automatisierten Bestelleingangsprozesses](./prozessdiagramm.png)

### SvelteKit

SvelteKit eignet sich für diese Aufgabe, weil damit das geforderte Dashboard und die Datenannahme in einer Anwendung umgesetzt werden können. Eine Server-Route nimmt die neue Mock-Bestellung entgegen und bildet die automatischen Schritte aus dem Prozessdiagramm ab: Daten extrahieren, Pflichtfelder prüfen, den Status setzen und die Bestellung zur späteren ERP-Übergabe vorbereiten. Das Dashboard zeigt anschließend die Bestellungen und Kennzahlen an.

Für den Proof of Concept ist deshalb kein zusätzliches Backend notwendig. Das hält die Lösung klein und deckt trotzdem die in der Aufgabe verlangte Prozesskette vollständig ab.

### Supabase

Supabase übernimmt die technischen Basisdienste:

- **PostgreSQL-Datenbank:** Speicherung der Bestellungen, extrahierten Daten, Statuswerte und ERP-Referenzen.
- **Supabase Auth:** Anmeldung und Schutz des Dashboards.
- **Row Level Security:** Einschränkung des Datenzugriffs auf angemeldete und berechtigte Benutzer.
- **Supabase Storage:** Speicherung der ursprünglichen E-Mails oder Bestelldokumente, sofern dies fachlich und datenschutzrechtlich zulässig ist.

Supabase bündelt damit Datenbank, Authentifizierung und Dateispeicher, ohne dass diese Funktionen selbst entwickelt und betrieben werden müssen. PostgreSQL bietet zudem eine belastbare Grundlage für Auswertungen wie Durchsatz und Fehlerquote.

Nur die SvelteKit-Anwendung kommuniziert mit Supabase; der Browser spricht nie direkt mit der Datenbank. Die Anmeldesitzung liegt in einem httpOnly-Cookie, und alle Supabase-Schlüssel bleiben auf dem Server.

### Datenfluss

1. Eine neue Bestellung wird an einen SvelteKit-Server-Endpunkt übergeben. Im Proof of Concept wird dies über das Debug-Fenster simuliert; produktiv könnte ein E-Mail-Dienst denselben Endpunkt per Webhook aufrufen.
2. SvelteKit speichert den Eingang und das Originaldokument in Supabase und vergibt den Status `new`.
3. Die Extraktion läuft über einen KI-Endpunkt, der im Proof of Concept simuliert wird (`/api/mock/extraction`, mit API-Key). Für einen echten Dienst werden nur `EXTRACTION_API_URL` und `EXTRACTION_API_KEY` geändert. Anschließend validiert SvelteKit die Pflichtfelder und setzt bei fehlenden Angaben den Status `clarification`. Vollständige Bestellungen gehen automatisch an das ERP, das ebenfalls simuliert wird (`/api/mock/erp`, mit API-Key, `ERP_API_URL` / `ERP_API_KEY`).
4. Gültige Bestellungen werden über die ERP-Schnittstelle übertragen und nach bestätigter Übernahme mit ERP-ID als `transferred` gespeichert, sonst als `transfer_failed`.
5. Das Dashboard liest Bestellungen und Kennzahlen aus Supabase und zeigt dadurch jederzeit den aktuellen Prozessstand an.

## Ausblick

### Absicherung des Eingangsendpunkts

`POST /api/intakes` ist im Proof of Concept bewusst ungeschützt, damit das Debug-Fenster Mock-E-Mails senden kann. Wie der Endpunkt produktiv abgesichert wird, hängt davon ab, wie die Anwendung die E-Mails erhält. Das ist mit dem Kunden noch zu klären:

- **Webhook eines E-Mail-Dienstes** (z. B. Inbound-Parsing eines Mail-Providers): Der Dienst ruft den Endpunkt auf. Jeder Aufruf wird über eine Signatur des Anbieters oder ein gemeinsames Secret im Header geprüft.
- **Abruf aus dem Postfach** (z. B. Microsoft 365 per Graph API oder IMAP): Die Anwendung holt die E-Mails selbst ab. Ein öffentlich erreichbarer Endpunkt entfällt dann; geschützt werden stattdessen die Zugangsdaten zum Postfach.

### Live-Aktualisierung

Das Dashboard fragt während der Verarbeitung alle paar Sekunden neue Daten ab. Besser wären echte Push-Updates: Ein Supabase Database Webhook meldet Statusänderungen an die Anwendung, und diese leitet sie per Server-Sent Events an den Browser weiter. So bleibt es dabei, dass nur die Anwendung mit Supabase spricht.

### Klärung unvollständiger Bestellungen

Im PoC endet eine unvollständige Bestellung im Status `clarification`; die Buttons auf der Detailseite sind noch nicht angebunden. Ein reines „Als geklärt markieren“ reicht nicht, weil die Daten dann weiterhin unvollständig wären. Stattdessen ergänzt ein Mitarbeiter die fehlenden Angaben direkt in der Anwendung, zum Beispiel nach Rücksprache mit dem Kunden. Danach läuft dieselbe Pflichtfeldprüfung erneut und die Bestellung geht über denselben Weg an das ERP. Das ursprüngliche Extraktionsergebnis bleibt erhalten (`extraction_raw`), und jede Änderung wird mit Mitarbeiter und Zeitpunkt im Verlauf festgehalten. Wer klärt und ob Rückfragen an den Kunden automatisch versendet werden dürfen, ist mit dem Kunden abzustimmen (siehe Fragenkatalog).

### Anhänge herunterladen

Der PoC speichert von Anhängen nur die Metadaten. Mit einem privaten Supabase-Storage-Bucket werden die Originaldateien beim Eingang mitgespeichert (`storage_path`). Auf der Detailseite lassen sie sich dann herunterladen: Eine Server-Route der Anwendung lädt die Datei aus dem Bucket und liefert sie an den Browser aus, sodass dieser weiterhin nicht direkt mit Supabase spricht.

### Robusterer Routenschutz

Im PoC prüft das Layout des angemeldeten Bereichs (`(app)/+layout.server.ts`), ob ein Benutzer angemeldet ist. Diese Prüfung greift nur für Seiten in dieser Gruppe. API-Routen und Form Actions müssen sich selbst schützen, und eine neue Route außerhalb der Gruppe wäre versehentlich öffentlich. Robuster wäre eine zentrale Prüfung in `hooks.server.ts`: Jede Anfrage gilt standardmäßig als geschützt, nur ausdrücklich freigegebene Routen (z. B. `/login`) sind ohne Anmeldung erreichbar. Row Level Security in Supabase bleibt als zweite Schutzebene bestehen.

### Anmeldung

Der PoC nutzt E-Mail und Passwort. Produktiv wäre eine Anmeldung ohne eigenes Passwort sinnvoller: per Magic Link oder, falls der Kunde Microsoft 365 nutzt, per Single Sign-on über Microsoft Entra ID. Beides unterstützt Supabase Auth.

### Bedienung des Dashboards

Für den täglichen Einsatz mit 50–100 Bestellungen pro Tag wären einige UI/UX-Verbesserungen sinnvoll:

- Tabelle nach Spalten sortieren (z. B. Eingangsdatum, Kunde, Status)
- Weitere Filter, etwa nach Zeitraum, Kunde oder Absender
- Volltextsuche über Betreff, Kunde und Bestellnummer
- Pagination und serverseitiges Filtern, sobald die Datenmenge wächst
- Filter und Sortierung in der URL speichern, damit Ansichten geteilt werden können
- Kennzahlen über längere Zeiträume, z. B. Durchsatz und Fehlerquote pro Woche

### Tests und Codequalität

Der PoC enthält noch keine automatisierten Tests. Als Nächstes würde ich ergänzen:

- Unit-Tests mit Vitest für die fachliche Logik, z. B. Pflichtfeldprüfung, Validierung der E-Mails und Kennzahlen
- Integrationstests für die Verarbeitungskette mit den simulierten Diensten (Extraktion, ERP)
- Prettier und ESLint für einheitliche Formatierung und statische Codeprüfung
- Dieselben Prüfungen zusätzlich in der CI-Pipeline

## Persönliche Reflexion

Die Anforderungsanalyse hat mich zunächst überfordert, da ich nur wenig über den tatsächlichen Bestellprozess wusste. Vermutlich wären weitere Informationen des Kunden notwendig, um gezielte Fragen stellen zu können. Deshalb ist mein Fragenkatalog relativ umfangreich und teilweise allgemein gehalten. Für diesen Teil habe ich deutlich länger gebraucht als die vorgesehenen 30 bis 60 Minuten.

Bei der Umsetzung bin ich zu schnell in die eigentliche Entwicklung eingestiegen. Normalerweise starte ich mit einer Projektvorlage, die bereits Werkzeuge zur Qualitätssicherung mitbringt: Vitest für Tests, Prettier und ESLint für einheitliche Formatierung und statische Prüfung sowie Pre-Commit-Hooks, die diese Prüfungen vor jedem Commit ausführen. Das hätte ich auch hier von Anfang an einrichten sollen, statt mich direkt auf die Funktionen zu konzentrieren.
