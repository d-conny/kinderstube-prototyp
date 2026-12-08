# Anleitung: Inhalte ändern ohne Technik-Kenntnisse

Alles geht im Browser auf github.com, ohne etwas zu installieren.

## Einen neuen Beitrag für „Aktuelles“ schreiben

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

## Einen Termin eintragen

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
