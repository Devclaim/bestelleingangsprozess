# Automatisierter Bestelleingangsprozess

Proof of Concept für die automatische Verarbeitung von Bestell-E-Mails: Eingehende E-Mails werden gespeichert, die Bestelldaten per (simulierter) KI extrahiert, auf Vollständigkeit geprüft und an ein (simuliertes) ERP übermittelt. Ein geschütztes Dashboard zeigt alle Eingänge mit Status und Kennzahlen.

## Architektur

```text
Browser ──► SvelteKit (Seiten, Login, API-Routen) ──► Supabase (PostgreSQL, Auth)
                       │
                       ├──► KI-Extraktion (simuliert: /api/mock/extraction)
                       └──► ERP-Schnittstelle (simuliert: /api/mock/erp)
```

Die gesamte Anwendung ist eine SvelteKit-App. Sie nimmt E-Mails über `POST /api/intakes` an, verarbeitet sie und rendert das Dashboard serverseitig. Nur die Anwendung spricht mit Supabase; alle Schlüssel bleiben auf dem Server. Extraktion und ERP sind eigene HTTP-Endpunkte mit API-Key und lassen sich über Umgebungsvariablen durch echte Dienste ersetzen.

![Prozessdiagramm des automatisierten Bestelleingangsprozesses](./prozessdiagramm.png)

## Lokal starten

Voraussetzungen: Node.js (aktuelle LTS-Version), npm und ein kostenloses Supabase-Projekt.

1. Abhängigkeiten installieren:

   ```bash
   npm install
   ```

2. Umgebungsvariablen anlegen und die Supabase-Werte eintragen:

   ```bash
   cp .env.example .env
   ```

   | Variable | Bedeutung |
   |---|---|
   | `SUPABASE_URL` | Project URL des Supabase-Projekts |
   | `SUPABASE_PUBLISHABLE_KEY` | Publishable Key, für die Anmeldung (RLS greift) |
   | `SUPABASE_SECRET_KEY` | Secret Key, nur für die Verarbeitung im Hintergrund |
   | `EXTRACTION_API_URL` / `EXTRACTION_API_KEY` | KI-Extraktion, Standard: simulierter Endpunkt |
   | `ERP_API_URL` / `ERP_API_KEY` | ERP-Schnittstelle, Standard: simulierter Endpunkt |
   | `DEMO_MODE` | `true` zeigt das Debug-Fenster auch im Deployment (nur angemeldet) |

   Die URLs der simulierten Dienste zeigen auf `http://localhost:5173`. Läuft der Dev-Server auf einem anderen Port, müssen sie angepasst werden.

3. Datenbank und Login in Supabase einrichten, wie in [SUPABASE.md](./SUPABASE.md) beschrieben.

4. Anwendung starten und mit dem angelegten Benutzer anmelden:

   ```bash
   npm run dev
   ```

Im Entwicklungsmodus (oder mit `DEMO_MODE=true`) gibt es unten links ein Debug-Fenster. Es zeigt den Status von Supabase, Extraktion und ERP und kann Test-E-Mails einzeln oder alle auf einmal senden sowie alle Eingänge löschen.

Typen prüfen: `npm run check`

## Getroffene Annahmen

- **Alles in SvelteKit, kein separates Backend.** Die Aufgabe erlaubt beides. Eine Anwendung hält den PoC klein und zeigt den Datenfluss trotzdem vollständig.
- **Supabase statt Mock-Speicher.** Datenbank und Auth sind damit echt, und der Weg zur produktiven Lösung ist kurz.
- **Datenmodell statt einer Tabelle `bestellungen`.** Eine E-Mail kann mehrere Bestellungen enthalten (z. B. zwei PDFs) und eine Bestellung mehrere Positionen. Deshalb gibt es Eingänge, Bestellungen, Positionen, Anhänge und einen Statusverlauf.
- **Feinere Status als im Beispiel.** `neu`, `in_pruefung`, `fehlerhaft` und `uebermittelt` sind aufgeteilt, damit sichtbar ist, an welcher Stelle ein Eingang hängt (z. B. Extraktions- oder Übertragungsfehler, Klärung).
- **Externe Dienste als eigene Endpunkte simuliert.** Extraktion und ERP werden wie echte APIs per URL und API-Key aufgerufen. Ein echter Dienst ersetzt den Mock, ohne dass sich der Code ändert. Die Extraktion liefert hinterlegte Beispieldaten passend zur Test-E-Mail; eine echte PDF-Verarbeitung findet nicht statt.
- **Mock-Bestellungen über das Debug-Fenster.** Der Button zum Auslösen neuer Bestellungen liegt im Debug-Fenster statt im Dashboard, damit Testwerkzeuge klar von der eigentlichen Oberfläche getrennt sind. Das Fenster gibt es nur im Entwicklungsmodus oder mit `DEMO_MODE=true` für angemeldete Benutzer.
- **Nur die Anwendung spricht mit Supabase.** So bleiben Schlüssel und Datenzugriff an einer Stelle kontrolliert.
- **E-Mail und Passwort statt Magic Link.** Für den PoC muss so kein E-Mail-Versand eingerichtet werden.
- **Verarbeitung im Hintergrund.** Die Eingangs-API antwortet sofort und die Verarbeitung läuft danach weiter, damit das Dashboard jeden Schritt zeigt. Auf Netlify hält `waitUntil` die Funktion bis zum Ende der Verarbeitung am Leben. Produktiv wäre eine Warteschlange robuster, weil ein Abbruch der Funktion die Verarbeitung sonst unterbricht.
- **Nur Metadaten der Anhänge.** Originaldateien werden noch nicht gespeichert (siehe Ausblick).
- **Eine Benutzerrolle.** Alle angemeldeten Mitarbeiter sehen alle Eingänge.

