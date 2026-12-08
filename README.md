# Kinderstube – Website-Prototyp

**Entwurf – nicht die offizielle Website der Schwabacher Kinderstube e. V.**

Prototyp für die Abstimmung mit dem IT-Team (Uwe, Nigel). Er enthält nur Inhalte, die bereits öffentlich auf www.schwabacher-kinderstube.de stehen, und keine Fotos von Kindern. Suchmaschinen sind gesperrt (`noindex`, `robots.txt`).

## Was der Prototyp zeigen soll

1. **Inhalte als einfache Dateien.** Texte liegen nicht in einer Datenbank, sondern in Dateien, die man direkt auf GitHub im Browser bearbeiten kann:
   - `inhalt/aktuelles/` – ein Beitrag pro Datei
   - `daten/termine.json` – Termine (daraus entsteht auch der Kalender zum Abonnieren, `termine.ics`)
   - `daten/kita.json` – Eckdaten, Öffnungszeiten, Kontakt, aktuelles Projekt
2. **Entwurf und Freigabe.** Ein Beitrag mit `status: entwurf` erscheint nicht auf der Website. Erst wenn ein Mensch ihn auf `status: veröffentlicht` setzt, geht er online.
3. **Kein Server, keine Plugins, keine Updates.** `build.py` erzeugt aus den Dateien fertige HTML-Seiten (Ordner `dist/`). Diese Seiten kann jeder Webspace ausliefern, auch IONOS.
4. **Datenschutz.** Keine Cookies, keine externen Schriften oder Dienste.

## Ablauf mit KI-Unterstützung (Idee)

1. Claude legt einen neuen Beitrag als **Entwurf** an, in einem eigenen Zweig mit Pull Request.
2. Ein Mensch liest den Entwurf auf GitHub und klickt **„Merge“** = Freigabe.
3. GitHub baut die Seite automatisch und (später) lädt sie hoch.

Ohne KI geht es genauso: Datei im Browser öffnen, Stift-Symbol, Text ändern, speichern. Siehe `ANLEITUNG.md`.

## Selbst bauen

```
python3 build.py
```

Danach `dist/index.html` im Browser öffnen. Es werden keine Zusatzpakete benötigt.

## Offen

- Wo die fertige Seite liegt (IONOS Webspace, IONOS Deploy Now oder GitHub Pages) – Entscheidung mit IT-Team und Vorstand
- Fotos (nur mit Einwilligung, über Familie Bystron)
- Texte zu Konzept, Tagesablauf, Werkeltag, Kunterbunter Nachmittag von der jetzigen Website übernehmen
- Impressum und Datenschutzerklärung
- Besichtigungstermine buchen (z. B. Nextcloud-Kalender) und Kalender-Abo aus der Nextcloud
