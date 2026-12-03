# Fragenkatalog

## 0. Grundsätzlicher Bestellweg

- Was genau wird bestellt und wie komplex ist eine typische Bestellung?
- Warum gehen Bestellungen per E-Mail ein?
- Lassen sich Produkte, Varianten und Pflichtangaben in einem digitalen Bestellformular oder Kundenportal abbilden? -> dann könnten Eingabeprüfungen dort unvollständige oder ungültige Bestellungen bereits vor dem Absenden verhindern.
- Gibt es fachliche oder kundenseitige Gründe, die gegen einen strukturierten digitalen Bestellweg sprechen?
- Soll die E-Mail-Verarbeitung die dauerhafte Lösung oder nur ein Übergang zu einem strukturierten Bestellprozess sein?

## 1. Unvollständige oder fehlerhafte Bestellungen

- Was kennzeichnet eine fehlerhafte Bestellung: nur fehlende Pflichtangaben oder auch inhaltlich unplausible Angaben und widersprüchliche Zusammenhänge?
- Welche fachlichen Regeln und Stammdaten sollen zur Prüfung verwendet werden, und welche Fehler dürfen automatisch erkannt oder korrigiert werden?
- Wie soll mit einer fehlerhaften Bestellung umgegangen werden: automatische Kennzeichnung, manuelle Prüfung, Korrektur und anschließende erneute Validierung?
- Wer soll bei fehlenden oder widersprüchlichen Angaben benachrichtigt werden, und darf das System eine Rückfrage automatisch an den Kunden senden oder muss diese freigegeben werden?

## 2. Bestelleingang und Dokumentformate

- Über welche E-Mail-Postfächer gehen Bestellungen ein?
- Werden ausschließlich PDF-Dateien verarbeitet?
- Können auch Word-, Excel-, Bild- oder andere Dateiformate vorkommen?
- Kann eine E-Mail mehrere Bestellungen enthalten?
- Kann eine Bestellung mehrere Anhänge enthalten?
- Können mehrere Dateien gemeinsam zu einer Bestellung gehören?
- Sind gescannte oder handschriftliche Bestellungen zu erwarten?
- In welchen Sprachen gehen Bestellungen ein?
- Können verschlüsselte oder passwortgeschützte Dokumente vorkommen?
- Wie soll mit nicht unterstützten Dateiformaten umgegangen werden?

## 3. Datenmodell und fachliche Validität

- Wie sieht das fachliche Datenmodell einer Bestellung aus: Welche Informationen gehören zur Bestellung, zum Kunden und zu den einzelnen bestellten Artikeln und wie hängen sie zusammen?
- Welche Felder sind verpflichtend und welche Datentypen, Formate, Wertebereiche und Beziehungen gelten als valide?
- Welche fachlichen Regeln müssen erfüllt sein, beispielsweise für Artikel, Mengen, Preise, Währungen, Adressen und Liefertermine?
- Gegen welche Stamm- oder ERP-Daten werden die Angaben geprüft und wie wird mit unbekannten Kunden, Artikeln oder abweichenden Werten umgegangen? -> Fragen in Abschnitt1 sind hier besonders relevant.

## 4. Dublettenerkennung

- Woran erkennt das System, dass eine Bestellung bereits verarbeitet wurde?
- Ist die Kombination aus Kunde und Bestellnummer eindeutig?
- Was passiert, wenn ein Kunde dieselbe Bestellung erneut sendet?
- Soll eine mögliche Dublette automatisch blockiert werden?
- Wie werden geänderte oder korrigierte Versionen einer Bestellung erkannt?

## 5. ERP-Integration

- Welches ERP-System wird eingesetzt?
- Welche Schnittstelle stellt das ERP bereit?
- Welche Authentifizierung benötigt die ERP-Schnittstelle?
- Welche Daten und Datenformate erwartet das ERP?
- Wie meldet das ERP eine erfolgreiche oder fehlgeschlagene Übertragung zurück?
- Was passiert, wenn das ERP vorübergehend nicht erreichbar ist?

## 6. Status des Bestelleingangs und ERP-Zuordnung

- Welche Verarbeitungsstatus soll das Dashboard vom Eingang bis zur bestätigten Übernahme in das ERP anzeigen und endet der betrachtete Prozess mit dieser Übergabe?
- Dürfen erkannte Daten und Status manuell korrigiert oder erneut verarbeitet werden, wer darf dies tun und wie werden Änderungen protokolliert?
- Bis zu welchem Zeitpunkt dürfen Daten im Dashboard geändert werden und wie werden Korrekturen behandelt, nachdem die Bestellung bereits an das ERP übergeben wurde?
- Liefert das ERP nach erfolgreicher Übernahme eine eindeutige ID, die zusammen mit der ID des Bestelleingangs gespeichert werden kann, um beide Datensätze sicher zuzuordnen?
- Wie wird bei Wiederholungsversuchen verhindert, dass derselbe Bestelleingang mehrfach als Bestellung im ERP angelegt wird?

## 7. Dashboard und Benutzerrollen

- Wer arbeitet mit dem Dashboard und welche Aufgaben soll diese Person dort erledigen?
- Welche Informationen und Handlungsmöglichkeiten werden benötigt, um problematische Bestelleingänge zu bearbeiten?
- Gibt es unterschiedliche Rollen und Berechtigungen für das Anzeigen, Korrigieren und erneute Übermitteln?

## 8. Sicherheit und Datenschutz

- Welche personenbezogenen oder vertraulichen Daten werden verarbeitet und welche Datenschutzvorgaben gelten dafür?
- Wie lange sollen E-Mails, Dokumente und Bestelldaten gespeichert werden und wann müssen sie gelöscht werden?
- Wo dürfen die Daten gespeichert und verarbeitet werden?
- Wer darf auf die Daten und Originaldokumente zugreifen und welche Anforderungen gelten für Protokollierung und technische Absicherung?