## Technisches Konzept

Für die Umsetzung würde ich **SvelteKit** und **Supabase** einsetzen. Damit bleibt die Architektur für den Proof of Concept übersichtlich und kann trotzdem zu einer produktiven Lösung ausgebaut werden.

### SvelteKit

SvelteKit eignet sich für diese Aufgabe, weil damit das geforderte Dashboard und die Datenannahme in einer Anwendung umgesetzt werden können. Eine Server-Route nimmt die neue Bestellung entgegen und bildet die automatischen Schritte aus dem Prozessdiagramm ab: Daten extrahieren, Pflichtfelder prüfen, an das ERP übermitteln und den Status setzen. Das Dashboard zeigt anschließend die Bestellungen und Kennzahlen an.

### Supabase

Supabase übernimmt die technischen Basisdienste:

- **PostgreSQL-Datenbank:** Speicherung der Bestellungen, extrahierten Daten, Statuswerte und ERP-Referenzen.
- **Supabase Auth:** Anmeldung und Schutz des Dashboards.
- **Row Level Security:** Einschränkung des Datenzugriffs auf angemeldete und berechtigte Benutzer.
- **Supabase Storage:** Speicherung der ursprünglichen E-Mails oder Bestelldokumente, sofern dies fachlich und datenschutzrechtlich zulässig ist.

Supabase bündelt damit Datenbank, Authentifizierung und Dateispeicher, ohne dass diese Funktionen selbst entwickelt und betrieben werden müssen. PostgreSQL bietet zudem eine belastbare Grundlage für Auswertungen wie Durchsatz und Fehlerquote.

### Datenfluss

1. Eine neue E-Mail wird an `POST /api/intakes` übergeben. Im PoC geschieht das über das Debug-Fenster; produktiv könnte ein E-Mail-Dienst denselben Endpunkt per Webhook aufrufen.
2. SvelteKit prüft die E-Mail, speichert den Eingang mit Anhang-Metadaten in Supabase und vergibt den Status `new`.
3. Die KI-Extraktion liefert die Bestelldaten als JSON. Schlägt sie fehl, endet der Eingang als `extraction_failed`.
4. SvelteKit prüft die Pflichtfelder. Fehlen Angaben, wird der Eingang mit Grund auf `clarification` gesetzt und nicht an das ERP übergeben.
5. Vollständige Bestellungen gehen an das ERP, mit der lokalen ID als Referenz. Nach bestätigter Übernahme wird die ERP-ID gespeichert und der Status `transferred` gesetzt, sonst `transfer_failed`.
6. Jede Statusänderung wird im Verlauf festgehalten. Das Dashboard liest Eingänge und Kennzahlen aus Supabase und aktualisiert sich, solange Eingänge verarbeitet werden.

## Ausblick

### Absicherung des Eingangsendpunkts

`POST /api/intakes` ist im Proof of Concept bewusst ungeschützt, damit das Debug-Fenster Mock-E-Mails senden kann. Wie der Endpunkt produktiv abgesichert wird, hängt davon ab, wie die Anwendung die E-Mails erhält. Das ist mit dem Kunden noch zu klären:

- **Webhook eines E-Mail-Dienstes** (z. B. Inbound-Parsing eines Mail-Providers): Der Dienst ruft den Endpunkt auf. Jeder Aufruf wird über eine Signatur des Anbieters oder ein gemeinsames Secret im Header geprüft.
- **Abruf aus dem Postfach** (z. B. Microsoft 365 per Graph API oder IMAP): Die Anwendung holt die E-Mails selbst ab. Ein öffentlich erreichbarer Endpunkt entfällt dann; geschützt werden stattdessen die Zugangsdaten zum Postfach.

### Live-Aktualisierung

Das Dashboard fragt während der Verarbeitung alle paar Sekunden neue Daten ab. Besser wären echte Push-Updates über Supabase Realtime: Die Anwendung abonniert serverseitig per WebSocket die Änderungen an den Eingängen und leitet sie per Server-Sent Events an den Browser weiter. So bleibt es dabei, dass nur die Anwendung mit Supabase spricht. Produktiv würde die Anwendung ohnehin auf einem dauerhaft laufenden Server betrieben (z. B. Azure App Service), nicht serverless.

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

Auch technisch wäre ein besseres Setup möglich gewesen. Die Anwendung nutzt die klassischen SvelteKit-Mittel (`load`, Form Actions, `+server.ts`-Endpunkte). Die neueren Remote Functions (`query`, `form`, `command`) hätten das gezielte Nachladen einzelner Daten und die Anbindung der Aktionen vereinfacht. Weil ich das Gefühl hatte, zu schnell Zeit zu verlieren, habe ich solche Entscheidungen nicht bewusst getroffen, sondern schlicht vergessen. Beim nächsten Mal würde ich vorab definierte KI-Agenten bzw. Projektanweisungen nutzen, die festhalten, wie der Code geschrieben werden soll und dass zum Beispiel Remote Functions bevorzugt werden. So fließen solche Vorgaben von Anfang an in die Umsetzung ein.
