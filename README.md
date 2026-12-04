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
3. Die Extraktion wird im Proof of Concept durch Mock-Daten simuliert. Anschließend validiert SvelteKit die Pflichtfelder und setzt den Status beispielsweise auf `review`, `clarification` oder `extraction_failed`.
4. Gültige Bestellungen werden über die ERP-Schnittstelle übertragen und nach bestätigter Übernahme als `transferred` gespeichert.
5. Das Dashboard liest Bestellungen und Kennzahlen aus Supabase und zeigt dadurch jederzeit den aktuellen Prozessstand an.

## Ausblick

### Absicherung des Eingangsendpunkts

`POST /api/intakes` ist im Proof of Concept bewusst ungeschützt, damit das Debug-Fenster Mock-E-Mails senden kann. Wie der Endpunkt produktiv abgesichert wird, hängt davon ab, wie die Anwendung die E-Mails erhält. Das ist mit dem Kunden noch zu klären:

- **Webhook eines E-Mail-Dienstes** (z. B. Inbound-Parsing eines Mail-Providers): Der Dienst ruft den Endpunkt auf. Jeder Aufruf wird über eine Signatur des Anbieters oder ein gemeinsames Secret im Header geprüft.
- **Abruf aus dem Postfach** (z. B. Microsoft 365 per Graph API oder IMAP): Die Anwendung holt die E-Mails selbst ab. Ein öffentlich erreichbarer Endpunkt entfällt dann; geschützt werden stattdessen die Zugangsdaten zum Postfach.

### Anmeldung

Der PoC nutzt E-Mail und Passwort. Produktiv wäre eine Anmeldung ohne eigenes Passwort sinnvoller: per Magic Link oder, falls der Kunde Microsoft 365 nutzt, per Single Sign-on über Microsoft Entra ID. Beides unterstützt Supabase Auth.


## Persönliche Reflexion

Die Anforderungsanalyse hat mich zunächst überfordert, da ich nur wenig über den tatsächlichen Bestellprozess wusste. Vermutlich wären weitere Informationen des Kunden notwendig, um gezielte Fragen stellen zu können. Deshalb ist mein Fragenkatalog relativ umfangreich und teilweise allgemein gehalten. Für diesen Teil habe ich deutlich länger gebraucht als die vorgesehenen 30 bis 60 Minuten.
