# Anleitung: Inhalte ändern ohne Technik-Kenntnisse

## Der einfache Weg: die Bearbeitungsseite

Neuigkeiten und Termine ändert ihr auf der Seite **/bearbeiten/** der Website (Link „Bearbeiten“ ganz unten auf jeder Seite).

1. **Anmelden** mit eurem Namen und dem Zugangsschlüssel. Der Schlüssel liegt im Passman-Tresor „Kinderstube“ und gehört zum gemeinsamen GitHub-Konto der Kita. Ein eigenes GitHub-Konto braucht ihr nicht.
2. **Ändern:** Unter „Neuigkeiten“ eine Neuigkeit schreiben, bearbeiten oder löschen. Unter „Termine“ Termine eintragen, ändern oder entfernen. Rechts seht ihr eine Vorschau.
3. **Einreichen:** „Zur Freigabe einreichen“ klicken. Noch ändert sich auf der Website nichts.
4. **Freigeben:** Eine zweite Person öffnet „Freigaben“, prüft die Änderung und klickt „Freigeben und veröffentlichen“ oder „Ablehnen“. Nach etwa einer Minute ist die Website aktuell.

Gut zu wissen:
- Wer etwas eingereicht hat, steht bei der Freigabe dabei. Bitte nicht die eigene Änderung freigeben.
- Werden zwei Termin-Änderungen gleichzeitig eingereicht, kann nur die erste freigegeben werden. Die zweite bitte ablehnen und neu eintragen.
- Auf fremden Geräten nach der Arbeit „Abmelden“ klicken, dann ist der Schlüssel aus dem Browser gelöscht.
- Den Zugangsschlüssel erneuert einmal im Jahr die Person mit dem Kita-Konto. Die Schritte stehen auf der Anmeldeseite unter „Woher bekomme ich den Zugangsschlüssel?“.

Technisch legt jede Einreichung einen Pull Request an, und „Freigeben“ führt ihn zusammen. Wer GitHub kennt, kann also weiterhin alles direkt auf github.com machen, wie unten beschrieben.

## Der direkte Weg auf github.com

Alles geht im Browser auf github.com, ohne etwas zu installieren.

### Einen neuen Beitrag für „Aktuelles“ schreiben

1. Ordner `inhalt/aktuelles` öffnen.
2. Oben rechts **„Add file“ → „Create new file“** klicken.
3. Dateiname: Datum und ein Stichwort, z. B. `2027-01-20-tag-der-offenen-tuer.md`
4. Diesen Text einfügen und anpassen:

```
---
titel: Danke für euren Besuch
datum: 2027-01-20
status: entwurf
---
Hier steht der Text. Eine Leerzeile beginnt einen neuen Absatz.
```

5. Unten **„Commit changes“** klicken.

Solange `status: entwurf` dasteht, ist der Beitrag nicht auf der Website. Zum Veröffentlichen die Datei öffnen, auf das **Stift-Symbol** klicken, `entwurf` durch `veröffentlicht` ersetzen und speichern.

### Einen Termin eintragen

1. Datei `daten/termine.json` öffnen, **Stift-Symbol** klicken.
2. Einen Block kopieren und anpassen. Auf die Kommas zwischen den Blöcken achten:

```
  {
    "datum": "2027-05-15",
    "anzeige": "15.05.2027",
    "titel": "Frühlingsausflug",
    "info": "Alle Familien sind eingeladen."
  },
```

`datum` ist für die Sortierung und den Kalender (Jahr-Monat-Tag), `anzeige` ist das, was auf der Website steht.

## Regeln

- Nur Inhalte, die öffentlich sein sollen. Keine Namen oder Daten von Kindern und Familien.
- Fotos nur mit schriftlicher Einwilligung der Eltern (über Familie Bystron).
- Keine Telefonnummern, nur Mail-Adressen.
- Im Zweifel: als Entwurf speichern und jemanden draufschauen lassen.
